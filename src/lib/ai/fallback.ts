/**
 * Stream fallback helpers for the chat route. A provider overload (503) only
 * shows up as an `error` part inside the stream, so we peek at the first
 * meaningful part before committing to a model.
 */

type Part = { type: string }

const PREAMBLE_TYPES = new Set(["start", "start-step"])

export type PeekResult<T extends Part> =
  | { ok: true; stream: ReadableStream<T> }
  | { ok: false; error: unknown }

/**
 * Reads parts until the first non-preamble one. If that is an `error` part (or
 * reading throws) → `{ ok:false }`; otherwise returns an equivalent stream that
 * replays the buffered parts followed by the rest.
 */
export async function peekStream<T extends Part>(source: ReadableStream<T>): Promise<PeekResult<T>> {
  const reader = source.getReader()
  const buffered: T[] = []
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (value.type === "error") {
        await reader.cancel().catch(() => undefined)
        return { ok: false, error: (value as T & { error?: unknown }).error ?? new Error("stream error") }
      }
      buffered.push(value)
      if (!PREAMBLE_TYPES.has(value.type)) break
    }
  } catch (error) {
    await reader.cancel().catch(() => undefined)
    return { ok: false, error }
  }

  let i = 0
  const stream = new ReadableStream<T>({
    async pull(controller) {
      if (i < buffered.length) {
        controller.enqueue(buffered[i++])
        return
      }
      const { done, value } = await reader.read()
      if (done) controller.close()
      else controller.enqueue(value)
    },
    cancel(reason) {
      return reader.cancel(reason)
    },
  })
  return { ok: true, stream }
}

export const AI_OVERLOADED_MESSAGE = "AI_OVERLOADED"
