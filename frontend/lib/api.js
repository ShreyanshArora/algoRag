/** All backend calls in one place. /api/* is proxied to FastAPI by next.config. */

export async function getJSON(path) {
  const r = await fetch(`/api${path}`);
  if (!r.ok) throw new Error(`${r.status}: ${await r.text()}`);
  return r.json();
}

/** Consume an SSE stream (/ask/stream) and invoke onToken per piece. */
export async function streamAsk(query, onToken, opts = {}) {
  const params = new URLSearchParams({ q: query, ...opts });
  const r = await fetch(`/api/ask/stream?${params}`);
  if (!r.ok || !r.body) throw new Error(`stream failed: ${r.status}`);
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split("\n\n");
    buf = lines.pop(); // keep incomplete tail
    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const piece = line.slice(6);
      if (piece === "[DONE]") return;
      onToken(piece);
    }
  }
}
