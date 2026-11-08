import type { Metadata } from "next";
import Link from "next/link";
import {
  confirmClaimAction,
  dossierStatusAction,
  productAction,
  rejectClaimAction,
  releaseClaimAction,
  settingsAction,
} from "@/app/admin-actions";
import { AdminPhoto } from "@/components/AdminPhoto";
import { CATEGORIES } from "@/lib/catalog";
import { roleLabel } from "@/lib/dossier";
import { formatMad } from "@/lib/i18n/locales";
import { adminClaims, adminDashboard, adminDossiers, adminStats, adminUsers, getSettings, listProducts } from "@/lib/server/dossiers";
import { Bars, TimeChart } from "@/components/admin/AdminCharts";
import { Logo } from "@/components/Logo";
import { QUESTIONS } from "@/lib/quiz";
import { notFound, redirect } from "next/navigation";
import { currentUser, isAdmin } from "@/lib/server/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

const TABS = [
  { id: "tableau", label: "Tableau de bord" },
  { id: "virements", label: "Virements" },
  { id: "dossiers", label: "Dossiers et livraison" },
  { id: "produits", label: "Produits et stock" },
  { id: "utilisateurs", label: "Utilisateurs" },
  { id: "reglages", label: "Réglages" },
] as const;

const input = "rounded-[var(--radius-small)] border border-line-strong bg-surface px-2.5 py-1.5 text-sm";
const btn = "rounded-[var(--radius-control)] bg-pistache px-4 py-1.5 text-sm font-bold text-on-pistache hover:brightness-95";
const btnGhost = "rounded-[var(--radius-control)] border border-line-strong px-4 py-1.5 text-sm font-semibold";
const when = (d: string | null) => (d ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" }).format(new Date(d)) : "—");

const CLAIM_LABEL = { reserved: "🟡 Réservé, sans reçu", review: "🔵 Reçu à vérifier", paid: "🟢 Payé" } as const;
const DOSSIER_LABEL = { open: "Ouvert", preparing: "En préparation", shipped: "Envoyé", delivered: "Livré" } as const;

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ onglet?: string; periode?: string }> }) {
  const { onglet, periode } = await searchParams;

  // Admin : seulement le compte d'El Mehdi. Pas connecté : on passe par la connexion ; autre compte : la page n'existe pas.
  if (!(await currentUser().catch(() => null))) redirect("/fr/connexion?retour=/fr/admin");
  if (!(await isAdmin())) notFound();

  const user = (await currentUser())!;
  const tab = TABS.find((t) => t.id === onglet)?.id ?? "tableau";
  const stats = await adminStats().catch(() => null);
  const days = PERIODS.find((p) => String(p.days) === periode)?.days ?? 30;

  return (
    <div data-admin="" className="min-h-dvh bg-canvas">
      <header className="sticky top-0 z-40 border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <Link href="/fr/admin" aria-label="Admin Mamanona"><Logo className="text-[1.3rem]" /></Link>
            <span className="rounded-md bg-sand px-2 py-0.5 text-xs font-semibold text-ink-soft">Admin</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden font-semibold sm:inline">{user.name}</span>
            <Link href="/fr/moi" className={btnGhost}>Retour au site</Link>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-7xl gap-8 px-4 py-6 lg:grid lg:grid-cols-[220px_1fr]">
        <aside className="mb-6 lg:mb-0">
          <nav aria-label="Administration" className="flex gap-1 overflow-x-auto pb-1 lg:sticky lg:top-20 lg:flex-col lg:overflow-visible lg:pb-0">
            {TABS.map((t) => {
              const count = t.id === "virements" ? stats?.review ?? 0 : 0;
              return (
                <Link key={t.id} href={`/fr/admin?onglet=${t.id}`} aria-current={tab === t.id ? "page" : undefined}
                  className={`flex items-center justify-between gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${tab === t.id ? "bg-ink text-canvas" : "text-ink-soft hover:bg-sand"}`}>
                  {t.label}
                  {count > 0 && <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-blush px-1.5 text-xs font-semibold text-ink">{count}<span className="sr-only"> à vérifier</span></span>}
                </Link>
              );
            })}
          </nav>
        </aside>
        <main className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{TABS.find((t) => t.id === tab)!.label}</h1>
          <div className="mt-5">{await safe(tab, days)}</div>
        </main>
      </div>
    </div>
  );
}

const PERIODS = [
  { days: 7, label: "7 derniers jours" },
  { days: 30, label: "30 derniers jours" },
  { days: 90, label: "90 derniers jours" },
  { days: 365, label: "12 derniers mois" },
  { days: 0, label: "Depuis le début" },
];

const card = "rounded-[var(--radius-card)] border border-line bg-surface";
const pct = (n: number, d: number) => (d > 0 ? `${((n / d) * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %` : "—");

function Kpi({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className={`${card} p-4`}>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

const optionLabel = (q: string, v: string) => QUESTIONS.find((x) => x.id === q)?.options.find((o) => o.value === v)?.label.fr ?? v;

async function Dashboard({ days }: { days: number }) {
  const d = await adminDashboard(days);
  const named = (rows: { key: string; count: number }[], name: (k: string) => string) => rows.map((r) => ({ name: name(r.key), count: r.count }));
  return (
    <>
      <p className="-mt-3 mb-4 text-sm text-ink-soft">Chiffres calculés en temps réel depuis la base de données.</p>
      <form method="get" className={`${card} mb-6 flex flex-wrap items-end gap-3 p-3`}>
        <input type="hidden" name="onglet" value="tableau" />
        <label className="flex flex-col gap-1 text-xs font-medium text-muted">
          Période
          <select name="periode" defaultValue={String(days)} className={`${input} h-10`}>
            {PERIODS.map((p) => <option key={p.days} value={p.days}>{p.label}</option>)}
          </select>
        </label>
        <button className={`${btn} h-10`}>Appliquer</button>
      </form>

      <section className={`${card} mb-6 p-4`}>
        <h2 className="font-semibold">Parcours des familles</h2>
        <p className="mt-1 text-xs text-muted">Sur la période : des inscriptions jusqu&apos;aux cadeaux payés. Les taux sont calculés par rapport à l&apos;étape d&apos;avant.</p>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Nouveaux comptes", d.newUsers, null],
            ["Listes créées", d.newDossiers, `${pct(d.newDossiers, d.newUsers)} des nouveaux comptes`],
            ["Listes avec un cadeau réservé", d.dossiersWithGift, `${pct(d.dossiersWithGift, d.newDossiers)} des listes`],
            ["Cadeaux payés", d.paid, `${formatMad(d.paidAmount, "fr")} encaissés`],
          ].map(([label, value, hint]) => (
            <li key={String(label)} className="rounded-[var(--radius-control)] border border-line p-3">
              <p className="text-sm text-muted">{label}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
              {hint && <p className="mt-1 text-xs font-medium text-brand">{hint}</p>}
            </li>
          ))}
        </ol>
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Comptes (total)" value={d.users} />
        <Kpi label="Listes (total)" value={d.dossiers} />
        <Kpi label="Listes partagées en famille" value={pct(d.sharedDossiers, d.newDossiers)} hint="Sur les listes de la période" />
        <Kpi label="Produits par liste" value={d.newDossiers ? (d.items / d.newDossiers).toLocaleString("fr-FR", { maximumFractionDigits: 1 }) : "—"} hint={`${d.items} produits ajoutés`} />
        <Kpi label="Réservés, sans reçu" value={d.reserved} hint="En attente du virement" />
        <Kpi label="Reçus à vérifier" value={d.review} hint="À confirmer dans Virements" />
        <Kpi label="Encaissé sur la période" value={formatMad(d.paidAmount, "fr")} />
        <Kpi label="Encaissé (total)" value={formatMad(d.paidAmountAll, "fr")} />
      </div>

      <section className={`${card} mt-6 p-4`}>
        <h2 className="mb-3 font-semibold">Évolution dans le temps</h2>
        <TimeChart data={d.series} />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className={`${card} p-4`}><h2 className="mb-3 font-semibold">Qui crée les listes</h2><Bars data={named(d.roles, (k) => roleLabel(k)?.fr ?? k)} /></section>
        <section className={`${card} p-4`}><h2 className="mb-3 font-semibold">Sujets choisis</h2><Bars data={named(d.topics, (k) => CATEGORIES.find((c) => c.id === k)?.name.fr ?? k)} color="#5d6d45" /></section>
        <section className={`${card} p-4`}><h2 className="mb-3 font-semibold">Fille ou garçon</h2><Bars data={named(d.sex, (k) => optionLabel("sex", k))} color="#7aa3c4" /></section>
        <section className={`${card} p-4`}><h2 className="mb-3 font-semibold">Où en est la grossesse</h2><Bars data={named(d.stage, (k) => optionLabel("stage", k))} color="#c9a227" /></section>
        <section className={`${card} p-4`}><h2 className="mb-3 font-semibold">Cadeaux les plus réservés</h2><Bars data={d.topProducts.map((p) => ({ name: p.name.fr, count: p.count }))} /></section>
        <section className={`${card} p-4`}>
          <h2 className="mb-3 font-semibold">Langue et jumeaux</h2>
          <Bars data={[...named(d.langs, (k) => ({ fr: "Français", ar: "Darija", en: "Anglais" })[k] ?? k), ...named(d.babies, (k) => optionLabel("babies", k))]} color="#5d6d45" />
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className={`${card} p-4`}>
          <h2 className="mb-3 font-semibold">Dernières inscriptions</h2>
          {d.latestUsers.length ? (
            <ul className="divide-y divide-line">
              {d.latestUsers.map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="min-w-0 truncate font-medium">{u.name} <span className="font-normal text-muted">· {roleLabel(u.role)?.fr ?? u.role}</span></span>
                  <span className="shrink-0 text-muted">{new Date(u.created_at).toLocaleDateString("fr-FR")}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted">Aucune inscription pour le moment.</p>}
        </section>
        <section className={`${card} p-4`}>
          <h2 className="mb-3 font-semibold">Dernières listes</h2>
          {d.latestDossiers.length ? (
            <ul className="divide-y divide-line">
              {d.latestDossiers.map((x) => (
                <li key={x.code} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <Link href={`/fr/d/${x.code}`} className="min-w-0 truncate font-medium hover:text-brand">{x.baby_name} <span className="font-normal text-muted">· {x.owner}</span></Link>
                  <span className="shrink-0 text-muted">{x.items} produits</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted">Aucune liste pour le moment.</p>}
        </section>
      </div>
    </>
  );
}

async function Users() {
  const users = await adminUsers();
  if (!users.length) return <p className="text-ink-soft">Aucun compte pour le moment.</p>;
  return (
    <div className={`${card} overflow-x-auto`}>
      <table className="w-full text-sm">
        <thead className="text-start text-xs text-muted">
          <tr>{["Nom", "Rôle", "E-mail", "Téléphone", "Listes", "Cadeaux", "Payé", "Inscrit le"].map((h) => <th key={h} className="px-3 py-2.5 text-start font-medium">{h}</th>)}</tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-t border-line">
              <td className="px-3 py-2 font-medium">{u.name}</td>
              <td className="px-3 py-2 text-ink-soft">{roleLabel(u.role)?.fr ?? u.role}</td>
              <td className="px-3 py-2 text-ink-soft">{u.email ?? "—"}</td>
              <td className="px-3 py-2 text-ink-soft" dir="ltr">{u.phone ?? "—"}</td>
              <td className="px-3 py-2 tabular-nums">{u.dossiers}</td>
              <td className="px-3 py-2 tabular-nums">{u.claims}</td>
              <td className="px-3 py-2 tabular-nums">{formatMad(u.paid_amount, "fr")}</td>
              <td className="px-3 py-2 text-muted">{new Date(u.created_at).toLocaleDateString("fr-FR")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Si la base ne répond pas, l'admin affiche la raison au lieu d'une page d'erreur. */
async function safe(tab: string, days: number) {
  try {
    if (tab === "tableau") return await Dashboard({ days });
    if (tab === "utilisateurs") return await Users();
    if (tab === "virements") return await Claims();
    if (tab === "dossiers") return await Dossiers();
    if (tab === "produits") return await Products();
    if (tab === "reglages") return await SettingsForm();
    return await Claims();
  } catch (e) {
    return (
      <p role="alert" className="rounded-[var(--radius-card)] bg-sun-soft p-4 text-sm">
        La base de données ne répond pas : <code>{e instanceof Error ? e.message.slice(0, 200) : "erreur inconnue"}</code>.
        Vérifie que Neon est bien connecté au projet dans Vercel, puis fais un Redeploy.
      </p>
    );
  }
}

async function Claims() {
  const claims = await adminClaims();
  if (!claims.length) return <p className="text-ink-soft">Aucune réservation en cours.</p>;
  return (
    <ul className="grid gap-3">
      {claims.map((c) => (
        <li key={c.id} className="grid gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-4 md:grid-cols-[1fr_auto]">
          <div className="min-w-0">
            <p className="text-sm font-semibold">{CLAIM_LABEL[c.status]}</p>
            <p className="mt-1 text-lg font-semibold">{formatMad(c.amount, "fr")} · <span dir="ltr" className="font-mono">{c.reference}</span></p>
            <p className="text-sm text-ink-soft">
              {c.product.fr}{c.qty > 1 ? ` × ${c.qty}` : ""} · dossier de {c.baby_name} (<Link className="underline" href={`/fr/d/${c.code}`}>{c.code}</Link>)
            </p>
            <p className="text-sm text-ink-soft">
              Par {c.payer} ({roleLabel(c.payer_role)?.fr}){c.payer_phone ? ` · ${c.payer_phone}` : ""} · réservé le {when(c.created_at)}
              {c.status === "reserved" && c.expires_at ? ` · expire le ${when(c.expires_at)}` : ""}
            </p>
            {c.admin_note && <p className="mt-1 text-sm text-danger">Note envoyée : {c.admin_note}</p>}
            {c.status !== "paid" && (
              <div className="mt-3 flex flex-wrap items-end gap-2">
                <form action={confirmClaimAction}><input type="hidden" name="id" value={c.id} /><button className={btn}>Confirmer le paiement</button></form>
                <form action={rejectClaimAction} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="id" value={c.id} />
                  <input name="note" maxLength={200} placeholder="Motif (ex. virement introuvable)" className={input} />
                  <button className={btnGhost}>Refuser le reçu</button>
                </form>
                <form action={releaseClaimAction}><input type="hidden" name="id" value={c.id} /><button className={btnGhost}>Libérer l&apos;article</button></form>
              </div>
            )}
          </div>
          {c.receipt && (
            <a href={c.receipt} target="_blank" rel="noopener noreferrer" className="block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.receipt} alt={`Reçu ${c.reference}`} className="max-h-64 w-auto rounded-xl border border-line" />
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

async function Dossiers() {
  const list = await adminDossiers();
  if (!list.length) return <p className="text-ink-soft">Aucun dossier pour le moment.</p>;
  return (
    <ul className="grid gap-3">
      {list.map((d) => {
        const complete = d.total > 0 && d.paid === d.total;
        return (
          <li key={d.code} className="rounded-[var(--radius-card)] border border-line bg-surface p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-lg font-semibold">
                  <Link className="underline-offset-4 hover:underline" href={`/fr/d/${d.code}`}>Dossier de {d.baby_name}</Link>
                  {complete && <span className="ms-2 rounded-full bg-brand-soft px-2 py-0.5 text-xs text-brand">Tout est payé</span>}
                  {!d.shared && <span className="ms-2 rounded-full bg-sand px-2 py-0.5 text-xs">Privé</span>}
                </p>
                <p className="text-sm text-ink-soft">
                  {d.owner} ({roleLabel(d.owner_role)?.fr}){d.owner_phone ? ` · ${d.owner_phone}` : ""} · créé le {when(d.created_at)}
                </p>
                <p className="mt-1 text-sm">
                  {d.paid}/{d.total} payés · {d.review} à vérifier · {d.reserved} réservés · encaissé {formatMad(d.paid_amount, "fr")}
                </p>
                <p className="mt-1 text-sm text-ink-soft">
                  Livraison : {[d.delivery_city, d.delivery_address, d.delivery_phone].filter(Boolean).join(" · ") || "adresse pas encore donnée"}
                </p>
              </div>
              <form action={dossierStatusAction} className="flex items-center gap-2">
                <input type="hidden" name="code" value={d.code} />
                <select name="status" defaultValue={d.status} className={input}>
                  {Object.entries(DOSSIER_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                <button className={btn}>Mettre à jour</button>
              </form>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

async function Products() {
  const products = await listProducts();
  const toValidate = products.filter((p) => p.active && p.stock === null).length;
  return (
    <div>
      <p className="text-sm text-ink-soft">
        Un article ne peut être payé que si son stock est rempli et supérieur à 0. Stock vide = pas encore validé (« Bientôt disponible »). Clique sur 📷 pour mettre la vraie photo du produit : elle s'affiche tout de suite dans les dossiers.
        {toValidate > 0 && <strong className="text-ink"> {toValidate} produits à valider.</strong>}
      </p>

      <details className="mt-4 rounded-[var(--radius-card)] border border-line bg-surface p-4">
        <summary className="font-semibold">➕ Ajouter un produit</summary>
        <form action={productAction} className="mt-3 grid gap-2 sm:grid-cols-3">
          <input name="name_fr" required placeholder="Nom (français)" className={input} />
          <input name="name_ar" placeholder="Nom (darija)" className={input} dir="rtl" />
          <input name="name_en" placeholder="Nom (anglais)" className={input} />
          <select name="category" className={input}>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name.fr}</option>)}</select>
          <input name="price" type="number" min={0} required placeholder="Prix (MAD)" className={input} />
          <input name="stock" type="number" min={0} placeholder="Stock" className={input} />
          <input name="emoji" placeholder="Emoji 🎁" className={input} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked /> En vente</label>
          <button className={`${btn} sm:col-span-2`}>Ajouter</button>
        </form>
      </details>

      {CATEGORIES.map((c) => {
        const rows = products.filter((p) => p.category === c.id);
        if (!rows.length) return null;
        return (
          <section key={c.id} className="mt-6">
            <h2 className="text-xl font-medium">{c.name.fr}</h2>
            <div className="mt-2 grid gap-2">
              {rows.map((p) => (
                <div key={p.id} className={`flex flex-col gap-3 rounded-[var(--radius-control)] border bg-surface p-3 sm:flex-row sm:items-center ${p.stock === null && p.active ? "border-sun" : "border-line"}`}>
                <AdminPhoto id={p.id} url={p.image_url} emoji={p.emoji} />
                <form action={productAction} className="grid flex-1 items-center gap-2 sm:grid-cols-[2.5rem_1fr_7rem_6rem_auto_auto]">
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="category" value={p.category} />
                  <input name="emoji" defaultValue={p.emoji} aria-label="Emoji" className={`${input} w-10 text-center`} />
                  <input name="name_fr" defaultValue={p.name.fr} aria-label="Nom" className={input} />
                  <label className="text-xs text-muted">Prix MAD<input name="price" type="number" min={0} defaultValue={p.price} className={`${input} block w-full`} /></label>
                  <label className="text-xs text-muted">Stock<input name="stock" type="number" min={0} defaultValue={p.stock ?? ""} placeholder="à valider" className={`${input} block w-full`} /></label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={p.active} /> En vente</label>
                  <button className={btn}>Enregistrer</button>
                </form>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

async function SettingsForm() {
  const s = await getSettings();
  const rows: Array<[keyof typeof s, string, string]> = [
    ["bank_holder", "Titulaire du compte", "Nom affiché aux familles"],
    ["bank_name", "Banque", "Ex. Attijariwafa bank"],
    ["bank_rib", "RIB (24 chiffres)", "Affiché à chaque personne qui réserve"],
    ["reservation_hours", "Délai pour payer une réservation (heures)", "Après ce délai sans reçu, l'article redevient libre"],
    ["delivery_city", "Ville de livraison", "Ex. Casablanca"],
    ["delivery_note", "Note de livraison", "Ex. Livraison sous 3 jours ouvrés"],
  ];
  return (
    <form action={settingsAction} className="grid max-w-xl gap-4">
      {rows.map(([k, label, hint]) => (
        <label key={k} className="text-sm font-semibold">
          {label}
          <input name={k} defaultValue={s[k]} dir={k === "bank_rib" ? "ltr" : undefined} className={`${input} mt-1 block w-full !py-2.5 !text-base`} />
          <span className="mt-1 block font-normal text-muted">{hint}</span>
        </label>
      ))}
      <button className={`${btn} !py-2.5`}>Enregistrer les réglages</button>
    </form>
  );
}
