import type { Metadata } from "next";
import Link from "next/link";
import {
  confirmClaimAction,
  dossierStatusAction,
  loginAction,
  logoutAction,
  productAction,
  rejectClaimAction,
  releaseClaimAction,
  settingsAction,
} from "@/app/admin-actions";
import { AdminPhoto } from "@/components/AdminPhoto";
import { CATEGORIES } from "@/lib/catalog";
import { roleLabel } from "@/lib/dossier";
import { formatMad } from "@/lib/i18n/locales";
import { adminClaims, adminDossiers, adminStats, getSettings, listProducts } from "@/lib/server/dossiers";
import { adminConfigured, isAdmin } from "@/lib/server/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

const TABS = [
  { id: "virements", label: "Virements" },
  { id: "dossiers", label: "Dossiers et livraison" },
  { id: "produits", label: "Produits et stock" },
  { id: "reglages", label: "Réglages" },
] as const;

const input = "rounded-[var(--radius-small)] border border-line-strong bg-surface px-2.5 py-1.5 text-sm";
const btn = "rounded-[var(--radius-control)] bg-pistache px-4 py-1.5 text-sm font-bold text-on-pistache hover:brightness-95";
const btnGhost = "rounded-[var(--radius-control)] border border-line-strong px-4 py-1.5 text-sm font-semibold";
const when = (d: string | null) => (d ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" }).format(new Date(d)) : "—");

const CLAIM_LABEL = { reserved: "🟡 Réservé, sans reçu", review: "🔵 Reçu à vérifier", paid: "🟢 Payé" } as const;
const DOSSIER_LABEL = { open: "Ouvert", preparing: "En préparation", shipped: "Envoyé", delivered: "Livré" } as const;

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ onglet?: string; erreur?: string }> }) {
  const { onglet, erreur } = await searchParams;

  if (!adminConfigured()) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <h1 className="display text-3xl">Admin Mamanona</h1>
        <p className="mt-4 text-ink-soft">
          Pour activer l&apos;admin, ajoute la variable <code className="rounded bg-sand px-1">ADMIN_PASSWORD</code> dans Vercel → Settings → Environment Variables, puis fais un Redeploy.
        </p>
      </div>
    );
  }

  if (!(await isAdmin())) {
    return (
      <div className="mx-auto max-w-sm px-4 py-16">
        <h1 className="display text-3xl">Admin Mamanona</h1>
        <form action={loginAction} className="mt-6 grid gap-3">
          <label className="text-sm font-semibold">
            Mot de passe
            <input name="password" type="password" required autoFocus className={`${input} mt-1 block w-full !py-2.5 !text-base`} />
          </label>
          {erreur && <p role="alert" className="text-sm font-semibold text-danger">Mot de passe incorrect.</p>}
          <button type="submit" className={`${btn} !py-2.5`}>Entrer</button>
        </form>
      </div>
    );
  }

  const tab = TABS.find((t) => t.id === onglet)?.id ?? "virements";
  const stats = await adminStats().catch(() => null);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="display text-3xl">Admin</h1>
        <form action={logoutAction}><button className={btnGhost}>Se déconnecter</button></form>
      </div>
      {stats && (
        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Reçus à vérifier", String(stats.review)],
            ["Encaissé ce mois", formatMad(stats.paidMonth, "fr")],
            ["Dossiers", String(stats.dossiers)],
            ["Comptes", String(stats.users)],
          ].map(([k, v]) => (
            <div key={k} className="rounded-[var(--radius-card)] bg-surface p-4">
              <dt className="text-sm text-muted">{k}</dt>
              <dd className="mt-1 text-2xl font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      <nav className="mt-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link key={t.id} href={`/fr/admin?onglet=${t.id}`} className={`rounded-[var(--radius-control)] px-4 py-2 text-sm font-semibold ${tab === t.id ? "bg-ink text-canvas" : "bg-sand"}`}>
            {t.label}
          </Link>
        ))}
      </nav>
      <div className="mt-6">{await safe(tab)}</div>
    </div>
  );
}

/** Si la base ne répond pas, l'admin affiche la raison au lieu d'une page d'erreur. */
async function safe(tab: string) {
  try {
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
