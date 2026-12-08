import { ChatWidget } from "@/components/chatbot/chat-widget"
import { Footer } from "@/components/shared/footer"
import { Navbar } from "@/components/shared/navbar"

export default function MainLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <ChatWidget />
    </>
  )
}
