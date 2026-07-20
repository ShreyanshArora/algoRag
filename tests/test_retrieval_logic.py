"""Tests for pure retrieval logic (no DB, no models)."""
from app.ingest.chunker import CHUNK_WORDS, OVERLAP_WORDS, chunk_text
from app.retrieval.fusion import rrf_fuse


def test_rrf_agreement_beats_single_list():
    a = [{"id": 1, "title": "A"}, {"id": 2, "title": "B"}, {"id": 3, "title": "C"}]
    b = [{"id": 2, "title": "B"}, {"id": 4, "title": "D"}, {"id": 1, "title": "A"}]
    fused = rrf_fuse([a, b], 4)
    titles = [r["title"] for r in fused]
    # B (ranks 2+1) must beat A (ranks 1+3); both beat single-list docs
    assert titles[0] == "B" and titles[1] == "A"
    assert set(titles[2:]) == {"C", "D"}


def test_rrf_empty_lists():
    assert rrf_fuse([[], []], 5) == []


def test_chunker_overlap():
    words = [f"w{i}" for i in range(400)]
    chunks = chunk_text("Title", " ".join(words))
    assert len(chunks) == 3
    # title prefix present on every chunk
    assert all(c.startswith("Title —") for c in chunks)
    # overlap: last OVERLAP_WORDS of chunk0's content reappear in chunk1
    c0 = chunks[0].split()[2:]          # drop "Title —"
    c1 = chunks[1].split()[2:]
    assert c0[-OVERLAP_WORDS:] == c1[:OVERLAP_WORDS]
    assert len(c0) == CHUNK_WORDS


def test_chunker_short_text():
    assert chunk_text("T", "just a few words") == ["T — just a few words"]
    assert chunk_text("T", "") == []
