"""The Mentor Agent — a LangGraph state machine over everything we built.

Read bottom-up if lost: build_agent() wires the picture; each node is a
plain function (state in, state-update out); the router decides the path.

Design notes you should be able to defend:
- Tools are OUR Phase 2-4 code. LangGraph adds routing + memory, not
  intelligence. The intelligence stays inspectable and hand-rolled.
- Router = LLM classification with a keyword FALLBACK. Never let a 3B
  model be a single point of failure on a trivial decision.
- Memory = MemorySaver checkpointer. State persists per thread_id
  (= session), which is what makes hint escalation work: hint_level
  lives in state and survives between requests.
"""
from typing import TypedDict

from langgraph.checkpoint.memory import MemorySaver
from langgraph.graph import END, StateGraph

from app.dsa.features import recommend
from app.dsa.graph import known_topics, learning_path
from app.generation.ollama_client import chat
from app.generation.rag import answer


class AgentState(TypedDict, total=False):
    question: str
    intent: str          # explain | hint | recommend | path
    hint_level: int      # persists across turns via the checkpointer
    last_topic: str      # what the hints have been about
    answer: str
    sources: list


# ---------- router ----------

ROUTER_PROMPT = """Classify the user's message into exactly one word.
explain   - wants a concept or problem explained
hint      - is stuck / wants a hint, not the full answer
recommend - wants problems to practice
path      - wants a study plan / what order to learn topics
Message: {q}
Answer with one word only."""

KEYWORDS = {
    "hint": ("hint", "stuck", "nudge", "don't tell", "dont tell"),
    "recommend": ("recommend", "practice", "which problem", "what should i solve"),
    "path": ("path", "roadmap", "study plan", "order should i learn", "learning path"),
}


def route(state: AgentState) -> dict:
    q = state["question"].lower()
    # 1) cheap deterministic pass
    for intent, words in KEYWORDS.items():
        if any(w in q for w in words):
            return {"intent": intent}
    # 2) LLM pass, with fallback to 'explain' if it rambles
    try:
        raw = chat([{"role": "user", "content": ROUTER_PROMPT.format(q=state["question"])}],
                   temperature=0.0).strip().lower()
        intent = next((i for i in ("hint", "recommend", "path", "explain") if i in raw), "explain")
    except Exception:
        intent = "explain"
    return {"intent": intent}


# ---------- tool nodes ----------

def explain_node(state: AgentState) -> dict:
    result = answer(state["question"], mode="explain")
    return {"answer": result["answer"], "sources": result["sources"]}


def hint_node(state: AgentState) -> dict:
    """THE memory showcase: same topic again -> escalate hint level."""
    topic = state["question"][:80].lower()
    same_topic = state.get("last_topic") == topic
    level = min(state.get("hint_level", 0) + 1, 3) if same_topic else 1
    result = answer(state["question"], mode="hint", level=level)
    return {
        "answer": f"(hint level {level}/3)\n{result['answer']}",
        "sources": result["sources"],
        "hint_level": level,
        "last_topic": topic,
    }


def recommend_node(state: AgentState) -> dict:
    q = state["question"].lower()
    topic = next((t for t in known_topics() if t in q), "array")
    difficulty = next((d for d in ("Easy", "Medium", "Hard") if d.lower() in q), "Easy")
    results = recommend(topic, difficulty, k=5)
    lines = [f"- {r['title']} ({r['difficulty']})" for r in results]
    return {"answer": f"Practice these for {topic}:\n" + "\n".join(lines), "sources": []}


def path_node(state: AgentState) -> dict:
    q = state["question"].lower()
    goal = next((t for t in sorted(known_topics(), key=len, reverse=True) if t in q), None)
    if not goal:
        return {"answer": f"Which topic? I know: {', '.join(sorted(known_topics()))}",
                "sources": []}
    steps = learning_path(goal)
    return {"answer": f"Path to {goal}:\n" + " → ".join(steps), "sources": []}


# ---------- wiring ----------

def build_agent():
    g = StateGraph(AgentState)
    g.add_node("router", route)
    g.add_node("explain", explain_node)
    g.add_node("hint", hint_node)
    g.add_node("recommend", recommend_node)
    g.add_node("path", path_node)

    g.set_entry_point("router")
    # conditional edge: read state written by the router, jump to that node
    g.add_conditional_edges("router", lambda s: s["intent"],
                            {i: i for i in ("explain", "hint", "recommend", "path")})
    for node in ("explain", "hint", "recommend", "path"):
        g.add_edge(node, END)

    # checkpointer = the memory. In-process for now; swapping to a
    # Postgres checkpointer later = persistence across restarts.
    return g.compile(checkpointer=MemorySaver())


agent = build_agent()


def run_agent(question: str, session_id: str) -> dict:
    state = agent.invoke(
        {"question": question},
        config={"configurable": {"thread_id": session_id}},
    )
    return {"intent": state.get("intent"), "answer": state.get("answer"),
            "sources": state.get("sources", [])}
