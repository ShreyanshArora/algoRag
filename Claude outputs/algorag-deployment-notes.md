# AlgoRAG — Azure Deployment & CI/CD Notes

Study notes. Everything I actually built, why, and what to say in interviews.

---

## PART 1 — THE MENTAL MODEL

### Three separate things get deployed

| Thing | What it is | Where it lives |
|---|---|---|
| Database | Postgres + pgvector holding 2,300 problems + embeddings | Azure Database for PostgreSQL (Flexible Server) |
| Backend | FastAPI + retrieval pipeline + agent | Azure Container Apps (as a Docker container) |
| Frontend | Next.js site | Azure Static Web Apps |

They are deployed **separately**. They are NOT automatically connected.

### The one thing to never forget

**Pushing to GitHub does not update anything running in the cloud.**

Code runs inside a **container image** — a frozen snapshot built at a moment in
time. Editing a file on my Mac changes a file on my Mac. The container in Azure
keeps running the old snapshot forever until something explicitly replaces it.

CI/CD is the robot that does the replacing. Delete the workflow file and pushing
to GitHub affects nothing in Azure again.

### Why heavy compute runs locally, not in the cloud

Ingestion (download dataset → chunk → embed → insert) runs **on my laptop**,
writing results to the Azure DB.

- Embeddings are computed once and never change → one-time job
- Running it in the cloud = rent a container, install PyTorch, run once, tear down
- More moving parts, zero benefit

**Interview line:** *"Ingest-once, serve-many. The data pipeline runs locally
against the cloud DB; only the serving path is containerized."*

BUT the deployed backend still needs the models — every user query must be
embedded before it can be compared. That's why the container needs 2–4 GB RAM.

---

## PART 2 — CI vs CD

### CI — Continuous Integration → "is this code okay?"

File: `.github/workflows/ci.yml` (existed before this session)

Two jobs:
1. `test` — 10 unit tests (trie, heap, toposort, chunking). Fast, no infra.
2. `eval-gate` — spins up **real pgvector as a service container**, ingests 300
   problems, runs retrieval eval. **Fails the build if Recall@5 < 0.6.**

CI judges. It does not deploy.

### CD — Continuous Deployment → "get this code running"

File: `.github/workflows/deploy.yml` (built in this session)

Builds image → pushes to registry → updates Container App.

CD ships. It does not judge.

### Together
CI decides whether code deserves to ship; CD ships it.
**Still to do:** make `deploy` depend on `ci` passing (`needs:` keyword), so
broken code can't reach production. That's the "eval-gated deployment" story.

---

## PART 3 — THE DEPLOYMENT CHAIN

```
My code + Dockerfile
      ↓ build          (az acr build — builds in Azure, no local Docker needed)
   Docker image        (sealed box: OS + Python + libs + my code + models)
      ↓ push
Azure Container Registry (ACR)   — my private image storage
      ↓ pull
Azure Container Apps             — runs it, gives a public HTTPS URL
```

**Why a registry is needed:** the image is ~2GB. The server needs to download it
from somewhere. ACR = private DockerHub inside my Azure account.

---

## PART 4 — WHAT I ACTUALLY BUILT ON AZURE (in order)

### 1. Postgres Flexible Server — `algorag-pg-13258`
- Region UAE North, Burstable B1ms, 32GB storage
- **Allowlisted the pgvector extension:** `azure.extensions = VECTOR`
  (Azure blocks extensions by default; without this `CREATE EXTENSION vector` fails)
- Firewall rules: my laptop's IP + "allow Azure services"
  (cloud DBs refuse unknown IPs — a wrong IP shows as a *hang*, not an error)
- **Server ≠ database.** Had to separately create a database named `algorag`
  inside the server. Missing this = `database "algorag" does not exist`

### 2. Ingestion (from laptop → cloud DB)
```bash
export DATABASE_URL='postgresql://...@...postgres.database.azure.com:5432/algorag?sslmode=require'
python -m app.ingest.run
```
`sslmode=require` is mandatory on Azure Postgres.

### 3. Azure Container Registry — `algorag`
- Address: `algorag.azurecr.io`
- Enabled **Admin user** (Access keys blade) so Container Apps could pull.
  Tradeoff: admin user = one shared credential for the whole registry.
  Managed identity = per-service, auto-rotating, more secure. Used admin for speed.

### 4. Service Principal (the GitHub↔Azure trust) ← **MOST IMPORTANT CONCEPT**

GitHub is another company's computer. It can't just walk into my Azure account,
and nobody's watching to type a password. So:

- **Entra ID → App registrations → New registration** (`algorag-github-deploy`)
  - This creates a **robot identity** — not a person
