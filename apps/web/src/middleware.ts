import { defineMiddleware } from "astro:middleware";
import { DEFAULT_LOCALE, isLocale, type Locale } from "@mamanona/shared";
import { serverApi } from "@/lib/api.server";

function preferred(header: string | null): Locale {
  for (const part of (header ?? "").split(",")) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isLocale(code)) return code;
  }
  return DEFAULT_LOCALE;
}

export const onRequest = defineMiddleware((context, next) => {
  const { pathname, search } = context.url;
  // Toute adresse sans langue (« /quiz ») est renvoyée vers la langue du visiteur (« /fr/quiz »).
  const first = pathname.split("/")[1];
  const isPage = !pathname.startsWith("/api/") && !pathname.startsWith("/_") && !/\.[a-z0-9]+$/i.test(pathname);
  if (isPage && !isLocale(first)) {
    const lang = preferred(context.request.headers.get("accept-language"));
    return context.redirect(`/${lang}${pathname === "/" ? "" : pathname}${search}`, 307);
  }
  // Les pages prérendues n'ont pas de requête réelle : pas d'appel à l'API pour elles.
  if (!context.isPrerendered) context.locals.api = serverApi(context.request);
  return next();
});
