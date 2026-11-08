import type { Locale } from "@mamanona/shared";
import { fill } from "@/lib/i18n/messages";
import { v2 } from "@/lib/i18n/v2";

/** « Bonjour, Salma » / « Bonsoir » selon l'heure au Maroc ; sans prénom pour un visiteur. */
export function greetingFor(locale: Locale, name: string | null, now = new Date()): string {
  const t = v2(locale);
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Africa/Casablanca" }).format(now));
  const hello = hour >= 18 || hour < 5 ? t.helloEvening : t.helloDay;
  return name ? fill(hello, { name: name.split(/\s+/)[0] }) : hello.replace(/\s*[,،]\s*\{name\}/, "");
}
