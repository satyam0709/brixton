import { DISALLOWED_CRAWLER_PREFIXES } from "@/lib/seo/constants";
import { resolveSiteUrl } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export default function robots() {
  const siteUrl = resolveSiteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: DISALLOWED_CRAWLER_PREFIXES.map((prefix) => `${prefix}/`),
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
