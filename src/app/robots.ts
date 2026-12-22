import type { MetadataRoute } from "next"

import { getSiteUrl } from "@/lib/site"

export default function robots(): MetadataRoute.Robots {
  const site = getSiteUrl()
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/my-tickets", "/payment-history", "/login", "/register"] }],
    sitemap: `${site}/sitemap.xml`,
  }
}
