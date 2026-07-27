# Deploying AlgoRAG to Azure

Architecture in the cloud:

```
Azure Static Web Apps (Next.js)
        │  /api/* proxied to ↓
Azure Container Apps (FastAPI + models)  ──►  Azure Database for PostgreSQL (pgvector)
        │
        └────────────────────────────────►  Azure OpenAI (gpt-4o-mini)
```

The only code difference vs local: `LLM_PROVIDER=azure` swaps Ollama for
Azure OpenAI behind the provider abstraction (`app/generation/provider.py`).
Nothing else in the pipeline changes.

Prerequisites: an Azure account (Azure for Students gives free credit), the
Azure CLI (`az`), and Docker. Log in once: `az login`.

Pick names/region up front and reuse them:

```bash
RG=algorag-rg            # resource group
LOC=eastus               # region
PG=algorag-pg-$RANDOM    # postgres server (must be globally unique)
ACR=algoragacr$RANDOM    # container registry (unique, lowercase, no dashes)

az group create -n $RG -l $LOC
```

---

## 1. Postgres with pgvector

```bash
az postgres flexible-server create \
  -g $RG -n $PG -l $LOC \
  --tier Burstable --sku-name Standard_B1ms \
  --storage-size 32 \
  --admin-user algorag --admin-password 'ChangeMe_Str0ng!' \
  --database-name algorag \
  --public-access 0.0.0.0   # allow Azure services; tighten later

# enable the pgvector extension (allowlist it, then CREATE EXTENSION at ingest)
az postgres flexible-server parameter set \
  -g $RG -s $PG --name azure.extensions --value VECTOR
```

Your `DATABASE_URL` is now:

```
postgresql://algorag:ChangeMe_Str0ng!@$PG.postgres.database.azure.com:5432/algorag?sslmode=require
```

`init_schema()` in `app/db.py` runs `CREATE EXTENSION IF NOT EXISTS vector`,
which works once VECTOR is allowlisted above. `sslmode=require` is mandatory
on Azure Postgres — psycopg respects it from the URL.

---

## 2. Ingest the data (run once, from your laptop)

No need to run ingestion in the cloud — just point it at the Azure DB:

```bash
export DATABASE_URL='postgresql://algorag:ChangeMe_Str0ng!@'$PG'.postgres.database.azure.com:5432/algorag?sslmode=require'
source .venv/bin/activate
python -m app.ingest.run        # download → chunk → embed → insert (~10 min)
python -m app.ingest.topics     # backfill topic tags
# optional: python -m app.ingest.kg && python -m app.ingest.kg --apply
```

Verify: `python -c "from app.db import get_conn; print(get_conn().execute('select count(*) from problems').fetchone())"`

---

## 3. Azure OpenAI

```bash
az cognitiveservices account create \
  -g $RG -n algorag-openai -l $LOC \
  --kind OpenAI --sku S0

# deploy a model — the DEPLOYMENT name is what the app addresses
az cognitiveservices account deployment create \
  -g $RG -n algorag-openai \
  --deployment-name gpt-4o-mini \
  --model-name gpt-4o-mini --model-version "2024-07-18" \
  --model-format OpenAI --sku-capacity 10 --sku-name Standard
```

Grab the endpoint + key:

```bash
az cognitiveservices account show -g $RG -n algorag-openai --query properties.endpoint -o tsv
az cognitiveservices account keys list -g $RG -n algorag-openai --query key1 -o tsv
```

---

## 4. Backend → Azure Container Apps

Build the image (the repo already has a working `Dockerfile`) and push to ACR:

```bash
az acr create -g $RG -n $ACR --sku Basic --admin-enabled true
az acr build -r $ACR -t algorag:latest .        # builds in the cloud, no local Docker push needed
```

Create the Container Apps environment + the app, wiring every secret as env:

```bash
az containerapp env create -g $RG -n algorag-env -l $LOC

az containerapp create \
  -g $RG -n algorag-api \
  --environment algorag-env \
  --image $ACR.azurecr.io/algorag:latest \
  --registry-server $ACR.azurecr.io \
  --target-port 8000 --ingress external \
  --cpu 1 --memory 2Gi \
  --min-replicas 1 \
  --env-vars \
     DATABASE_URL="postgresql://algorag:ChangeMe_Str0ng!@$PG.postgres.database.azure.com:5432/algorag?sslmode=require" \
     LLM_PROVIDER=azure \
     AZURE_OPENAI_ENDPOINT="https://algorag-openai.openai.azure.com" \
     AZURE_OPENAI_API_KEY="<key1 from step 3>" \
     AZURE_OPENAI_DEPLOYMENT=gpt-4o-mini
```

Notes:
- **2 GiB memory** — the MiniLM embedder + cross-encoder reranker load into
  RAM. 1 GiB will OOM-crash on first search.
- **min-replicas 1** — keep one instance warm so the models don't reload
  (cold starts are slow because of the model download).
- Get the URL: `az containerapp show -g $RG -n algorag-api --query properties.configuration.ingress.fqdn -o tsv`
- Smoke test: `curl https://<fqdn>/health` → should show your problem/chunk counts.

---

## 5. Frontend → Azure Static Web Apps

The proxy now reads `API_URL` (see `frontend/next.config.mjs`). Point it at
the backend and deploy:

```bash
cd frontend
# set API_URL to the Container App URL from step 4 (with https://)
az staticwebapp create \
  -g $RG -n algorag-web -l $LOC \
  --source . --branch main \
  --app-location "/frontend" --output-location ".next" \
  --login-with-github
```

(Static Web Apps wires a GitHub Action that builds on every push. Set the
`API_URL` app setting in the portal → Configuration, or via
`az staticwebapp appsettings set`.)

Alternative if you'd rather keep it all containers: build the frontend into
its own image and deploy a second Container App the same way as step 4.

---

## 6. Prove it works

- `https://<web-url>` loads the landing page and chat.
- Ask a question → answer streams token-by-token with citations.
- `https://<api-fqdn>/search/compare?q=find pair adding to target` → all
  four retrieval modes, Two Sum surfacing at rank 1 in rerank.

---

## Cost & teardown

Roughly $15–25/month, dominated by the Postgres Burstable server. Container
Apps and Static Web Apps have free monthly grants; gpt-4o-mini tokens are
pennies. When you're not demoing:

```bash
az group delete -n $RG --yes --no-wait   # deletes everything at once
```

Recreate later by re-running this guide — ingestion is the only slow step.

---

## Interview talking points this deploy earns you

- **Provider abstraction paid off:** Ollama in dev, Azure OpenAI in prod,
  swapped by one env var — the RAG pipeline never changed. (`provider.py`)
- **Same Postgres, managed:** pgvector runs identically local (Docker) and
  in Azure Flexible Server; the HNSW index and SQL are unchanged.
- **Ingest-once, serve-many:** data pipeline runs from a laptop against the
  cloud DB — no need to containerize a one-off batch job.
- **Right-sized compute:** 2 GiB because two transformer models sit in RAM;
  a warm replica avoids reload latency. Shows you reason about resources.
