import type { NextRequest } from "next/server"

import { updateSession } from "@/lib/supabase/middleware"

export async function proxy(request: NextRequest) {
  return updateSession(request)
}

export const config = {
  matcher: [
    // Skip static files, images, the AI chat stream and the PayOS webhook (no session).
    "/((?!_next/static|_next/image|favicon.ico|api/chat|api/payos|.*\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}
