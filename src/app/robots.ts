import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Private or useless for search. (Pages that are crawlable but not indexed are marked noindex in next.config.ts.)
        disallow: ["/admin", "/api/", "/account", "/cart", "/checkout", "/delete-account", "/verify-phone", "/forgot-password"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
