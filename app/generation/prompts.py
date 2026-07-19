"""Prompt templates. This file IS the 'prompt engineering'.

Principles applied (each maps to a known failure mode):
- Grounding rule ("only from context") ....... fights hallucination
- Require citations [n] ...................... makes answers verifiable
- Explicit "say if context is insufficient" .. fights making things up
- Role + audience in system prompt ........... controls tone/level
- Hint LEVELS with hard rules about what NOT
  to reveal .................................. small models obey concrete
                                               prohibitions better than
                                               vague ones ("don't spoil")
"""

SYSTEM = """You are AlgoRAG, a data-structures-and-algorithms mentor for interview prep.
Rules:
- Base every claim ONLY on the CONTEXT block. Cite sources like [1], [2].
- If the context does not contain enough to answer, say exactly that — do not invent.
- Be concise and concrete. Use small examples over abstract talk.
- Audience: a student who knows basic programming but is new to the topic."""

EXPLAIN = """CONTEXT:
{context}

QUESTION: {question}

Explain using only the context above. Structure: core idea → approach →
complexity (time/space) → one tiny worked example. Cite sources."""

HINT = """CONTEXT:
{context}

The student is working on: {question}
Give ONLY a level-{level} hint.
- Level 1: a single guiding question. FORBIDDEN: naming the technique, any code.
- Level 2: name the technique and the key insight. FORBIDDEN: code, full steps.
- Level 3: step-by-step approach in words. FORBIDDEN: actual code.
Never exceed the current level. Cite the source problem."""


def build_context(results: list[dict]) -> str:
    """Retrieved rows -> numbered context block the model can cite.

    Numbering doubles as citation ids. We include title + difficulty as
    metadata — models use it ('this is an easy array problem...')."""
    blocks = []
    for i, r in enumerate(results, 1):
        blocks.append(f"[{i}] {r['title']} ({r['difficulty']})\n{r['chunk']}")
    return "\n\n".join(blocks)
