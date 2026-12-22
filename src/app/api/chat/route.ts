import { createGoogle } from "@ai-sdk/google"
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  isStepCount,
  safeValidateUIMessages,
  streamText,
  toUIMessageStream,
} from "ai"
import { z } from "zod"

import { AI_OVERLOADED_MESSAGE, peekStream } from "@/lib/ai/fallback"
import { buildSystemPrompt } from "@/lib/ai/prompts"
import { chatTools } from "@/lib/ai/tools"

export const maxDuration = 30

const bodySchema = z.object({
  messages: z.array(z.unknown()).min(1).max(40),
})

// Server-only secret: never expose with NEXT_PUBLIC_.
const google = createGoogle({ apiKey: process.env.AI_API_KEY })

export async function POST(req: Request) {
  if (!process.env.AI_API_KEY) {
    return Response.json({ error: "AI_API_KEY chưa được cấu hình" }, { status: 500 })
  }

  const body = bodySchema.safeParse(await req.json().catch(() => null))
  if (!body.success) {
    return Response.json({ error: "Invalid request body" }, { status: 400 })
  }

  const validated = await safeValidateUIMessages({ messages: body.data.messages, tools: chatTools })
  if (!validated.success) {
    return Response.json({ error: "Invalid messages" }, { status: 400 })
  }

  const modelIds = [
    process.env.AI_MODEL ?? "gemini-3.5-flash",
    process.env.AI_FALLBACK_MODEL ?? "gemini-3.1-flash-lite",
  ].filter((id, i, all) => all.indexOf(id) === i)
  const messages = await convertToModelMessages(validated.data)

  let lastError: unknown
  for (const modelId of modelIds) {
    const result = streamText({
      model: google(modelId),
      instructions: buildSystemPrompt(),
      messages,
      tools: chatTools,
      stopWhen: isStepCount(5),
      // Errors are handled by peekStream below; keep the console quiet but visible.
      onError: ({ error }) => console.error(`[chat] model ${modelId} failed:`, error),
    })
    const peeked = await peekStream(result.stream)
    if (peeked.ok) {
      return createUIMessageStreamResponse({
        stream: toUIMessageStream({
          stream: peeked.stream,
          onError: () => AI_OVERLOADED_MESSAGE,
        }),
      })
    }
    lastError = peeked.error
    console.warn(`[chat] falling back from ${modelId}:`, lastError)
  }

  // Every model failed: clear, machine-readable error for the widget.
  return Response.json(
    { error: AI_OVERLOADED_MESSAGE, message: "Trợ lý đang quá tải, vui lòng thử lại sau ít phút." },
    { status: 503 },
  )
}
