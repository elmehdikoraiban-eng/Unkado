import { Icon } from "@/components/Icon";
import { CATEGORIES, formatMad, type DossierSummary, type Locale } from "@mamanona/shared";
import { fill } from "@/lib/i18n/messages";
import { v2 } from "@/lib/i18n/v2";

const done = (d: DossierSummary) => d.status !== "open" || (d.total > 0 && d.paid >= d.total);

/** Cartes « Mes listes » : celles en cours d'abord, celles qui sont terminées ensuite. Rendu côté serveur seulement. */
export function MyLists({ lang, lists }: { lang: Locale; lists: DossierSummary[] }) {
  const t = v2(lang);
  const sorted = [...lists.filter((d) => !done(d)), ...lists.filter(done)];
  const cap = (n: string) => n.charAt(0).toLocaleUpperCase(lang) + n.slice(1);
  if (!sorted.length) return null;
  return (
    <section className="mt-2 lg:mt-12">
      <h2 className="section-title">{t.sideTitle}</h2>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sorted.map((d) => {
          const cats = CATEGORIES.filter((c) => d.topics.includes(c.id));
          const pct = d.total ? Math.min(100, Math.round((d.paid / d.total) * 100)) : 0;
          return (
            <li key={d.code}>
              <a href={`/${lang}/d/${d.code}`} className={`flex h-full flex-col ${done(d) ? "opacity-80" : ""} rounded-[var(--radius-card)] border border-line bg-surface p-4 transition hover:-translate-y-0.5 hover:shadow-md`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex -space-x-3 rtl:space-x-reverse">
                    {cats.slice(0, 3).map((c) => (
                      <img key={c.id} src={`/illus/${c.id}.webp`} alt="" width={56} height={56} className="size-14 rounded-2xl bg-sand p-1" />
                    ))}
                  </div>
                  <span className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${d.owner ? "bg-star-soft text-star-ink" : "bg-sand text-ink-soft"}`}>{d.owner ? `★ ${t.dashMine}` : t.meGuest}</span>
                </div>
                <p className="mt-4 text-lg font-semibold">{cap(d.babyName)}</p>
                {done(d) && (
                  <p className="mt-1 inline-flex w-fit rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">
                    <Icon name={d.status === "preparing" ? "box" : d.status === "shipped" ? "truck" : d.status === "delivered" ? "check" : "gift"} className="me-1 size-3.5" />
                    {d.status === "preparing" ? t.dashPreparing : d.status === "shipped" ? t.dashShipped : d.status === "delivered" ? t.dashDelivered : t.dashComplete}
                  </p>
                )}
                <p className="truncate text-sm text-muted">{cats.map((c) => c.name[lang]).join(", ")}</p>
                <div className="mt-auto pt-4">
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="font-semibold">{d.pot ? fill(t.potProgress, { paid: formatMad(d.paid, lang), total: formatMad(d.total, lang) }) : fill(t.progress, { paid: d.paid, total: d.total })}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sand"><div className="anim-fill h-full rounded-full bg-pistache" style={{ width: `${pct}%` }} /></div>
                </div>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
