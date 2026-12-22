"use client"

import { useChat } from "@ai-sdk/react"
import { ArrowUp, Sparkles, Square, X } from "lucide-react"
import { useEffect, useRef, useState, type FormEvent } from "react"

import { AI_OVERLOADED_MESSAGE } from "@/lib/ai/fallback"
import type { ChatUIMessage } from "@/lib/ai/tools"
import { cn } from "@/lib/utils"

import { ChatMessage } from "./chat-message"

const SUGGESTIONS = [
  "Cuối tuần này có sự kiện âm nhạc nào?",
  "Hội thảo công nghệ sắp tới?",
  "Vé của tôi",
]

export function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState("")
  const { messages, sendMessage, regenerate, status, stop, error, clearError } = useChat<ChatUIMessage>()
  const scrollRef = useRef<HTMLDivElement>(null)
  const busy = status === "submitted" || status === "streaming"

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" })
  }, [messages, status])

  // Allow any element to open the assistant via a custom event.
  useEffect(() => {
    const handler = () => setOpen(true)
    window.addEventListener("ticko:open-chat", handler)
    return () => window.removeEventListener("ticko:open-chat", handler)
  }, [])

  function send(text: string) {
    const value = text.trim()
    if (!value || busy) return
    clearError()
    void sendMessage({ text: value })
    setInput("")
  }

  const overloaded = error?.message.includes(AI_OVERLOADED_MESSAGE) ?? false

  function retry() {
    clearError()
    void regenerate()
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    send(input)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? "Đóng trợ lý AI" : "Mở trợ lý AI"}
        className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-50 inline-flex size-12 items-center justify-center gap-2 rounded-full bg-foreground sm:right-5 sm:bottom-5 sm:w-auto sm:px-5 text-sm font-medium text-background shadow-xl transition-transform hover:scale-[1.03]"
      >
        {open ? <X className="size-4" /> : <Sparkles className="size-4" />}
        <span className="hidden sm:inline">{open ? "Đóng" : "Hỏi Ticko AI"}</span>
      </button>

      <section
        aria-label="Trợ lý AI"
        className={cn(
          "fixed right-3 bottom-20 z-50 flex h-[min(600px,calc(100dvh-7rem))] w-[calc(100vw-1.5rem)] origin-bottom-right flex-col overflow-hidden rounded-[28px] border bg-background shadow-2xl transition-all sm:right-5 sm:w-[400px]",
          open ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0",
        )}
      >
        <header className="flex items-center gap-3 border-b px-5 py-4">
          <span className="grid size-9 place-items-center rounded-full bg-foreground text-background">
            <Sparkles className="size-4" />
          </span>
          <div>
            <p className="text-sm font-semibold">Ticko Assistant</p>
            <p className="text-xs text-muted-foreground">Tìm sự kiện · Kiểm tra vé · Hỗ trợ 24/7</p>
          </div>
        </header>

        <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {messages.length === 0 && (
            <div className="space-y-4 pt-6 text-center">
              <p className="font-display text-3xl">Xin chào 👋</p>
              <p className="text-sm text-muted-foreground">
                Mình có thể giúp bạn tìm sự kiện, xem giá vé và kiểm tra vé đã đặt.
              </p>
              <div className="flex flex-col items-center gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    className="rounded-full border bg-background px-4 py-2 text-sm shadow-sm transition-colors hover:bg-muted"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) => (
            <ChatMessage key={m.id} message={m} />
          ))}

          {status === "submitted" && (
            <div className="flex gap-1 px-2">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="size-2 animate-bounce rounded-full bg-muted-foreground/50"
                  style={{ animationDelay: `${i * 120}ms` }}
                />
              ))}
            </div>
          )}

          {error && (
            <div role="alert" className="space-y-2 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
              <p>
                {overloaded
                  ? "Trợ lý đang quá tải, vui lòng thử lại sau ít phút."
                  : "Có lỗi xảy ra, vui lòng thử lại."}
              </p>
              <button
                type="button"
                onClick={retry}
                className="rounded-full border border-destructive/40 px-3 py-1 text-xs font-semibold hover:bg-destructive/10"
              >
                Thử lại
              </button>
            </div>
          )}
        </div>

        <form onSubmit={onSubmit} className="flex items-center gap-2 border-t p-3">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Hỏi về sự kiện, giá vé…"
            maxLength={500}
            className="h-11 flex-1 rounded-full bg-muted px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          />
          {busy ? (
            <button
              type="button"
              onClick={() => stop()}
              aria-label="Dừng"
              className="grid size-11 place-items-center rounded-full bg-foreground text-background"
            >
              <Square className="size-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Gửi"
              className="grid size-11 place-items-center rounded-full bg-foreground text-background disabled:opacity-40"
            >
              <ArrowUp className="size-4" />
            </button>
          )}
        </form>
      </section>
    </>
  )
}

/** Button that opens the chat widget from anywhere (e.g. the hero). */
export function OpenChatButton({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => window.dispatchEvent(new Event("ticko:open-chat"))}
    >
      {children}
    </button>
  )
}
