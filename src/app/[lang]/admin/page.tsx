import type { Metadata } from "next";
import Link from "next/link";
import {
  confirmClaimAction,
  dossierStatusAction,
  productAction,
  rejectClaimAction,
  releaseClaimAction,
  deleteUserAction,
  grantAdminAction,
  revokeAdminAction,
  settingsAction,
} from "@/app/admin-actions";
import { AdminPhoto } from "@/components/AdminPhoto";
import { CATEGORIES } from "@/lib/catalog";
import { roleLabel } from "@/lib/dossier";
import { formatMad } from "@/lib/i18n/locales";
import { adminClaims, adminDashboard, adminDossiers, adminMembers, adminStats, adminUserDetail, adminUsers, getSettings, listProducts } from "@/lib/server/dossiers";
import { Bars, TimeChart } from "@/components/admin/AdminCharts";
import { AppShell } from "@/components/AppShell";
import { QUESTIONS } from "@/lib/quiz";
import { notFound, redirect } from "next/navigation";
import { currentUser, isAdmin, isOwner, OWNER_EMAILS } from "@/lib/server/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

const TABS = [
  { id: "tableau", label: "Tableau de bord" },
  { id: "virements", label: "Virements" },
  { id: "dossiers", label: "Dossiers et livraison" },
  { id: "produits", label: "Produits et stock" },
  { id: "utilisateurs", label: "Utilisateurs" },
  { id: "roles", label: "Rôles" },
  { id: "reglages", label: "Réglages" },
] as const;

