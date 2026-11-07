import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/fr/d/", "/ar/d/", "/en/d/", "/fr/admin"] }], sitemap: `${SITE_URL}/sitemap.xml` };
}
