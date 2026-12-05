import { siteUrl } from "@/lib/site";
import type { MetadataRoute } from "next";

/**
 * robots.txt: the site and docs are for search engines, the API isn't. The editor and play pages stay crawlable so search engines
 * can read their noindex (a disallowed page can still be listed, without a description, when other sites link to it)
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/"] },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
