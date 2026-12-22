import { describe, expect, it } from "vitest"

import { peekStream } from "@/lib/ai/fallback"

type P = { type: string; error?: unknown }

function streamOf(parts: P[], throwAfter = false) {
  let i = 0
  return new ReadableStream<P>({
    pull(c) {
      if (i < parts.length) c.enqueue(parts[i++])
      else if (throwAfter) c.error(new Error("boom"))
      else c.close()
    },
  })
}

async function collect(s: ReadableStream<P>) {
  const out: P[] = []
  const r = s.getReader()
  for (;;) {
    const { done, value } = await r.read()
    if (done) return out
    out.push(value)
  }
}

describe("peekStream", () => {
  it("fails when the first real part is an error", async () => {
    const res = await peekStream(streamOf([{ type: "start" }, { type: "error", error: "503" }]))
    expect(res.ok).toBe(false)
  })
  it("fails when reading throws before any content", async () => {
    const res = await peekStream(streamOf([{ type: "start" }], true))
    expect(res.ok).toBe(false)
  })
  it("replays buffered parts then the rest on success", async () => {
    const parts = [{ type: "start" }, { type: "text-delta" }, { type: "finish" }]
    const res = await peekStream(streamOf(parts))
    expect(res.ok).toBe(true)
    if (res.ok) expect(await collect(res.stream)).toEqual(parts)
  })
})
