import type { MetadataRoute } from "next";
import { GUIDES } from "@/lib/guides";
import { LOCALES } from "@/lib/i18n/locales";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/quiz", "/guides"].flatMap((p) =>
    LOCALES.map((l) => ({
      url: `${SITE_URL}/${l}${p}`,
      alternates: { languages: Object.fromEntries(LOCALES.map((x) => [x, `${SITE_URL}/${x}${p}`])) },
    })),
  );
  const guides = GUIDES.map((g) => ({ url: `${SITE_URL}/fr/guides/${g.slug}`, lastModified: g.updated }));
  return [...pages, ...guides];
}
