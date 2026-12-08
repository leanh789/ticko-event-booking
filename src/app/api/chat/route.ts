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

  const result = streamText({
    model: google(process.env.AI_MODEL ?? "gemini-3.5-flash"),
    instructions: buildSystemPrompt(),
    messages: await convertToModelMessages(validated.data),
    tools: chatTools,
    stopWhen: isStepCount(5),
  })

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  })
}
