/**
 * Période du tableau de bord admin, comme dans le gestionnaire de pubs Meta :
 * des choix rapides (aujourd'hui, hier, 7 derniers jours…) ou deux dates au choix.
 * Les jours sont ceux de Casablanca ; `du` et `au` sont inclus (AAAA-MM-JJ), `du` vide = depuis le début.
 */
export type PeriodeId = "aujourdhui" | "hier" | "7j" | "14j" | "30j" | "90j" | "mois" | "mois-dernier" | "12m" | "tout" | "perso";
export type Periode = { id: PeriodeId; du: string; au: string; label: string };

export const PERIODE_CHOIX: { id: Exclude<PeriodeId, "perso">; label: string }[] = [
  { id: "aujourdhui", label: "Aujourd’hui" },
  { id: "hier", label: "Hier" },
  { id: "7j", label: "7 derniers jours" },
  { id: "14j", label: "14 derniers jours" },
  { id: "30j", label: "30 derniers jours" },
  { id: "90j", label: "90 derniers jours" },
  { id: "mois", label: "Ce mois-ci" },
  { id: "mois-dernier", label: "Le mois dernier" },
  { id: "12m", label: "12 derniers mois" },
  { id: "tout", label: "Depuis le début" },
];

/** Anciennes adresses (?periode=7, 30…) : gardées pour les liens déjà enregistrés. */
const ANCIENS: Record<string, PeriodeId> = { "7": "7j", "30": "30j", "90": "90j", "365": "12m", "0": "tout" };
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (day: string, n: number) => iso(new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000));
export const todayCasablanca = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Casablanca" }).format(now);

export function periodeFrom(sp: URLSearchParams, now = new Date()): Periode {
  const today = todayCasablanca(now);
  const raw = sp.get("periode") ?? "30j";
  const id = (ANCIENS[raw] ?? raw) as PeriodeId;
  const label = (x: PeriodeId) => PERIODE_CHOIX.find((p) => p.id === x)?.label ?? "Personnalisée";
  const [y, m] = today.split("-").map(Number);
  const firstOf = (yy: number, mm: number) => iso(new Date(Date.UTC(yy, mm - 1, 1)));
  switch (id) {
    case "aujourdhui": return { id, du: today, au: today, label: label(id) };
    case "hier": { const d = addDays(today, -1); return { id, du: d, au: d, label: label(id) }; }
    case "7j": return { id, du: addDays(today, -6), au: today, label: label(id) };
    case "14j": return { id, du: addDays(today, -13), au: today, label: label(id) };
    case "90j": return { id, du: addDays(today, -89), au: today, label: label(id) };
    case "mois": return { id, du: firstOf(y, m), au: today, label: label(id) };
    case "mois-dernier": return { id, du: firstOf(y, m - 1), au: addDays(firstOf(y, m), -1), label: label(id) };
    case "12m": return { id, du: addDays(today, -364), au: today, label: label(id) };
    case "tout": return { id, du: "", au: today, label: label(id) };
    case "perso": {
      let du = sp.get("du") ?? "", au = sp.get("au") ?? "";
      if (!DAY_RE.test(au)) au = today;
      if (!DAY_RE.test(du)) du = addDays(au, -29);
      if (du > au) [du, au] = [au, du];
      return { id, du, au, label: label(id) };
    }
    default: return { id: "30j", du: addDays(today, -29), au: today, label: label("30j") };
  }
}

/** « 1 nov. – 22 nov. 2026 », ou un seul jour. */
export function periodeDates(p: Periode): string {
  const f = (d: string, year: boolean) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", ...(year ? { year: "numeric" } : {}), timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
  if (!p.du) return `jusqu’au ${f(p.au, true)}`;
  if (p.du === p.au) return f(p.au, true);
  return `${f(p.du, p.du.slice(0, 4) !== p.au.slice(0, 4))} – ${f(p.au, true)}`;
}
