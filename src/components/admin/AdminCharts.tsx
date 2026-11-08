/** Graphiques de l'admin, dessinés côté serveur (SVG et barres en CSS) : pas de librairie, rien à charger. */

export const SERIES = [
  { key: "signups", label: "Inscriptions", color: "#5d6d45" },
  { key: "dossiers", label: "Listes créées", color: "#c98a7d" },
  { key: "claims", label: "Cadeaux réservés", color: "#7aa3c4" },
  { key: "paid", label: "Cadeaux payés", color: "#c9a227" },
] as const;

type Point = { day: string } & Record<(typeof SERIES)[number]["key"], number>;

export function TimeChart({ data }: { data: Point[] }) {
  const W = 800, H = 240, L = 34, R = 8, T = 10, B = 26;
  const max = Math.max(4, ...data.flatMap((d) => SERIES.map((s) => d[s.key])));
  const step = Math.ceil(max / 4);
  const top = step * 4;
  const x = (i: number) => L + (data.length <= 1 ? 0 : (i / (data.length - 1)) * (W - L - R));
  const y = (v: number) => T + (1 - v / top) * (H - T - B);
  const ticks = Math.min(8, data.length);
  const label = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-64 w-full" role="img" aria-label="Évolution quotidienne : inscriptions, listes, cadeaux réservés et payés">
        {[0, 1, 2, 3, 4].map((g) => (
          <g key={g}>
            <line x1={L} x2={W - R} y1={y(g * step)} y2={y(g * step)} stroke="var(--color-line)" />
            <text x={L - 6} y={y(g * step) + 4} textAnchor="end" fontSize="11" fill="var(--color-muted)">{g * step}</text>
          </g>
        ))}
        {Array.from({ length: ticks }, (_, t) => Math.round((t / Math.max(1, ticks - 1)) * (data.length - 1))).map((i) => (
          <text key={i} x={x(i)} y={H - 6} textAnchor="middle" fontSize="11" fill="var(--color-muted)">{data[i] && label(data[i].day)}</text>
        ))}
        {SERIES.map((s) => (
          <polyline key={s.key} fill="none" stroke={s.color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" points={data.map((d, i) => `${x(i)},${y(d[s.key])}`).join(" ")} />
        ))}
      </svg>
      <figcaption className="mt-2 flex flex-wrap justify-center gap-x-5 gap-y-1 text-xs text-ink-soft">
        {SERIES.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded-full" style={{ background: s.color }} />{s.label}</span>
        ))}
      </figcaption>
    </figure>
  );
}

export function Bars({ data, color = "#c98a7d" }: { data: { name: string; count: number }[]; color?: string }) {
  if (!data.length) return <p className="py-6 text-center text-sm text-muted">Aucune donnée sur la période.</p>;
  const max = Math.max(...data.map((d) => d.count));
  return (
    <ul className="grid gap-2">
      {data.map((d) => (
        <li key={d.name} className="grid grid-cols-[minmax(0,12rem)_1fr] items-center gap-3 text-sm">
          <span className="truncate text-end text-ink-soft" title={d.name}>{d.name}</span>
          <span className="flex items-center gap-2">
            <span className="h-4 rounded-e-md" style={{ width: `${Math.max(2, (d.count / max) * 85)}%`, background: color }} />
            <span className="tabular-nums text-xs text-ink-soft">{d.count}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
