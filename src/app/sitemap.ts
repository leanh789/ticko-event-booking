import type { MetadataRoute } from "next"

import { listPublishedEventSlugs } from "@/lib/data/public-events"
import { getSiteUrl } from "@/lib/site"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = getSiteUrl()
  const events = await listPublishedEventSlugs()
  return [
    { url: site, changeFrequency: "daily", priority: 1 },
    { url: `${site}/events`, changeFrequency: "daily", priority: 0.9 },
    ...events.map((e) => ({
      url: `${site}/events/${e.slug}`,
      lastModified: new Date(e.created_at),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ]
}