- **Certificates & secrets → New client secret**
  - Client ID = the username (public)
  - Client secret **Value** = the password (shown ONCE, ever)
  - ⚠️ Copy the **Value** column, NOT the Secret ID. Getting this wrong gives
    `AADSTS7000215: Invalid client secret provided`
- **Resource group → Access control (IAM) → Add role assignment → Contributor**
  - Registering an identity and granting it permission are **separate steps**
  - Scoped to the **resource group only** — least privilege

**Interview line:** *"Scoped the service principal to a single resource group so
a leaked credential has a bounded blast radius."*

### 5. GitHub secrets
Repo → Settings → Secrets and variables → Actions:
- `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`, `AZURE_CLIENT_SECRET`

Write-only: GitHub never shows them again and scrubs them from logs (`***`).

### 6. Container App — `algorag-api`
- Created pointing at Microsoft's quickstart placeholder image
  (chicken-and-egg: the app needs *an* image, but the registry was empty)
- Ingress enabled, **target port 8000** (must match what uvicorn listens on)
- CPU 2 / Memory 4Gi
- Env vars: `DATABASE_URL`, `LLM_PROVIDER`

### 7. Static Web App — `algorag-web`
- Connected to the GitHub repo; Azure **auto-generated its own workflow file**
- Needs app setting `API_URL` = the Container App URL

---

## PART 5 — THE DEPLOY WORKFLOW, LINE BY LINE

```yaml
on:
  push:
    branches: [main]        # the push IS the deploy decision
```

```yaml
runs-on: ubuntu-latest      # fresh machine each run, destroyed after
                            # → "works on my machine" stops being a thing
```

```yaml
- uses: actions/checkout@v4 # runner starts empty; clone the repo onto it
```

```yaml
- uses: azure/login@v2      # authenticate as the robot using the 4 secrets
```

```yaml
- run: az acr build -r algorag -t algorag:${{ github.sha }} -t algorag:latest .
```
Uploads source to Azure, builds the image **there** (no local Docker needed).

**Why tag with `github.sha`:** every deploy gets a unique traceable tag. I can
look at a running container and know exactly which commit produced it, and roll
back by pointing at an older SHA. Tagging only `latest` makes that impossible.

```yaml
- run: |
    az containerapp ingress update -n algorag-api -g algorag-rg --target-port 8000
    az containerapp update -n algorag-api -g algorag-rg \
      --image algorag.azurecr.io/algorag:${{ github.sha }} \
      --cpu 2 --memory 4Gi \
      --set-env-vars DATABASE_URL="..." LLM_PROVIDER=ollama
```

**Principle:** anything fixed by clicking in a portal disappears when something
is recreated. Putting it in the pipeline makes it permanent and repeatable.
(This is the argument for Terraform / infrastructure-as-code.)

---

## PART 6 — HOW FRONTEND TALKS TO BACKEND

`frontend/lib/api.js` — every call is a **relative** path:
```js
fetch(`/api${path}`)     // no hostname
```

`frontend/next.config.mjs` — the actual link:
```js
const API_URL = process.env.API_URL ?? "http://localhost:8000";
rewrites: [{ source: "/api/:path*", destination: `${API_URL}/:path*` }]
```

Chain: browser → `/api/...` on frontend's own domain → Next.js rewrites →
Container App in Azure → FastAPI answers → back through Next → browser.

**Why built this way (my own code comment):** *"the browser only ever talks to
Next, so no CORS configuration is needed anywhere."* If the browser called the
Container App directly it'd be a cross-origin request and get blocked.

**One env var switches dev → prod.** Same pattern as `LLM_PROVIDER`
(Ollama local ↔ Azure OpenAI prod). The code never changes.

---

## PART 7 — BUGS I HIT (each one is an interview story)

### 1. `AADSTS7000215: Invalid client secret`
Copied Secret **ID** instead of Secret **Value**.
*Diagnostic value:* Azure found the app → client/tenant/subscription IDs were all
correct. Only the password was wrong. Error codes that specific narrow the search.

### 2. `ModuleNotFoundError: No module named 'app'`
CI had been **failing silently on every push for weeks** — I'd never opened the
Actions tab. Fix: `PYTHONPATH=. pytest tests/ -q`
*Lesson:* a quality gate nobody looks at is protecting nothing.

### 3. `TargetPort 80 does not match the listening port 8000`
Ingress forwarded to port 80; uvicorn listens on 8000. Nothing listening → no
replicas → blank page.
*Also learned:* Container Apps **won't kill a working revision for a broken one**,
and a failed revision **won't retry itself** — the status message is frozen from
its last attempt. Fix = force a new revision.

