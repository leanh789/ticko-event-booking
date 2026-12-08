import Link from "next/link"
import { Fragment, type ReactNode } from "react"

import type { ChatUIMessage } from "@/lib/ai/tools"
import { cn } from "@/lib/utils"

const TOOL_LABELS: Record<string, string> = {
  "tool-searchEvents": "Đang tìm sự kiện…",
  "tool-getEventDetails": "Đang xem chi tiết vé…",
  "tool-getMyBookings": "Đang kiểm tra vé của bạn…",
}

/** Minimal, safe markdown: [text](/internal-path) links and **bold**. No HTML injection. */
function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = []
  const pattern = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*/g
  let last = 0
  let match: RegExpExecArray | null
  let key = 0

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index))
    const [, label, href, bold] = match
    if (label && href) {
      const internal = href.startsWith("/") && !href.startsWith("//")
      nodes.push(
        internal ? (
          <Link key={key++} href={href} className="font-medium underline underline-offset-2">
            {label}
          </Link>
        ) : (
          <span key={key++}>{label}</span>
        ),
      )
    } else if (bold) {
      nodes.push(<strong key={key++}>{bold}</strong>)
    }
    last = pattern.lastIndex
  }
  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}

export function ChatMessage({ message }: { message: ChatUIMessage }) {
  const isUser = message.role === "user"

  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[85%] space-y-1 rounded-3xl px-4 py-2.5 text-sm leading-relaxed",
          isUser ? "rounded-br-md bg-foreground text-background" : "rounded-bl-md bg-muted",
        )}
      >
        {message.parts.map((part, i) => {
          if (part.type === "text") {
            return (
              <p key={i} className="whitespace-pre-wrap">
                {part.text.split("\n").map((line, j, arr) => (
                  <Fragment key={j}>
                    {renderInline(line)}
                    {j < arr.length - 1 && <br />}
                  </Fragment>
                ))}
              </p>
            )
          }
          if (part.type in TOOL_LABELS && "state" in part && part.state !== "output-available") {
            return (
              <p key={i} className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="size-1.5 animate-pulse rounded-full bg-brand" />
                {part.state === "output-error" ? "Không lấy được dữ liệu" : TOOL_LABELS[part.type]}
              </p>
            )
          }
          return null
        })}
      </div>
    </div>
  )
}