const input = "rounded-[var(--radius-small)] border border-line-strong bg-surface px-2.5 py-1.5 text-sm";
const btn = "rounded-[var(--radius-control)] bg-pistache px-4 py-1.5 text-sm font-bold text-on-pistache hover:brightness-95";
const btnGhost = "rounded-[var(--radius-control)] border border-line-strong px-4 py-1.5 text-sm font-semibold";
const when = (d: string | null) => (d ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" }).format(new Date(d)) : "—");

const CLAIM_LABEL = { reserved: "🟡 Réservé, sans reçu", review: "🔵 Reçu à vérifier", paid: "🟢 Payé" } as const;
const DOSSIER_LABEL = { open: "Ouvert", preparing: "En préparation", shipped: "Envoyé", delivered: "Livré" } as const;

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ onglet?: string; periode?: string; q?: string; role?: string; id?: string; msg?: string }> }) {
  const sp = await searchParams;
  const { onglet, periode } = sp;

  // Admin : seulement le compte d'El Mehdi. Pas connecté : on passe par la connexion ; autre compte : la page n'existe pas.
  if (!(await currentUser().catch(() => null))) redirect("/fr/connexion?retour=/fr/admin");
  if (!(await isAdmin())) notFound();

  const user = (await currentUser())!;
  const tab = TABS.find((t) => t.id === onglet)?.id ?? "tableau";
  const stats = await adminStats().catch(() => null);
  const days = PERIODS.find((p) => String(p.days) === periode)?.days ?? 30;

  const ICONS = { tableau: "chart", virements: "clip", dossiers: "truck", produits: "box", utilisateurs: "users", roles: "lock", reglages: "settings" } as const;
  const adminNav = TABS.map((t) => ({ href: `/fr/admin?onglet=${t.id}`, label: t.label, icon: ICONS[t.id], on: tab === t.id, count: t.id === "virements" ? stats?.review ?? 0 : 0 }));
  const label = TABS.find((t) => t.id === tab)!.label;

  // Même mise en page que le reste du site : barre de gauche (rubriques de l'admin), barre du haut avec le titre et le compte.
  return (
    <AppShell locale="fr" user={{ id: user.id, name: user.name, role: user.role, avatarUrl: user.avatarUrl }} active="admin" title={`Admin · ${label}`} adminNav={adminNav}>
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-2 lg:px-8">
        <h1 className="mb-5 text-2xl font-semibold tracking-tight lg:sr-only">{label}</h1>
        {await safe(tab, days, sp)}
      </div>
    </AppShell>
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
      <p className="mb-4 text-sm text-ink-soft">Chiffres calculés en temps réel depuis la base de données.</p>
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
        <section className={`${card} p-4`}><h2 className="mb-3 font-semibold">Sujets choisis</h2><Bars data={named(d.topics, (k) => CATEGORIES.find((c) => c.id === k)?.name.fr ?? k)} color="#2e9e5b" /></section>
        <section className={`${card} p-4`}><h2 className="mb-3 font-semibold">Fille ou garçon</h2><Bars data={named(d.sex, (k) => optionLabel("sex", k))} color="#3b8fd9" /></section>
        <section className={`${card} p-4`}><h2 className="mb-3 font-semibold">Où en est la grossesse</h2><Bars data={named(d.stage, (k) => optionLabel("stage", k))} color="#ffc21a" /></section>
        <section className={`${card} p-4`}><h2 className="mb-3 font-semibold">Cadeaux les plus réservés</h2><Bars data={d.topProducts.map((p) => ({ name: p.name.fr, count: p.count }))} /></section>
        <section className={`${card} p-4`}>
          <h2 className="mb-3 font-semibold">Langue et jumeaux</h2>
          <Bars data={[...named(d.langs, (k) => ({ fr: "Français", ar: "Darija", en: "Anglais" })[k] ?? k), ...named(d.babies, (k) => optionLabel("babies", k))]} color="#2e9e5b" />
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className={`${card} p-4`}>
          <h2 className="mb-3 font-semibold">Dernières inscriptions</h2>
          {d.latestUsers.length ? (
            <ul className="divide-y divide-line">
              {d.latestUsers.map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="min-w-0 truncate font-medium">{u.name} <span className="font-normal text-muted">· {roleName(u.role)}</span></span>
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

type UsersParams = { q?: string; role?: string; id?: string; msg?: string };

/** « homme » / « femme » : comptes créés à l'inscription, avant de choisir un rôle dans une liste. */
const roleName = (r: string) => roleLabel(r)?.fr ?? ({ homme: "Homme", femme: "Femme" } as Record<string, string>)[r] ?? r;
/** Numéro marocain 06… → lien WhatsApp 2126… */
const waLink = (phone: string) => {
  const d = phone.replace(/\D/g, "");
  return `https://wa.me/${d.startsWith("0") ? `212${d.slice(1)}` : d}`;
};
const iconBtn = "inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-xs font-semibold text-ink-soft hover:bg-sand hover:text-ink";
const MSG: Record<string, [string, string]> = {
  deleted: ["Compte supprimé, avec ses listes et ses réservations.", "bg-brand-soft"],
  money: ["Suppression refusée : ce compte a des cadeaux payés ou des reçus à vérifier (par lui ou sur ses listes).", "bg-sun-soft"],
  self: ["Le compte du propriétaire ne peut pas être supprimé.", "bg-sun-soft"],
  missing: ["Ce compte n'existe plus.", "bg-sun-soft"],
  ok: ["Accès à l'admin donné. La personne voit « Admin » dans son menu de compte.", "bg-brand-soft"],
  revoked: ["Accès à l'admin retiré.", "bg-brand-soft"],
  already: ["Ce compte a déjà accès à l'admin.", "bg-sun-soft"],
  unknown: ["Aucun compte avec cet e-mail. La personne doit d'abord créer son compte sur Mamanona.", "bg-sun-soft"],
  email: ["Cet e-mail n'est pas valide.", "bg-sun-soft"],
  owner: ["Seul le propriétaire peut donner ou retirer l'accès.", "bg-sun-soft"],
};
const Flash = ({ msg }: { msg?: string }) => (msg && MSG[msg] ? <p role="status" className={`mb-4 rounded-[var(--radius-card)] px-4 py-3 text-sm font-medium ${MSG[msg][1]}`}>{MSG[msg][0]}</p> : null);

async function Users({ q = "", role = "", msg }: UsersParams) {
  const all = await adminUsers();
  const needle = q.trim().toLowerCase();
  const users = all.filter((u) =>
    (!role || (role === "listes" ? u.dossiers > 0 : role === "payeurs" ? u.paid_amount > 0 : u.role === role)) &&
    (!needle || [u.name, u.email ?? "", u.phone ?? ""].some((v) => v.toLowerCase().includes(needle))));
  const roles = [...new Set(all.map((u) => u.role))];
  return (
    <>
      <Flash msg={msg} />
      <form method="get" className={`${card} mb-4 flex flex-wrap items-end gap-3 p-3`}>
        <input type="hidden" name="onglet" value="utilisateurs" />
        <label className="flex min-w-56 flex-1 flex-col gap-1 text-xs font-medium text-muted">
          Rechercher
          <input name="q" defaultValue={q} placeholder="Nom, e-mail ou téléphone" className={`${input} h-10`} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-muted">
          Afficher
          <select name="role" defaultValue={role} className={`${input} h-10`}>
            <option value="">Tous les comptes</option>
            <option value="listes">Avec au moins une liste</option>
            <option value="payeurs">Qui ont payé un cadeau</option>
            {roles.map((r) => <option key={r} value={r}>{roleName(r)}</option>)}
          </select>
        </label>
        <button className={`${btn} h-10`}>Filtrer</button>
        {(q || role) && <Link href="/fr/admin?onglet=utilisateurs" className="flex h-10 items-center text-sm font-semibold text-ink-soft underline">Effacer</Link>}
      </form>
      <p className="mb-2 text-sm text-muted">{users.length} compte{users.length > 1 ? "s" : ""}{users.length !== all.length ? ` sur ${all.length}` : ""}</p>
      {users.length === 0 ? <p className="text-ink-soft">Aucun compte ne correspond.</p> : (
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full text-sm">
            <thead className="text-xs text-muted">
              <tr>{["Compte", "Rôle", "Listes", "Cadeaux", "Payé", "Inscrit le", ""].map((h, i) => <th key={i} className={`px-3 py-2.5 font-medium ${i >= 2 && i <= 4 ? "text-end" : "text-start"}`}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-line hover:bg-canvas/60">
                  <td className="px-3 py-2">
                    <Link href={`/fr/admin?onglet=utilisateurs&id=${u.id}`} className="font-semibold hover:text-brand">{u.name}</Link>
                    <span className="block text-xs text-muted">{[u.email, u.phone].filter(Boolean).join(" · ") || "Sans contact"}</span>
                  </td>
                  <td className="px-3 py-2 text-ink-soft">{roleName(u.role)}</td>
                  <td className="px-3 py-2 text-end tabular-nums">{u.dossiers}</td>
                  <td className="px-3 py-2 text-end tabular-nums">{u.claims}</td>
                  <td className="px-3 py-2 text-end tabular-nums">{u.paid_amount ? formatMad(u.paid_amount, "fr") : "—"}</td>
                  <td className="px-3 py-2 text-muted">{new Date(u.created_at).toLocaleDateString("fr-FR")}</td>
                  <td className="px-3 py-2">
                    <div className="flex justify-end gap-1.5">
                      {u.phone && <a href={waLink(u.phone)} target="_blank" rel="noopener noreferrer" className={iconBtn}>WhatsApp</a>}
                      {u.email && <a href={`mailto:${u.email}`} className={iconBtn}>E-mail</a>}
                      <Link href={`/fr/admin?onglet=utilisateurs&id=${u.id}`} className={iconBtn}>Voir</Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

async function UserDetail({ id, msg }: { id: string; msg?: string }) {
  const u = /^[0-9a-f-]{36}$/.test(id) ? await adminUserDetail(id) : null;
  if (!u) return <><Flash msg="missing" /><Link href="/fr/admin?onglet=utilisateurs" className={btnGhost}>← Tous les comptes</Link></>;
  return (
    <>
      <Link href="/fr/admin?onglet=utilisateurs" className="text-sm font-semibold text-ink-soft hover:text-ink">← Tous les comptes</Link>
      <div className="mt-3"><Flash msg={msg} /></div>
      <section className={`${card} p-4`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">{u.name}</h2>
            <p className="text-sm text-ink-soft">{roleName(u.role)} · inscrit le {when(u.created_at)}</p>
            <p className="mt-1 text-sm text-ink-soft">{u.email ?? "Pas d'e-mail"} · <span dir="ltr">{u.phone ?? "pas de téléphone"}</span></p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {u.phone && <a href={waLink(u.phone)} target="_blank" rel="noopener noreferrer" className={iconBtn}>WhatsApp</a>}
            {u.phone && <a href={`tel:${u.phone}`} className={iconBtn}>Appeler</a>}
            {u.email && <a href={`mailto:${u.email}`} className={iconBtn}>E-mail</a>}
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-3 gap-3">
          {[["Listes", String(u.dossiers)], ["Cadeaux réservés", String(u.claims)], ["Payé", formatMad(u.paid_amount, "fr")]].map(([k, v]) => (
            <div key={k} className="rounded-[var(--radius-control)] border border-line p-3"><dt className="text-xs text-muted">{k}</dt><dd className="mt-0.5 text-lg font-bold tabular-nums">{v}</dd></div>
          ))}
        </dl>
      </section>

      <section className={`${card} mt-4 p-4`}>
        <h2 className="mb-2 font-semibold">Ses listes</h2>
        {u.lists.length ? (
          <ul className="divide-y divide-line text-sm">
            {u.lists.map((l) => (
              <li key={l.code} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <Link href={`/fr/d/${l.code}`} className="font-medium hover:text-brand">Liste de {l.baby_name} <span className="font-normal text-muted">· {l.code}{l.shared ? "" : " · privée"}</span></Link>
                <span className="text-muted">{l.paid}/{l.items} payés · {DOSSIER_LABEL[l.status]} · {new Date(l.created_at).toLocaleDateString("fr-FR")}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted">Aucune liste.</p>}
      </section>

      <section className={`${card} mt-4 p-4`}>
        <h2 className="mb-2 font-semibold">Ses cadeaux offerts</h2>
        {u.gifts.length ? (
          <ul className="divide-y divide-line text-sm">
            {u.gifts.map((g) => (
              <li key={g.reference} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span><span className="font-medium">{g.product.fr}</span> <span className="text-muted">· pour <Link className="underline" href={`/fr/d/${g.code}`}>{g.baby_name}</Link> · <span dir="ltr" className="font-mono">{g.reference}</span></span></span>
                <span className="text-muted">{CLAIM_LABEL[g.status]} · {formatMad(g.amount, "fr")}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted">Aucun cadeau réservé.</p>}
      </section>

      <details className="mt-4 rounded-[var(--radius-card)] border border-danger-line bg-danger-soft p-4">
        <summary className="cursor-pointer text-sm font-semibold text-danger">Supprimer ce compte…</summary>
        <p className="mt-2 text-sm text-ink-soft">Le compte, ses {u.dossiers} liste(s) et ses réservations seront effacés pour de bon. C&apos;est refusé s&apos;il y a des cadeaux payés ou des reçus à vérifier.</p>
        <form action={deleteUserAction} className="mt-3">
          <input type="hidden" name="id" value={u.id} />
          <button className="rounded-[var(--radius-control)] bg-danger px-4 py-2 text-sm font-bold text-white hover:brightness-95">Oui, supprimer {u.name}</button>
        </form>
      </details>
    </>
  );
}

async function Roles({ msg }: { msg?: string }) {
  const [members, owner] = await Promise.all([adminMembers(), isOwner()]);
  return (
    <>
      <Flash msg={msg} />
      <p className="mb-4 max-w-2xl text-sm text-ink-soft">
        Les comptes listés ici ont accès à tout l&apos;admin : virements, dossiers, produits, utilisateurs et réglages. Ils se connectent avec leur propre e-mail et mot de passe.
      </p>
      <section className={`${card} p-4`}>
        <h2 className="mb-2 font-semibold">Accès à l&apos;admin</h2>
        <ul className="divide-y divide-line text-sm">
          {OWNER_EMAILS.map((e) => (
            <li key={e} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span className="font-medium">{e}</span>
              <span className="rounded-full bg-ink px-2.5 py-0.5 text-xs font-semibold text-canvas">Propriétaire</span>
            </li>
          ))}
          {members.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <Link href={`/fr/admin?onglet=utilisateurs&id=${m.id}`} className="hover:text-brand"><span className="font-medium">{m.name}</span> <span className="text-muted">· {m.email}</span></Link>
              <span className="flex items-center gap-2">
                <span className="rounded-full bg-sand px-2.5 py-0.5 text-xs font-semibold text-ink-soft">Admin</span>
                {owner && (
                  <form action={revokeAdminAction}><input type="hidden" name="id" value={m.id} /><button className={iconBtn}>Retirer</button></form>
                )}
              </span>
            </li>
          ))}
        </ul>
      </section>
      {owner ? (
        <form action={grantAdminAction} className={`${card} mt-4 p-4`}>
          <label htmlFor="grant-email" className="text-sm font-semibold">Donner l&apos;accès à un compte</label>
          {/* Champ et bouton sur la même ligne, à la même hauteur ; l'aide passe dessous. */}
          <div className="mt-1.5 flex flex-wrap gap-3">
            <input id="grant-email" name="email" type="email" required placeholder="E-mail du compte Mamanona" className={`${input} h-11 min-w-64 flex-1 !text-base`} />
            <button className={`${btn} h-11 !px-5`}>Donner l&apos;accès</button>
          </div>
          <p className="mt-1.5 text-xs text-muted">La personne doit déjà avoir un compte avec mot de passe.</p>
        </form>
      ) : <p className="mt-4 text-sm text-muted">Seul le propriétaire peut donner ou retirer l&apos;accès.</p>}
    </>
  );
}

/** Si la base ne répond pas, l'admin affiche la raison au lieu d'une page d'erreur. */
async function safe(tab: string, days: number, sp: UsersParams) {
  try {
    if (tab === "tableau") return await Dashboard({ days });
    if (tab === "roles") return await Roles({ msg: sp.msg });
    if (tab === "utilisateurs") return sp.id ? await UserDetail({ id: sp.id, msg: sp.msg }) : await Users(sp);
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