### 4. Container never started, zero logs
`requirements.txt` pulls `sentence-transformers` → **PyTorch (~800MB)**. On start,
`main.py` imports the retrieval modules, which try to **download models from
HuggingFace at runtime**. Slow start + memory pressure → never binds the port.

**Fix — bake models into the image at build time:**
```dockerfile
RUN python -c "from sentence_transformers import SentenceTransformer, CrossEncoder; \
    SentenceTransformer('sentence-transformers/all-MiniLM-L6-v2'); \
    CrossEncoder('cross-encoder/ms-marco-MiniLM-L-6-v2')"
```
Plus more memory (4Gi).

**Interview line:** *"Anything the app fetches at runtime is a startup risk. Bake
it into the image."* — real, common containerized-ML problem.

### 5. `connection to server at "127.0.0.1", port 5433 failed`
`DATABASE_URL` never saved in the portal → `config.py` fell back to
`localhost:5433` → nothing listening inside the container.
Fix: set it from the pipeline with `--set-env-vars` instead of the portal.

**Debugging lesson that runs through all of these:** a green workflow only means
the *commands* succeeded — not that the container started. Blank screen tells you
nothing; the container logs tell you everything. Historical logs (Log Analytics)
survive the container dying; real-time logs need a live replica.

---

## PART 8 — THE EVAL METRICS (my own code, `app/eval/`)

Standard information-retrieval metrics. I didn't invent them — I wrote the
harness that computes them, and the **15-question gold set** they run against.

**Recall@5** — did the correct problem appear anywhere in the top 5?
Ask 15 questions, right answer in top 5 for 14 → 0.93

**MRR (Mean Reciprocal Rank)** — *how high* did it rank?
rank 1 → 1/1 = 1.0 · rank 2 → 1/2 = 0.5 · rank 4 → 1/4 = 0.25, averaged.

| mode | Recall@5 | MRR | p50 ms |
|---|---:|---:|---:|
| dense | 0.73 | 0.528 | 28 |
| sparse | 0.53 | 0.369 | 2 |
| hybrid | 0.80 | 0.488 | 18 |
| rerank | **0.93** | **0.741** | 314 |

Each stage earns its keep. Rerank buys +0.13 Recall for ~11x latency — the classic
retrieve-then-rerank tradeoff.

**Why it matters:** most people testing an AI app check that it doesn't crash.
This checks that it's still *good*. `--gate 0.6` in CI = a regression test for
**quality**, not just correctness.

---

## PART 9 — SERVERLESS vs CONTAINERS (ToGo vs AlgoRAG)

**Serverless** (Lambda/Functions): no running process. Request arrives → container
starts → runs → thrown away. Pay per invocation. Zero traffic = zero cost.
Cost: **cold starts**.

**Containers**: always running, already warm. Pay by the hour regardless.

**Amazon ToGo → serverless was right.** Small stateless requests; the model lives
on Bedrock's servers, not mine. Lambda is just glue.

**AlgoRAG → containers are right.** Two transformer models must stay in RAM
(~hundreds of MB, seconds to load). On Lambda every cold start = ~10s wait.
With a warm container, they load once at startup.

**Rule:** serverless when work is short, bursty, stateless. Containers when
startup is expensive or something must stay warm in memory.

**Interview framing:** *"I didn't pick containers because containers are good. I
picked them because two transformer models in RAM make cold starts unacceptable."*

---

## PART 10 — AWS ↔ AZURE MAP

| Azure | AWS |
|---|---|
| Container Apps | App Runner / ECS Fargate |
| Container Registry (ACR) | ECR |
| Azure DB for PostgreSQL | RDS |
| Entra ID service principal | IAM role/user + access key |
| Resource group | (no true equivalent — CloudFormation stack, roughly) |
| Azure OpenAI | Bedrock |
| Static Web Apps | Amplify Hosting / S3+CloudFront |
| Azure Functions | Lambda |

---

## STILL TO DO

- [ ] Azure OpenAI resource + deploy gpt-4o-mini; flip `LLM_PROVIDER=azure`
      (`/ask` endpoints are dead until then — no Ollama in the cloud)
- [ ] Static Web App `API_URL` setting → Container App URL
- [ ] **Move DB password out of `deploy.yml` into a GitHub secret** (currently
      plain text in a public repo — do before showing anyone)
- [ ] Wire `deploy` to require `ci` passing (`needs: [test, eval-gate]`)
- [ ] Downgrade ACR from Standard (~$20/mo) to Basic (~$5/mo)
- [ ] `az group delete -n algorag-rg --yes` when not demoing (~$15–25/mo otherwise)
