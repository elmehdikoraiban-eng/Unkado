import { BRAND, cityKey, FREE_SHIPPING, OCCASIONS, occasionOf, sourceLabel, type ShippingRate, type TrackEvent, type TrackSource } from "@mamanona/shared";
import { adminMatch } from "@/lib/searchText";
import Link from "@/components/Link";
import { PERIODE_CHOIX, periodeDates, type Periode } from "@/lib/periode";
import { Bars, TimeChart } from "@/components/admin/AdminCharts";
import {
  CATEGORIES,
  formatMad,
  QUESTIONS,
  roleLabel,
  type AdminClaim,
  type AdminDashboard,
  type AdminDossier,
  type AdminMember,
  type AdminMessage,
  type AdminUser,
  type AdminUserDetail,
  type AdminLead,
  type AdminMail,
  type AdminLeadDetail,
  type Settings,
  type SettingKey,
} from "@mamanona/shared";

/**
 * Rubriques de l'admin, rendues côté serveur (aucun JavaScript envoyé).
 * Les formulaires sont envoyés à la page admin elle-même (champ « _action »), qui appelle l'API.
 */

export const OWNER_EMAILS = ["elmehdikoraiban@gmail.com"];

export const input = "rounded-[var(--radius-small)] border border-line-strong bg-surface px-2.5 py-1.5 text-sm";
export const btn = "rounded-[var(--radius-control)] bg-pistache px-4 py-1.5 text-sm font-bold text-on-pistache hover:brightness-95";
const btnGhost = "rounded-[var(--radius-control)] border border-line-strong px-4 py-1.5 text-sm font-semibold";
const when = (d: string | null) => (d ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short", timeZone: "Africa/Casablanca" }).format(new Date(d)) : "—");

const CLAIM_LABEL = { reserved: "🟡 Réservé, sans reçu", review: "🔵 Reçu à vérifier", paid: "🟢 Payé", offered: "🎁 « Je l’offre »" } as const;
const DOSSIER_LABEL = { open: "Ouvert", preparing: "En préparation", shipped: "Envoyé", delivered: "Livré" } as const;

/**
 * Choix de la période, comme dans le gestionnaire de pubs Meta : un bouton avec les dates,
 * qui ouvre les choix rapides (un clic suffit) et deux dates au choix. Sans JavaScript (details + liens + formulaire).
 */
function PeriodPicker({ periode }: { periode: Periode }) {
  const href = (id: string) => `/fr/admin?onglet=tableau&periode=${id}`;
  return (
    <details className="group relative mb-6 w-fit">
      <summary className={`${card} flex cursor-pointer list-none items-center gap-3 px-4 py-2.5 text-sm hover:border-line-strong [&::-webkit-details-marker]:hidden`}>
        <span aria-hidden="true">📅</span>
        <span className="font-semibold">{periode.label}</span>
        <span className="text-ink-soft">{periodeDates(periode)}</span>
        <span aria-hidden="true" className="text-muted transition group-open:rotate-180">▾</span>
      </summary>
      <div className={`${card} absolute start-0 z-20 mt-2 flex w-[min(92vw,34rem)] flex-col gap-4 p-3 shadow-lg sm:flex-row`}>
        <ul className="grid grid-cols-2 gap-1 sm:flex sm:w-48 sm:shrink-0 sm:flex-col">
          {PERIODE_CHOIX.map((p) => (
            <li key={p.id}>
              <a href={href(p.id)} aria-current={p.id === periode.id ? "true" : undefined}
                className="block rounded-[var(--radius-small)] px-3 py-1.5 text-sm hover:bg-canvas aria-[current]:bg-pistache aria-[current]:font-semibold aria-[current]:text-on-pistache">
                {p.label}
              </a>
            </li>
          ))}
        </ul>
        <form method="get" className="flex flex-1 flex-col gap-3 border-line sm:border-s sm:ps-4">
          <input type="hidden" name="onglet" value="tableau" />
          <input type="hidden" name="periode" value="perso" />
          <p className="text-sm font-semibold">Dates au choix</p>
          <label className="flex flex-col gap-1 text-xs font-medium text-muted">
            Du
            <input type="date" name="du" required defaultValue={periode.du || undefined} max={periode.au} className={`${input} h-10`} />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-muted">
            Au
            <input type="date" name="au" required defaultValue={periode.au} className={`${input} h-10`} />
          </label>
          <button className={`${btn} mt-auto h-10`}>Appliquer</button>
        </form>
      </div>
    </details>
  );
}

export const card = "rounded-[var(--radius-card)] border border-line bg-surface";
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

/**
 * Étapes de la démarche, de la visite au cadeau payé : chaque étape avec son nombre et la part de l'étape d'avant.
 * Les étapes marquées « suivi » ne comptent que depuis la mise en route du suivi des visites.
 */
function Funnel({ f }: { f: AdminDashboard["funnel"] }) {
  const steps: { label: string; value: number; of?: number; rate?: string; ofLabel?: string; hint?: string; tracked?: boolean }[] = [
    { label: "Visiteurs", value: f.visitors, hint: "navigateurs différents", tracked: true },
    // Le % ne compare que ce qui est comparable : comptes créés depuis la mise en route du suivi / nouveaux visiteurs (sans les proches).
    { label: "Comptes créés", value: f.signups, rate: `${pct(f.signupsTracked, f.dropoff.visitors)}`, ofLabel: `des nouveaux visiteurs (${f.signupsTracked} compte${f.signupsTracked > 1 ? "s" : ""} depuis le suivi)` },
    { label: "Ont créé une liste", value: f.listCreators, of: f.signups, ofLabel: "des comptes", hint: `${f.lists} liste${f.lists > 1 ? "s" : ""} au total` },
    { label: "Listes partagées", value: f.sharedLists, of: f.lists, ofLabel: "des listes", hint: "WhatsApp, lien copié… ou visible en famille", tracked: true },
    { label: "Listes ouvertes par des proches", value: f.visitedLists, of: f.sharedLists, ofLabel: "des listes partagées", hint: `${f.guests} proche${f.guests > 1 ? "s" : ""} venu${f.guests > 1 ? "s" : ""} voir`, tracked: true },
    { label: "Listes avec une réservation", value: f.reservedLists, of: f.visitedLists || f.sharedLists, ofLabel: f.visitedLists ? "des listes ouvertes" : "des listes partagées", hint: `${f.reservations} cadeau${f.reservations > 1 ? "x" : ""} réservé${f.reservations > 1 ? "s" : ""}` },
    { label: "Listes avec un cadeau payé", value: f.paidLists, of: f.reservedLists, ofLabel: "des listes réservées", hint: `${f.paid} cadeau${f.paid > 1 ? "x" : ""} payé${f.paid > 1 ? "s" : ""}` },
  ];
  const max = Math.max(1, ...steps.map((s) => s.value));
  return (
    <section className={`${card} mb-6 p-4`}>
      <h2 className="font-semibold">Les étapes, de la visite au cadeau</h2>
      <p className="mt-1 text-xs text-muted">
        Sur la période, pour les comptes et les listes créés pendant la période. Le pourcentage compare chaque étape à celle d&apos;avant (caché tant que le suivi est trop récent pour comparer).
        {f.trackingSince ? ` Étapes « suivi » : comptées depuis le ${new Date(f.trackingSince).toLocaleDateString("fr-FR")}.` : " Étapes « suivi » : pas encore de données."}
      </p>
      <ol className="mt-4 space-y-2">
        {steps.map((s, i) => (
          <li key={s.label} className="grid grid-cols-[1.5rem_1fr] items-center gap-x-3 gap-y-1 sm:grid-cols-[1.5rem_14rem_1fr_13rem]">
            <span className="grid size-6 place-items-center rounded-full bg-pistache/10 text-xs font-bold text-pistache-strong">{i + 1}</span>
            <span className="text-sm font-medium">{s.label}{s.tracked && <span className="ms-1.5 rounded bg-sand px-1 text-[10px] font-semibold uppercase text-muted">suivi</span>}</span>
            <span className="col-start-2 flex items-center gap-2 sm:col-start-auto">
              <span className="h-6 rounded-md bg-pistache" style={{ width: `${Math.max(2, (s.value / max) * 100)}%` }} />
              <span className="text-sm font-bold tabular-nums">{s.value}</span>
            </span>
            <span className="col-start-2 text-xs text-muted sm:col-start-auto sm:text-end">
              {s.rate !== undefined && <><span className="font-semibold text-pistache-strong">{s.rate}</span> {s.ofLabel}</>}
              {s.of !== undefined && s.value <= s.of && <><span className="font-semibold text-pistache-strong">{pct(s.value, s.of)}</span> {s.ofLabel}</>}
              {s.hint && <span className="block">{s.hint}</span>}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Écrans du questionnaire, dans l'ordre (étiquettes envoyées par NewDossier). */
const QUIZ_STEPS: [string, string][] = [
  ["occasion", "Choix de l'occasion"], ["for", "Pour qui"], ["role", "Rôle (maman, tante…)"], ["mode", "Un cadeau chacun ou cagnotte"], ["baby", "Prénom / nom de la liste"],
  ["question-1", "Question 1"], ["question-2", "Question 2"], ["question-3", "Question 3"], ["question-4", "Question 4"],
  ["topics", "Choix des thèmes"], ["products", "Choix des cadeaux"], ["me", "Écran « ton compte »"],
];

/**
 * Où les nouveaux visiteurs s'arrêtent (demande d'El Mehdi, 2026-11-22 : « pourquoi ils ne continuent pas ? »).
 * Chaque ligne : combien sont arrivés jusque-là, et combien s'arrêtent là (n'atteignent pas la ligne suivante).
 */
function Dropoff({ d }: { d: AdminDashboard["funnel"]["dropoff"] }) {
  const got = new Map(d.steps.map((x) => [x.label, x.count]));
  const rows: { label: string; value: number; quiz?: boolean }[] = [
    { label: "Nouveaux visiteurs", value: d.visitors },
    { label: "Ont cliqué au moins une fois", value: d.clicked },
    { label: "Ont ouvert le questionnaire", value: d.quiz },
    // « Pour qui » et « Rôle » : l'un ou l'autre selon l'occasion ; on ne montre que les écrans vus par quelqu'un.
    ...QUIZ_STEPS.filter(([k]) => (got.get(k) ?? 0) > 0).map(([k, label]) => ({ label, value: got.get(k) ?? 0, quiz: true })),
    { label: "Compte créé", value: d.signups },
  ];
  const max = Math.max(1, d.visitors);
  const sources = new Map<string, { visitors: number; clicked: number; quiz: number; signups: number }>();
  for (const s of d.sources) {
    const k = sourceLabel(s.source);
    const o = sources.get(k) ?? { visitors: 0, clicked: 0, quiz: 0, signups: 0 };
    o.visitors += s.visitors; o.clicked += s.clicked; o.quiz += s.quiz; o.signups += s.signups;
    sources.set(k, o);
  }
  const th = "px-2 py-1.5 text-start text-xs font-medium text-muted";
  const td = "px-2 py-1.5 whitespace-nowrap tabular-nums";
  return (
    <section className={`${card} mb-6 p-4`}>
      <h2 className="font-semibold">Où les visiteurs s&apos;arrêtent</h2>
      <p className="mt-1 text-xs text-muted">
        « Sans clic » : partis sans rien toucher. Nouveaux visiteurs de la période, sans l&apos;équipe et sans les {d.guestsOnly} proche{d.guestsOnly > 1 ? "s" : ""} arrivé{d.guestsOnly > 1 ? "s" : ""} directement sur une liste (on ne leur demande pas de compte).
        Les écrans du questionnaire sont comptés depuis la mise en ligne de ce bloc.
      </p>
      {d.visitors === 0 ? (
        <p className="mt-4 text-sm text-muted">Pas encore de visiteurs sur la période.</p>
      ) : (
        <ol className="mt-4 space-y-2">
          {rows.map((r, i) => {
            const next = rows[i + 1];
            const stop = next ? Math.max(0, r.value - next.value) : 0;
            return (
              <li key={r.label} className="grid grid-cols-[1fr] items-center gap-x-3 gap-y-1 sm:grid-cols-[14rem_1fr_13rem]">
                <span className={`text-sm ${r.quiz ? "ps-3 text-ink-soft" : "font-medium"}`}>{r.label}</span>
                <span className="flex items-center gap-2">
                  <span className="h-5 rounded-md bg-pistache" style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} />
                  <span className="text-sm font-bold tabular-nums">{r.value}</span>
                </span>
                <span className="text-xs text-muted sm:text-end">
                  {next && stop > 0 && <><span className="font-semibold text-danger">{stop} s&apos;arrêtent ici</span> ({pct(stop, r.value)})</>}
                </span>
              </li>
            );
          })}
        </ol>
      )}
      {d.visitors > 0 && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="overflow-x-auto">
            <h3 className="text-sm font-semibold">D&apos;où ils viennent</h3>
            <table className="mt-2 w-full text-sm">
              <thead><tr><th className={th}>Venu par</th><th className={th}>Visiteurs</th><th className={th}>Sans clic</th><th className={th}>Quiz</th><th className={th}>Comptes</th></tr></thead>
              <tbody>
                {[...sources.entries()].sort((a, b) => b[1].visitors - a[1].visitors).map(([k, o]) => (
                  <tr key={k} className="border-t border-line">
                    <td className="px-2 py-1.5">{k}</td><td className={td}>{o.visitors}</td><td className={td}>{pct(o.visitors - o.clicked, o.visitors)}</td><td className={td}>{o.quiz}</td><td className={td}>{o.signups}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="overflow-x-auto">
            <h3 className="text-sm font-semibold">Pages d&apos;arrivée</h3>
            <table className="mt-2 w-full text-sm">
              <thead><tr><th className={th}>Page</th><th className={th}>Visiteurs</th><th className={th}>Sans clic</th></tr></thead>
              <tbody>
                {d.landings.map((l) => (
                  <tr key={l.path} className="border-t border-line">
                    <td className="px-2 py-1.5 break-all">{l.path}</td><td className={td}>{l.visitors}</td><td className={td}>{pct(l.visitors - l.clicked, l.visitors)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

export function Dashboard({ periode, d }: { periode: Periode; d: AdminDashboard }) {
  const named = (rows: { key: string; count: number }[], name: (k: string) => string) => rows.map((r) => ({ name: name(r.key), count: r.count }));
  return (
    <>
      <p className="mb-4 text-sm text-ink-soft">Chiffres calculés en temps réel depuis la base de données, sans les comptes de l’équipe (toi et les admins) : leurs listes, réservations et visites ne comptent pas.</p>
      <PeriodPicker periode={periode} />

      <Funnel f={d.funnel} />
      <Dropoff d={d.funnel.dropoff} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Comptes (total)" value={d.users} />
        <Kpi label="Listes (total)" value={d.dossiers} />
        <Kpi label="Listes partagées en famille" value={pct(d.sharedDossiers, d.newDossiers)} hint="Sur les listes de la période" />
        <Kpi label="Produits par liste" value={d.newDossiers ? (d.items / d.newDossiers).toLocaleString("fr-FR", { maximumFractionDigits: 1 }) : "—"} hint={`${d.items} produits ajoutés`} />
        <Kpi label="Réservés, sans reçu" value={d.reserved} hint="En attente du paiement" />
        <Kpi label="Reçus à vérifier" value={d.review} hint="À confirmer dans Paiements" />
        <Kpi label="Encaissé sur la période" value={formatMad(d.paidAmount, "fr")} />
        <Kpi label="Encaissé (total)" value={formatMad(d.paidAmountAll, "fr")} />
      </div>

      <section className={`${card} mt-6 p-4`}>
        <h2 className="mb-3 font-semibold">Évolution dans le temps</h2>
        <TimeChart data={d.series} />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className={`${card} p-4`}><h2 className="mb-3 font-semibold">Occasions</h2><Bars data={named(d.occasions, (k) => occasionOf(k).name.fr)} color="#f2477e" /></section>
        <section className={`${card} p-4`}><h2 className="mb-3 font-semibold">Qui crée les listes</h2><Bars data={named(d.roles, (k) => roleLabel(k)?.fr ?? k)} /></section>
        <section className={`${card} p-4`}><h2 className="mb-3 font-semibold">Sujets choisis</h2><Bars data={named(d.topics, (k) => CATEGORIES.find((c) => c.id === k)?.name.fr ?? k)} color="#22b573" /></section>
        <section className={`${card} p-4`}><h2 className="mb-3 font-semibold">Naissance : fille ou garçon</h2><Bars data={named(d.sex, (k) => optionLabel("sex", k))} color="#f2477e" /></section>
        <section className={`${card} p-4`}><h2 className="mb-3 font-semibold">Naissance : où en est la grossesse</h2><Bars data={named(d.stage, (k) => optionLabel("stage", k))} color="#ffc21a" /></section>
        <section className={`${card} p-4`}><h2 className="mb-3 font-semibold">Cadeaux les plus réservés</h2><Bars data={d.topProducts.map((p) => ({ name: p.name.fr, count: p.count }))} /></section>
        <section className={`${card} p-4`}>
          <h2 className="mb-3 font-semibold">Langue des listes, et jumeaux</h2>
          <Bars data={[...named(d.langs, (k) => ({ fr: "Français", ar: "Arabe", en: "Anglais" })[k] ?? k), ...named(d.babies, (k) => optionLabel("babies", k))]} color="#22b573" />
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
const iconBtn = "inline-flex h-8 whitespace-nowrap items-center gap-1.5 rounded-lg border border-line px-2.5 text-xs font-semibold text-ink-soft hover:bg-sand hover:text-ink";
const MSG: Record<string, [string, string]> = {
  deleted: ["Compte supprimé, avec ses listes et ses réservations.", "bg-brand-soft"],
  listsDeleted: ["Compte remis à zéro : plus de listes, de réservations, de paiements ni d’historique.", "bg-brand-soft"],
  money: ["Suppression refusée : ce compte a des cadeaux payés ou des reçus à vérifier (par lui ou sur ses listes).", "bg-sun-soft"],
  self: ["Le compte du propriétaire ne peut pas être supprimé.", "bg-sun-soft"],
  missing: ["Ce compte n'existe plus.", "bg-sun-soft"],
  blocked: ["Compte bloqué : il est déconnecté et ne peut plus se connecter.", "bg-brand-soft"],
  unblocked: ["Compte débloqué : il peut se connecter de nouveau.", "bg-brand-soft"],
  pwChanged: ["Nouveau mot de passe enregistré. Ses anciennes connexions sont fermées : donne-lui le nouveau mot de passe.", "bg-brand-soft"],
  pwShort: ["Le mot de passe doit faire au moins 8 caractères.", "bg-sun-soft"],
  ok: ["Accès à l'admin donné. La personne voit « Admin » dans son menu de compte.", "bg-brand-soft"],
  revoked: ["Accès à l'admin retiré.", "bg-brand-soft"],
  already: ["Ce compte a déjà accès à l'admin.", "bg-sun-soft"],
  unknown: [`Aucun compte avec cet e-mail. La personne doit d'abord créer son compte sur ${BRAND}.`, "bg-sun-soft"],
  email: ["Cet e-mail n'est pas valide.", "bg-sun-soft"],
  owner: ["Seul le propriétaire peut donner ou retirer l'accès.", "bg-sun-soft"],
  saved: ["Enregistré.", "bg-brand-soft"],
  shipping: ["Prix de livraison enregistrés.", "bg-brand-soft"],
  occasions: ["Occasions enregistrées. Le site les montre tout de suite.", "bg-brand-soft"],
  occasionsNone: ["Garde au moins une occasion visible.", "bg-sun-soft"],
  stocks: ["Stocks enregistrés.", "bg-brand-soft"],
  payout: ["Versement noté.", "bg-brand-soft"],
  payoutRemoved: ["Versement annulé.", "bg-brand-soft"],
  requestAccepted: ["Produit validé : il est dans le catalogue, et le vendeur est prévenu par e-mail.", "bg-brand-soft"],
  requestRefused: ["Demande refusée. Le vendeur voit la raison dans son espace.", "bg-brand-soft"],
  merged: ["Fiches fusionnées : les autres sont cachées, et les listes et les vendeurs suivent la fiche gardée.", "bg-brand-soft"],
  mergeError: ["Fusion impossible : coche au moins deux fiches et choisis celle à garder parmi elles.", "bg-blush-soft"],
  dupIgnored: ["Noté : ce groupe ne reviendra plus.", "bg-brand-soft"],
  nostock: ["Aucun stock modifié.", "bg-sun-soft"],
  removed: ["Message supprimé.", "bg-brand-soft"],
  error: ["L'action n'a pas abouti. Vérifie les champs puis réessaie.", "bg-sun-soft"],
};
export const Flash = ({ msg }: { msg?: string }) => (msg && MSG[msg] ? <p role="status" className={`mb-4 rounded-[var(--radius-card)] px-4 py-3 text-sm font-medium ${MSG[msg][1]}`}>{MSG[msg][0]}</p> : null);

export function Users({ q = "", role = "", msg, all, leads = [] }: UsersParams & { all: AdminUser[]; leads?: AdminLead[] }) {
  const needle = q.trim().toLowerCase();
  const users = all.filter((u) =>
    (!role || (role === "listes" ? u.dossiers > 0 : role === "payeurs" ? u.paid_amount > 0 : u.role === role)) &&
    (!needle || adminMatch(needle, u.name, u.email, u.phone)));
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
      {leads.length > 0 && !q && !role && <Leads leads={leads} />}
      <p className="mb-2 text-sm text-muted">{users.length} compte{users.length > 1 ? "s" : ""}{users.length !== all.length ? ` sur ${all.length}` : ""}</p>
      {users.length === 0 ? <p className="text-ink-soft">Aucun compte ne correspond.</p> : (
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full text-sm">
            <thead className="text-xs text-muted">
              <tr>{["Compte", "Rôle", "Venu par", "Listes", "Cadeaux", "Payé", "Inscrit le", ""].map((h, i) => <th key={i} className={`px-3 py-2.5 font-medium ${i >= 3 && i <= 5 ? "text-end" : "text-start"}`}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-line hover:bg-canvas/60">
                  <td className="px-3 py-2">
                    <Link href={`/fr/admin?onglet=utilisateurs&id=${u.id}`} className="font-semibold hover:text-brand">{u.name}</Link>
                    {u.blocked && <span className="ms-1.5 rounded-full bg-danger-soft px-2 py-0.5 text-xs font-semibold text-danger">Bloqué</span>}
                    <span className="block text-xs text-muted">{[u.email, u.phone].filter(Boolean).join(" · ") || "Sans contact"}</span>
                  </td>
                  <td className="px-3 py-2 text-ink-soft">{roleName(u.role)}</td>
                  <td className="px-3 py-2">{u.viaOwner ? <ViaTag via={{ code: "", list: "", owner: u.viaOwner }} src={u.source} /> : <SourceTag src={u.source} />}</td>
                  <td className="px-3 py-2 text-end tabular-nums">{u.dossiers}</td>
                  <td className="px-3 py-2 text-end tabular-nums">{u.claims}</td>
                  <td className="px-3 py-2 text-end tabular-nums">{u.paid_amount ? formatMad(u.paid_amount, "fr") : "—"}</td>
                  <td className="px-3 py-2 text-muted">{new Date(u.created_at).toLocaleDateString("fr-FR")}</td>
                  <td className="px-3 py-2">
                    <div className="ms-auto flex max-w-[17rem] flex-wrap justify-end gap-1.5">
                      {u.phone && <a href={waLink(u.phone)} target="_blank" rel="noopener noreferrer" className={iconBtn}>WhatsApp</a>}
                      {u.email && <a href={`mailto:${u.email}`} className={iconBtn}>E-mail</a>}
                      <Link href={`/fr/admin?onglet=utilisateurs&id=${u.id}`} className={iconBtn}>Voir</Link>
                      <BlockUser id={u.id} blocked={u.blocked} />
                      <DeleteUser id={u.id} name={u.name} />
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

/** « Venu par » : pub Meta, Instagram, WhatsApp, Google, Direct… (comptes créés avant le suivi : « Inconnu »). */
function SourceTag({ src }: { src: TrackSource | null }) {
  const label = sourceLabel(src);
  const paid = /^Pub /.test(label);
  return <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${src ? (paid ? "bg-pistache text-on-pistache" : "bg-pistache/10 text-pistache-strong") : "text-muted"}`}>{label}</span>;
}

/** E-mails donnés à la 1re étape de la création de compte, sans compte ensuite : à relancer. */
function Leads({ leads }: { leads: AdminLead[] }) {
  return (
    <details open className={`${card} mb-4 p-4`}>
      <summary className="cursor-pointer font-semibold">Inscriptions commencées <span className="font-normal text-muted">· {leads.length} e-mail{leads.length > 1 ? "s" : ""} sans compte</span></summary>
      <p className="mt-1 text-sm text-muted">La personne a tapé son e-mail puis n&apos;a pas fini son compte.</p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-start text-xs text-muted"><th className="py-1.5 pe-3 text-start font-medium">E-mail</th><th className="py-1.5 pe-3 text-start font-medium">Quand</th><th className="py-1.5 pe-3 text-start font-medium">Venu par</th><th className="py-1.5 text-start font-medium">Arrivé sur</th></tr></thead>
          <tbody>
            {leads.map((l) => (
              <tr key={l.email + l.at} className="border-t border-line">
                <td className="py-2 pe-3"><Link href={`/fr/admin?onglet=utilisateurs&inscription=${l.id}`} dir="ltr" className="font-semibold underline underline-offset-4">{l.email}</Link></td>
                <td className="whitespace-nowrap py-2 pe-3 text-ink-soft">{when(l.at)}</td>
                <td className="py-2 pe-3">{l.viaOwner ? <ViaTag via={{ code: "", list: "", owner: l.viaOwner }} src={l.source} /> : <SourceTag src={l.source} />}</td>
                <td dir="ltr" className="py-2 text-start text-ink-soft">{l.firstPath ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** « Liste de X » quand la personne est arrivée par la liste partagée de quelqu'un (et l'appli, si elle est connue). */
function ViaTag({ via, src }: { via: NonNullable<AdminUserDetail["via"]>; src: TrackSource | null }) {
  const app = sourceLabel(src);
  return <span className="inline-block whitespace-nowrap rounded-full bg-pistache/10 px-2 py-0.5 text-xs font-semibold text-pistache-strong">Liste de {via.owner}{src && app !== "Direct" ? ` · ${app}` : ""}</span>;
}

/** Bloquer / débloquer en un clic (réversible) : un compte bloqué est déconnecté et ne peut plus se connecter. */
function BlockUser({ id, blocked }: { id: string; blocked: boolean }) {
  return (
    <form method="post">
      <input type="hidden" name="_action" value="blockUser" />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="blocked" value={blocked ? "0" : "1"} />
      <button className={iconBtn}>{blocked ? "Débloquer" : "Bloquer"}</button>
    </form>
  );
}

/** Supprimer depuis la liste : un premier clic ouvre la confirmation, rien n'est effacé sans « Oui, supprimer ». */
function DeleteUser({ id, name }: { id: string; name: string }) {
  return (
    <details className="group">
      <summary className={`${iconBtn} cursor-pointer list-none !text-danger [&::-webkit-details-marker]:hidden`}>Supprimer</summary>
      <form method="post" className="mt-1.5 flex flex-col items-end gap-1.5 text-end">
        <input type="hidden" name="_action" value="deleteUser" />
        <input type="hidden" name="id" value={id} />
        <span className="w-44 text-xs text-ink-soft">Effacer {name} avec ses listes, réservations et paiements ?</span>
        <button className="whitespace-nowrap rounded-lg bg-danger px-2.5 py-1 text-xs font-bold text-white hover:brightness-95">Oui, supprimer</button>
      </form>
    </details>
  );
}

const SOURCE_FIELDS: [keyof TrackSource, string][] = [["c", "Campagne"], ["ct", "Pub / contenu"], ["s", "utm_source"], ["m", "utm_medium"], ["r", "Site précédent"], ["ref", "Code affilié"], ["l", "Page d'arrivée"]];
const timeOnly = (d: string) => new Intl.DateTimeFormat("fr-FR", { timeStyle: "short", timeZone: "Africa/Casablanca" }).format(new Date(d));
const dayOnly = (d: string) => new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Casablanca" }).format(new Date(d));

/** Une ligne de l'historique, en mots simples. */
function eventText(e: TrackEvent) {
  if (e.kind === "share") return <>A partagé sa liste via <b>{e.label ?? "?"}</b></>;
  if (e.kind === "click") return <>Clic sur « <b>{e.label ?? "?"}</b> »{e.href && <span className="text-muted"> → <span dir="ltr">{e.href}</span></span>}</>;
  return <>Page <span dir="ltr" className="font-medium">{e.path}</span>{e.source && <span className="ms-1 inline-block"><SourceTag src={e.source} /></span>}</>;
}

function History({ events }: { events: TrackEvent[] }) {
  const days: { day: string; items: TrackEvent[] }[] = [];
  for (const e of events) {
    const day = dayOnly(e.created_at);
    if (days.at(-1)?.day !== day) days.push({ day, items: [] });
    days.at(-1)!.items.push(e);
  }
  return (
    <div className="max-h-[32rem] overflow-y-auto">
      {days.map((d) => (
        <div key={d.day} className="mb-3">
          <p className="sticky top-0 bg-surface py-1 text-xs font-semibold capitalize text-muted">{d.day}</p>
          <ul className="border-s border-line ps-3 text-sm">
            {d.items.map((e, i) => (
              <li key={i} className="flex gap-2 py-1">
                <span className="w-11 shrink-0 tabular-nums text-muted">{timeOnly(e.created_at)}</span>
                <span aria-hidden="true">{e.kind === "view" ? "👁" : e.kind === "share" ? "📤" : "👆"}</span>
                <span className="min-w-0 break-words">{eventText(e)}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** Fiche d'une inscription commencée : comme un compte, sans les listes ni les paiements. */
export function LeadDetail({ l }: { l: AdminLeadDetail | null }) {
  const back = <Link href="/fr/admin?onglet=utilisateurs" className="text-sm font-semibold text-ink-soft hover:text-ink">← Tous les comptes</Link>;
  if (!l) return <><Flash msg="missing" />{back}</>;
  const lastStep = l.events.find((e) => e.kind === "step");
  return (
    <>
      {back}
      <section className={`${card} mt-3 p-4`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 dir="ltr" className="text-xl font-bold">{l.email}</h1>
            <p className="mt-1 text-sm text-ink-soft">Inscription commencée le {when(l.at)} · compte pas encore créé</p>
          </div>
          <a href={`mailto:${l.email}`} className={iconBtn}>E-mail</a>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3">
          {[["Mouvements", String(l.events.length)], ["Écran le plus loin", lastStep?.label ?? "—"]].map(([k, v]) => (
            <div key={k} className="rounded-[var(--radius-control)] border border-line p-3"><dt className="text-xs text-muted">{k}</dt><dd className="mt-0.5 text-lg font-bold">{v}</dd></div>
          ))}
        </dl>
      </section>

      <section className={`${card} mt-4 p-4`}>
        <h2 className="mb-2 font-semibold">D&apos;où il vient</h2>
        <p className="flex flex-wrap items-center gap-2 text-sm">{l.via ? <ViaTag via={l.via} src={l.source} /> : <SourceTag src={l.source} />}<span className="text-muted">première visite le {when(l.firstSeen)}</span></p>
        {l.via && <p className="mt-2 text-sm text-ink-soft">Arrivé par la liste « {l.via.list} » partagée par {l.via.owner} (<a href={`/fr/d/${l.via.code}`} target="_blank" rel="noopener" className="underline">voir la liste</a>).</p>}
        {!l.via && sourceLabel(l.source) === "Direct" && <p className="mt-2 text-sm text-ink-soft">Aucun site ni pub avant : lien tapé, copié, ou ouvert depuis une appli qui ne le dit pas (souvent WhatsApp).</p>}
        <dl className="mt-3 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
          {SOURCE_FIELDS.filter(([k]) => l.source?.[k]).map(([k, label]) => (
            <div key={k} className="contents"><dt className="text-muted">{label}</dt><dd dir="ltr" className="break-all text-start">{String(l.source?.[k])}</dd></div>
          ))}
          {l.source?.fb && <div className="contents"><dt className="text-muted">Clic Meta</dt><dd>Oui (lien venu de Facebook ou Instagram)</dd></div>}
        </dl>
      </section>

      <section className={`${card} mt-4 p-4`}>
        <h2 className="mb-2 font-semibold">Historique <span className="font-normal text-muted">· {l.events.length} mouvement{l.events.length > 1 ? "s" : ""}</span></h2>
        {l.events.length ? <History events={l.events} /> : <p className="text-sm text-muted">Rien de noté pour ce navigateur.</p>}
      </section>
    </>
  );
}

export function UserDetail({ u, msg }: { u: AdminUserDetail | null; msg?: string }) {
  if (!u) return <><Flash msg="missing" /><Link href="/fr/admin?onglet=utilisateurs" className={btnGhost}>← Tous les comptes</Link></>;
  return (
    <>
      <Link href="/fr/admin?onglet=utilisateurs" className="text-sm font-semibold text-ink-soft hover:text-ink">← Tous les comptes</Link>
      <div className="mt-3"><Flash msg={msg} /></div>
      <section className={`${card} p-4`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">{u.name}{u.blocked && <span className="ms-2 rounded-full bg-danger-soft px-2.5 py-0.5 align-middle text-xs font-semibold text-danger">Bloqué</span>}</h2>
            <p className="text-sm text-ink-soft">{roleName(u.role)} · inscrit le {when(u.created_at)}</p>
            <p className="mt-1 text-sm text-ink-soft">{u.email ?? "Pas d'e-mail"} · <span dir="ltr">{u.phone ?? "pas de téléphone"}</span></p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {u.phone && <a href={waLink(u.phone)} target="_blank" rel="noopener noreferrer" className={iconBtn}>WhatsApp</a>}
            {u.phone && <a href={`tel:${u.phone}`} className={iconBtn}>Appeler</a>}
            {u.email && <a href={`mailto:${u.email}`} className={iconBtn}>E-mail</a>}
            <BlockUser id={u.id} blocked={u.blocked} />
          </div>
        </div>
        <form method="post" className="mt-4 flex flex-wrap items-end gap-2 rounded-[var(--radius-control)] border border-line p-3">
          <input type="hidden" name="_action" value="userPassword" />
          <input type="hidden" name="id" value={u.id} />
          <label className="flex min-w-56 flex-1 flex-col gap-1 text-xs font-medium text-muted">
            Nouveau mot de passe (8 caractères au moins)
            <input name="password" type="text" minLength={8} maxLength={100} required autoComplete="off" className={`${input} h-9`} />
          </label>
          <button className={`${btn} h-9`}>Changer le mot de passe</button>
        </form>
        <dl className="mt-4 grid grid-cols-3 gap-3">
          {[["Listes", String(u.dossiers)], ["Cadeaux réservés", String(u.claims)], ["Payé", formatMad(u.paid_amount, "fr")]].map(([k, v]) => (
            <div key={k} className="rounded-[var(--radius-control)] border border-line p-3"><dt className="text-xs text-muted">{k}</dt><dd className="mt-0.5 text-lg font-bold tabular-nums">{v}</dd></div>
          ))}
        </dl>
      </section>

      <section className={`${card} mt-4 p-4`}>
        <h2 className="mb-2 font-semibold">D&apos;où il vient</h2>
        {u.source ? (
          <>
            <p className="flex flex-wrap items-center gap-2 text-sm">{u.via ? <ViaTag via={u.via} src={u.source} /> : u.viaOwner ? <ViaTag via={{ code: "", list: "", owner: u.viaOwner }} src={u.source} /> : <SourceTag src={u.source} />}{u.firstSeen && <span className="text-muted">première visite le {when(u.firstSeen)}</span>}</p>
            {u.via && <p className="mt-2 text-sm text-ink-soft">Arrivé par la liste « {u.via.list} » partagée par {u.via.owner} (<a href={`/fr/d/${u.via.code}`} target="_blank" rel="noopener" className="underline">voir la liste</a>).</p>}
            {!u.via && sourceLabel(u.source) === "Direct" && <p className="mt-2 text-sm text-ink-soft">Aucun site ni pub avant : lien tapé, copié, ou ouvert depuis une appli qui ne le dit pas (souvent WhatsApp).</p>}
            <dl className="mt-3 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
              {SOURCE_FIELDS.filter(([k]) => u.source?.[k]).map(([k, label]) => (
                <div key={k} className="contents"><dt className="text-muted">{label}</dt><dd dir="ltr" className="break-all text-start">{String(u.source?.[k])}</dd></div>
              ))}
              {u.source.fb && <div className="contents"><dt className="text-muted">Clic Meta</dt><dd>Oui (lien venu de Facebook ou Instagram)</dd></div>}
            </dl>
          </>
        ) : <p className="text-sm text-muted">Inconnu : compte créé avant la mise en route du suivi (21/11/2026){u.firstSeen ? `, revenu depuis (première visite notée le ${when(u.firstSeen)})` : ""}.</p>}
      </section>

      <section className={`${card} mt-4 p-4`}>
        <h2 className="mb-2 font-semibold">Historique <span className="font-normal text-muted">· {u.events.length >= 500 ? "500 derniers mouvements" : `${u.events.length} mouvement${u.events.length > 1 ? "s" : ""}`}</span></h2>
        {u.events.length ? <History events={u.events} /> : <p className="text-sm text-muted">Rien pour l&apos;instant : les pages vues et les clics sont notés depuis le 21/11/2026.</p>}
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

      {(u.dossiers > 0 || u.claims > 0 || u.paid_amount > 0) && (
        <details className="mt-4 rounded-[var(--radius-card)] border border-danger-line bg-danger-soft p-4">
          <summary className="cursor-pointer text-sm font-semibold text-danger">Remettre ce compte à zéro…</summary>
          <p className="mt-2 text-sm text-ink-soft">Effacé pour de bon : ses {u.dossiers} liste(s) avec les cadeaux réservés ou payés dessus, les {u.claims} cadeau(x) qu&apos;il a réservés, ses paiements et participations, et l&apos;historique de ses visites. Le compte, son mot de passe et ses accès restent.</p>
          <form method="post" className="mt-3"><input type="hidden" name="_action" value="deleteUserLists" />
            <input type="hidden" name="id" value={u.id} />
            <button className="rounded-[var(--radius-control)] bg-danger px-4 py-2 text-sm font-bold text-white hover:brightness-95">Oui, tout effacer pour {u.name}</button>
          </form>
        </details>
      )}

      <details className="mt-4 rounded-[var(--radius-card)] border border-danger-line bg-danger-soft p-4">
        <summary className="cursor-pointer text-sm font-semibold text-danger">Supprimer ce compte…</summary>
        <p className="mt-2 text-sm text-ink-soft">Le compte, ses {u.dossiers} liste(s), ses réservations et ses paiements seront effacés pour de bon, même s&apos;il a des listes ou des cadeaux payés.</p>
        <form method="post" className="mt-3"><input type="hidden" name="_action" value="deleteUser" />
          <input type="hidden" name="id" value={u.id} />
          <button className="rounded-[var(--radius-control)] bg-danger px-4 py-2 text-sm font-bold text-white hover:brightness-95">Oui, supprimer {u.name}</button>
        </form>
      </details>
    </>
  );
}

export function Roles({ msg, members, owner }: { msg?: string; members: AdminMember[]; owner: boolean }) {
  return (
    <>
      <Flash msg={msg} />
      <p className="mb-4 max-w-2xl text-sm text-ink-soft">
        Les comptes listés ici ont accès à tout l&apos;admin : paiements, dossiers, produits, utilisateurs et réglages. Ils se connectent avec leur propre e-mail et mot de passe.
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
                  <form method="post"><input type="hidden" name="_action" value="revoke" /><input type="hidden" name="id" value={m.id} /><button className={iconBtn}>Retirer</button></form>
                )}
              </span>
            </li>
          ))}
        </ul>
      </section>
      {owner ? (
        <form method="post" className={`${card} mt-4 p-4`}><input type="hidden" name="_action" value="grant" />
          <label htmlFor="grant-email" className="text-sm font-semibold">Donner l&apos;accès à un compte</label>
          {/* Champ et bouton sur la même ligne, à la même hauteur ; l'aide passe dessous. */}
          <div className="mt-1.5 flex flex-wrap gap-3">
            <input id="grant-email" name="email" type="email" required placeholder={`E-mail du compte ${BRAND}`} className={`${input} h-11 min-w-64 flex-1 !text-base`} />
            <button className={`${btn} h-11 !px-5`}>Donner l&apos;accès</button>
          </div>
          <p className="mt-1.5 text-xs text-muted">La personne doit déjà avoir un compte avec mot de passe.</p>
        </form>
      ) : <p className="mt-4 text-sm text-muted">Seul le propriétaire peut donner ou retirer l&apos;accès.</p>}
    </>
  );
}

/** Un virement à vérifier : un seul article, ou plusieurs articles payés ensemble (même référence de virement groupé). */
type ClaimGroup = { key: string; batch: string | null; claims: AdminClaim[] };

function groupClaims(claims: AdminClaim[]): ClaimGroup[] {
  const open = new Map<string, AdminClaim[]>();
  for (const c of claims) if (c.batch_ref && c.status !== "paid") open.set(c.batch_ref, [...(open.get(c.batch_ref) ?? []), c]);
  const out: ClaimGroup[] = [];
  const done = new Set<string>();
  for (const c of claims) {
    const g = c.batch_ref && c.status !== "paid" ? open.get(c.batch_ref)! : null;
    if (g && g.length > 1) {
      if (!done.has(c.batch_ref!)) out.push({ key: c.batch_ref!, batch: c.batch_ref, claims: g });
      done.add(c.batch_ref!);
    } else out.push({ key: c.id, batch: null, claims: [c] });
  }
  return out;
}

function ClaimInfo({ c, compact }: { c: AdminClaim; compact?: boolean }) {
  return (
    <>
      <p className="text-sm text-ink-soft">
        {c.product.fr}{c.qty > 1 ? ` × ${c.qty}` : ""}{compact ? <> · <span className="font-semibold text-ink">{formatMad(c.amount, "fr")}</span> · <span dir="ltr" className="font-mono">{c.reference}</span></> : null} · {c.dossier_kind === "self" ? <span className="rounded-full bg-lilac-soft px-2 py-0.5 text-xs font-semibold text-lilac">Achat direct</span> : <>dossier de {c.baby_name}</>} (<Link className="underline" href={`/fr/d/${c.code}`}>{c.code}</Link>)
      </p>
      {c.gift_note && <p className="text-sm italic text-ink-soft" dir="auto">Mot : « {c.gift_note} »</p>}
      {c.seller_shop && (
        <p className="text-sm text-ink-soft">
          Vendeur : <span className="font-semibold text-ink">{c.seller_shop}</span>{c.seller_city ? ` · ${c.seller_city}` : ""}{c.seller_phone ? <> · <span dir="ltr">{c.seller_phone}</span></> : null}
          {c.status === "paid" && <ShipBadge ship={c.ship_status} />}
        </p>
      )}
      {!compact && (
        <p className="text-sm text-ink-soft">
          Par {c.payer}{roleLabel(c.payer_role) ? ` (${roleLabel(c.payer_role)!.fr})` : ""}{c.payer_phone ? ` · ${c.payer_phone}` : ""} · réservé le {when(c.created_at)}
          {c.status === "reserved" && c.expires_at ? ` · expire le ${when(c.expires_at)}` : ""}
        </p>
      )}
    </>
  );
}

/** État d'un colis marqué par le vendeur : à préparer, préparé, envoyé. */
const SHIP_LABEL = { todo: ["À préparer", "bg-sun-soft"], prepared: ["Préparé", "bg-blush-soft"], shipped: ["Envoyé", "bg-brand-soft"] } as const;
export function ShipBadge({ ship }: { ship: "prepared" | "shipped" | null }) {
  const [label, tone] = SHIP_LABEL[ship ?? "todo"];
  return <span className={`ms-2 rounded-full px-2 py-0.5 text-xs font-semibold text-ink ${tone}`}>{label}</span>;
}

/** Partenaires : noter un virement envoyé à une boutique ou à un affilié (montant prérempli avec ce qu'il reste à verser). */
export function PayoutForm({ id, kind, rest }: { id: string; kind: "supplier" | "affiliate"; rest: number }) {
  return (
    <details className="mt-2 text-sm">
      <summary className="font-semibold text-ink-soft">Marquer comme versé…</summary>
      <form method="post" className="mt-2 flex flex-wrap items-end gap-2">
        <input type="hidden" name="_action" value="payout" /><input type="hidden" name="id" value={id} /><input type="hidden" name="kind" value={kind} />
        <label className="text-xs text-muted">Montant MAD<input name="amount" type="number" min={1} required defaultValue={rest > 0 ? rest : undefined} className={`${input} block w-28`} /></label>
        <label className="min-w-40 flex-1 text-xs text-muted">Note (facultatif)<input name="note" maxLength={200} placeholder="Ex. virement du 10/11" className={`${input} block w-full`} /></label>
        <button className={btn}>Enregistrer le versement</button>
      </form>
    </details>
  );
}

/** Onglets des virements : ce qu'il reste à faire d'abord, l'historique des paiements à part. */
const CLAIM_TABS = [
  { id: "", label: "En cours", keep: (c: AdminClaim) => c.status !== "paid" },
  { id: "review", label: "À vérifier", keep: (c: AdminClaim) => c.status === "review" },
  { id: "reserved", label: "Sans reçu", keep: (c: AdminClaim) => c.status === "reserved" },
  { id: "paid", label: "Payés (90 jours)", keep: (c: AdminClaim) => c.status === "paid" },
] as const;

/** Onglets à pastille (liens simples, sans JavaScript) : l'onglet actif est plein. */
export function Pills({ items }: { items: { href: string; label: string; count?: number; on: boolean }[] }) {
  return (
    <nav className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
      {items.map((t) => (
        <a key={t.href} href={t.href} aria-current={t.on ? "page" : undefined}
          className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold ${t.on ? "border-ink bg-ink text-canvas" : "border-line-strong bg-surface text-ink-soft hover:text-ink"}`}>
          {t.label}{t.count !== undefined && <span className={`ms-1.5 tabular-nums ${t.on ? "opacity-80" : "text-muted"}`}>{t.count}</span>}
        </a>
      ))}
    </nav>
  );
}

export function Claims({ claims: all, status = "", q = "" }: { claims: AdminClaim[]; status?: string; q?: string }) {
  const tab = CLAIM_TABS.find((t) => t.id === status) ?? CLAIM_TABS[0];
  const needle = q.trim().toLowerCase();
  const found = all.filter((c) => !needle || adminMatch(needle, c.reference, c.batch_ref, c.payer, c.payer_phone, c.baby_name, c.code, c.product.fr, c.seller_shop));
  const claims = found.filter(tab.keep);
  const total = claims.reduce((sum, c) => sum + c.amount, 0);
  const href = (id: string) => `/fr/admin?onglet=virements${id ? `&statut=${id}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
  return (
    <>
      <div className="mb-4 grid gap-3">
        <Pills items={CLAIM_TABS.map((t) => ({ href: href(t.id), label: t.label, count: found.filter(t.keep).length, on: t === tab }))} />
        <form method="get" className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="onglet" value="virements" />
          {tab.id && <input type="hidden" name="statut" value={tab.id} />}
          <input name="q" defaultValue={q} placeholder="Référence, nom, téléphone, liste ou vendeur" aria-label="Rechercher un paiement" className={`${input} h-10 min-w-0 flex-1`} />
          <button className={btnGhost}>Rechercher</button>
          {q && <a href={href(tab.id).replace(/&q=.*/, "")} className="text-sm font-semibold text-ink-soft underline-offset-4 hover:underline">Effacer</a>}
        </form>
        <p className="text-sm text-muted">{claims.length} ligne{claims.length > 1 ? "s" : ""} · {formatMad(total, "fr")}</p>
      </div>
      {claims.length === 0 ? <p className="text-ink-soft">{needle ? "Aucun paiement ne correspond à cette recherche." : tab.id === "paid" ? "Aucun paiement confirmé sur les 90 derniers jours." : "Rien à traiter ici."}</p> : <ClaimList claims={claims} />}
    </>
  );
}

function ClaimList({ claims }: { claims: AdminClaim[] }) {
  return (
    <ul className="grid gap-3">
      {groupClaims(claims).map(({ key, batch, claims: list }) => {
        const c = list[0];
        const receipt = list.find((x) => x.receipt)?.receipt ?? null;
        // Livraison d'une commande pour soi : comptée une seule fois dans le virement.
        const shipping = Math.max(0, ...list.map((x) => x.shipping ?? 0));
        const total = list.reduce((sum, x) => sum + x.amount, 0) + shipping;
        const statuses = [...new Set(list.map((x) => x.status))];
        return (
          <li key={key} className="grid gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-4 md:grid-cols-[1fr_auto]">
            <div className="min-w-0">
              <p className="text-sm font-semibold">{statuses.map((st) => CLAIM_LABEL[st]).join(" · ")}{batch && list.length > 1 ? ` · paiement groupé (${list.length} articles)` : ""}</p>
              <p className="mt-1 text-lg font-semibold">{formatMad(total, "fr")} · <span dir="ltr" className="font-mono">{batch ?? c.reference}</span></p>
              {shipping > 0 && <p className="text-sm text-ink-soft">dont livraison {formatMad(shipping, "fr")}</p>}
              {batch ? (
                <>
                  <ul className="mt-1 grid gap-1 border-s-2 border-line ps-3">
                    {list.map((x) => (
                      <li key={x.id} className="flex flex-wrap items-center gap-2">
                        <ClaimInfo c={x} compact />
                        <form method="post"><input type="hidden" name="_action" value="release" /><input type="hidden" name="id" value={x.id} /><button className="text-xs font-semibold text-ink-soft underline-offset-4 hover:underline">Libérer</button></form>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-1 text-sm text-ink-soft">
                    Par {c.payer}{roleLabel(c.payer_role) ? ` (${roleLabel(c.payer_role)!.fr})` : ""}{c.payer_phone ? ` · ${c.payer_phone}` : ""} · réservé le {when(c.created_at)}
                  </p>
                </>
              ) : <ClaimInfo c={c} />}
              {c.admin_note && <p className="mt-1 text-sm text-danger">Note envoyée : {c.admin_note}</p>}
              {c.status === "paid" && c.payer_phone && <p className="mt-3"><a href={waLink(c.payer_phone)} target="_blank" rel="noopener noreferrer" className={btnGhost}>WhatsApp</a></p>}
              {c.status !== "paid" && (
                <div className="mt-3 flex flex-wrap items-end gap-2">
                  <form method="post"><input type="hidden" name="_action" value={batch ? "confirmBatch" : "confirm"} /><input type="hidden" name={batch ? "ref" : "id"} value={batch ?? c.id} /><button className={btn}>{batch ? "Confirmer tout le paiement" : "Confirmer le paiement"}</button></form>
                  <form method="post" className="flex flex-wrap items-end gap-2"><input type="hidden" name="_action" value={batch ? "rejectBatch" : "reject"} />
                    <input type="hidden" name={batch ? "ref" : "id"} value={batch ?? c.id} />
                    <input name="note" maxLength={200} placeholder="Motif (ex. paiement introuvable)" className={input} />
                    <button className={btnGhost}>Refuser le reçu</button>
                  </form>
                  {!batch && <form method="post"><input type="hidden" name="_action" value="release" /><input type="hidden" name="id" value={c.id} /><button className={btnGhost}>Libérer l&apos;article</button></form>}
                  {c.payer_phone && <a href={waLink(c.payer_phone)} target="_blank" rel="noopener noreferrer" className={btnGhost}>WhatsApp</a>}
                </div>
              )}
            </div>
            {receipt && (
              <a href={receipt} target="_blank" rel="noopener noreferrer" className="block">
                <img src={receipt} alt={`Reçu ${batch ?? c.reference}`} className="max-h-64 w-auto rounded-xl border border-line" />
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Onglets des dossiers : « À préparer » = de l'argent encaissé et la livraison pas encore commencée. */
const hasMoney = (d: AdminDossier) => d.paid > 0 || d.paid_amount > 0;
const DOSSIER_TABS = [
  { id: "", label: "Tous", keep: (_: AdminDossier) => true },
  { id: "todo", label: "À préparer", keep: (d: AdminDossier) => d.status === "open" && hasMoney(d) },
  { id: "preparing", label: "En préparation", keep: (d: AdminDossier) => d.status === "preparing" },
  { id: "shipped", label: "Envoyés", keep: (d: AdminDossier) => d.status === "shipped" },
  { id: "delivered", label: "Livrés", keep: (d: AdminDossier) => d.status === "delivered" },
] as const;

export function Dossiers({ list: all, status = "", q = "" }: { list: AdminDossier[]; status?: string; q?: string }) {
  if (!all.length) return <p className="text-ink-soft">Aucun dossier pour le moment.</p>;
  const tab = DOSSIER_TABS.find((t) => t.id === status) ?? DOSSIER_TABS[0];
  const needle = q.trim().toLowerCase();
  const found = all.filter((d) => !needle || adminMatch(needle, d.baby_name, d.owner, d.owner_phone, d.code, d.delivery_city, d.delivery_phone));
  const list = found.filter(tab.keep);
  const href = (id: string) => `/fr/admin?onglet=dossiers${id ? `&statut=${id}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
  return (
    <>
      <div className="mb-4 grid gap-3">
        <Pills items={DOSSIER_TABS.map((t) => ({ href: href(t.id), label: t.label, count: found.filter(t.keep).length, on: t === tab }))} />
        <form method="get" className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="onglet" value="dossiers" />
          {tab.id && <input type="hidden" name="statut" value={tab.id} />}
          <input name="q" defaultValue={q} placeholder="Prénom, téléphone, ville ou code de la liste" aria-label="Rechercher un dossier" className={`${input} h-10 min-w-0 flex-1`} />
          <button className={btnGhost}>Rechercher</button>
          {q && <a href={href(tab.id).replace(/&q=.*/, "")} className="text-sm font-semibold text-ink-soft underline-offset-4 hover:underline">Effacer</a>}
        </form>
      </div>
      {list.length === 0 ? <p className="text-ink-soft">{needle ? "Aucun dossier ne correspond à cette recherche." : "Aucun dossier ici."}</p> : <DossierList list={list} />}
    </>
  );
}

const cap = (k: string) => k.replace(/(^|[ -])\p{L}/gu, (m) => m.toUpperCase());
const qtyOf = (d: AdminDossier) => d.paid_items.reduce((n, x) => n + x.qty, 0);

/** Livraison par ville : chiffres des commandes payées (listes, cagnottes, achats directs), puis le détail d'une ville. */
export function DeliveryByCity({ list: all, city, rates }: { list: AdminDossier[]; city?: string | null; rates: ShippingRate[] }) {
  const orders = all.filter(hasMoney);
  if (!orders.length) return <ShippingPrices rates={rates} seen={[]} />;
  type Row = { key: string; name: string; n: number; todo: number; preparing: number; shipped: number; delivered: number; qty: number; amount: number };
  const by = new Map<string, Row>();
  for (const d of orders) {
    const key = cityKey(d.delivery_city);
    const r = by.get(key) ?? { key, name: key ? (cityKey(d.delivery_city) === (d.delivery_city ?? "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") ? cap((d.delivery_city ?? "").trim()) : cap(key)) : "Ville pas encore donnée", n: 0, todo: 0, preparing: 0, shipped: 0, delivered: 0, qty: 0, amount: 0 };
    r.n++; r.qty += qtyOf(d); r.amount += d.paid_amount;
    if (d.status === "open") r.todo++; else if (d.status === "preparing") r.preparing++; else if (d.status === "shipped") r.shipped++; else r.delivered++;
    by.set(key, r);
  }
  const rows = [...by.values()].sort((a, b) => (!a.key ? 1 : !b.key ? -1 : b.n - a.n || b.amount - a.amount));
  const sum = (f: (r: Row) => number) => rows.reduce((n, r) => n + f(r), 0);
  const max = Math.max(...rows.map((r) => r.n));
  const sel = city === undefined || city === null ? null : rows.find((r) => r.key === cityKey(city)) ?? null;
  const priceOf = (k: string) => rates.find((x) => x.key === k)?.price;
  const other = priceOf("*");
  const href = (k: string) => `/fr/admin?onglet=livraison&ville=${encodeURIComponent(k || "-")}`;
  const th = "px-2 py-2 text-end font-medium sm:px-3";
  const td = "whitespace-nowrap px-2 py-2.5 text-end tabular-nums sm:px-3";
  const wide = "hidden md:table-cell";
  return (
    <>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="À préparer" value={sum((r) => r.todo + r.preparing)} hint={`${sum((r) => r.preparing)} déjà en préparation`} />
        <Kpi label="Envoyées" value={sum((r) => r.shipped)} hint="En route" />
        <Kpi label="Livrées" value={sum((r) => r.delivered)} />
        <Kpi label="Villes" value={rows.filter((r) => r.key).length} hint={`${formatMad(sum((r) => r.amount), "fr")} encaissés`} />
      </div>
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full text-sm">
          <thead className="border-b border-line text-muted">
            <tr><th className="px-3 py-2 text-start font-medium">Ville</th><th className={th}>Commandes</th><th className={th}>À préparer</th><th className={`${th} ${wide}`}>En préparation</th><th className={`${th} ${wide}`}>Envoyées</th><th className={`${th} ${wide}`}>Livrées</th><th className={`${th} ${wide}`}>Articles</th><th className={th}>Encaissé</th><th className={`${th} ${wide}`}>Prix livraison</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className={`border-b border-line last:border-0 ${sel?.key === r.key ? "bg-sand" : "hover:bg-sand/60"}`}>
                <td className="px-3 py-2.5">
                  <a href={href(r.key)} className={`font-semibold underline-offset-4 hover:underline ${r.key ? "" : "text-ink-soft"}`}>{r.name}</a>
                  <span className="mt-1 block h-1 rounded-full bg-ink/80" style={{ width: `${Math.max(6, (r.n / max) * 100)}%` }} />
                </td>
                <td className={`${td} font-semibold`}>{r.n}</td>
                <td className={td}>{r.todo || <span className="text-muted">0</span>}</td>
                <td className={`${td} ${wide}`}>{r.preparing || <span className="text-muted">0</span>}</td>
                <td className={`${td} ${wide}`}>{r.shipped || <span className="text-muted">0</span>}</td>
                <td className={`${td} ${wide}`}>{r.delivered || <span className="text-muted">0</span>}</td>
                <td className={`${td} ${wide}`}>{r.qty}</td>
                <td className={td}>{formatMad(r.amount, "fr")}</td>
                <td className={`${td} ${wide}`}>{r.key && priceOf(r.key) !== undefined ? formatMad(priceOf(r.key)!, "fr") : <span className="text-muted">{other !== undefined ? formatMad(other, "fr") : "—"}</span>}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-line-strong font-semibold">
            <tr><td className="px-3 py-2.5">Total</td><td className={td}>{sum((r) => r.n)}</td><td className={td}>{sum((r) => r.todo)}</td><td className={`${td} ${wide}`}>{sum((r) => r.preparing)}</td><td className={`${td} ${wide}`}>{sum((r) => r.shipped)}</td><td className={`${td} ${wide}`}>{sum((r) => r.delivered)}</td><td className={`${td} ${wide}`}>{sum((r) => r.qty)}</td><td className={td}>{formatMad(sum((r) => r.amount), "fr")}</td><td className={`${td} ${wide}`} /></tr>
          </tfoot>
        </table>
      </div>
      <ShippingPrices rates={rates} seen={rows.filter((r) => r.key).map((r) => r.name)} />
      {city != null && (
        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{sel ? `${sel.name} · ${sel.n} commande${sel.n > 1 ? "s" : ""}` : "Aucune commande pour cette ville"}</h2>
            <a href="/fr/admin?onglet=livraison" className="text-sm font-semibold text-ink-soft underline-offset-4 hover:underline">Fermer</a>
          </div>
          {sel && <DossierList list={orders.filter((d) => cityKey(d.delivery_city) === sel.key).sort((a, b) => ["open", "preparing", "shipped", "delivered"].indexOf(a.status) - ["open", "preparing", "shipped", "delivered"].indexOf(b.status))} />}
        </section>
      )}
    </>
  );
}

/**
 * Prix de livraison par ville : une ligne par ville déjà livrée ou déjà réglée, des lignes vides pour en ajouter,
 * et « Autres villes ». Prix vide = la ville suit « Autres villes ».
 */
function ShippingPrices({ rates, seen }: { rates: ShippingRate[]; seen: string[] }) {
  const cities = new Map<string, string>();
  for (const r of rates) if (r.key !== "*") cities.set(r.key, r.city);
  for (const c of seen) if (!cities.has(cityKey(c))) cities.set(cityKey(c), c);
  const other = rates.find((r) => r.key === "*")?.price;
  const price = "w-24 text-end tabular-nums";
  return (
    <section className={`${card} mt-6 p-4`}>
      <h2 className="text-lg font-semibold">Prix de livraison</h2>
      <p className="mt-0.5 text-sm text-ink-soft">Pour les achats « Pour moi » sous {FREE_SHIPPING} DH (à partir de {FREE_SHIPPING} DH, c'est offert). Prix vide = la ville suit « Autres villes ».</p>
      <form method="post" className="mt-4">
        <input type="hidden" name="_action" value="shipping" />
        <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {[...cities.entries()].map(([k, name]) => (
            <label key={k} className="flex items-center justify-between gap-3 border-b border-line py-1.5 text-sm">
              <span className="font-semibold">{name}</span>
              <input type="hidden" name="ship_city" value={name} />
              <span className="flex items-center gap-1.5"><input name="ship_price" type="number" min={0} max={10000} inputMode="numeric" defaultValue={rates.find((r) => r.key === k)?.price ?? ""} placeholder={other !== undefined ? String(other) : ""} aria-label={`Prix de livraison ${name}`} className={`${input} ${price}`} />DH</span>
            </label>
          ))}
          {[0, 1].map((n) => (
            <div key={`new${n}`} className="flex items-center justify-between gap-3 border-b border-line py-1.5 text-sm">
              <input name="ship_city" maxLength={60} placeholder="Ajouter une ville" aria-label="Nouvelle ville" className={`${input} min-w-0 flex-1`} />
              <span className="flex items-center gap-1.5"><input name="ship_price" type="number" min={0} max={10000} inputMode="numeric" aria-label="Prix de livraison de la nouvelle ville" className={`${input} ${price}`} />DH</span>
            </div>
          ))}
          <label className="flex items-center justify-between gap-3 py-1.5 text-sm sm:col-span-2">
            <span className="font-semibold">Autres villes</span>
            <span className="flex items-center gap-1.5"><input name="ship_other" type="number" min={0} max={10000} inputMode="numeric" defaultValue={other ?? ""} placeholder="Gratuit" aria-label="Prix de livraison des autres villes" className={`${input} ${price}`} />DH</span>
          </label>
        </div>
        <button className={`${btn} mt-4`}>Enregistrer les prix</button>
      </form>
    </section>
  );
}

function DossierList({ list }: { list: AdminDossier[] }) {
  return (
    <ul className="grid gap-3">
      {list.map((d) => {
        const pot = d.mode === "pot";
        const complete = pot ? d.pot_total > 0 && d.paid_amount >= d.pot_total : d.total > 0 && d.paid === d.total;
        return (
          <li key={d.code} className="rounded-[var(--radius-card)] border border-line bg-surface p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-lg font-semibold">
                  {d.kind === "self" ? (
                    <><Link className="underline-offset-4 hover:underline" href={`/fr/d/${d.code}`}>Commande de {d.owner}</Link>
                    <span className="ms-2 rounded-full bg-lilac-soft px-2 py-0.5 text-xs font-semibold text-lilac">Achat direct</span></>
                  ) : (
                    <><Link className="underline-offset-4 hover:underline" href={`/fr/d/${d.code}`}>Dossier de {d.baby_name}</Link>
                    <span className="ms-2 rounded-full bg-sand px-2 py-0.5 text-xs">{occasionOf(d.occasion).name.fr}</span></>
                  )}
                  {complete && <span className="ms-2 rounded-full bg-brand-soft px-2 py-0.5 text-xs text-brand">Tout est payé</span>}
                  {!d.shared && d.kind !== "self" && <span className="ms-2 rounded-full bg-sand px-2 py-0.5 text-xs">Privé</span>}
                </p>
                <p className="text-sm text-ink-soft">
                  {d.owner} ({roleLabel(d.owner_role)?.fr}){d.owner_phone ? ` · ${d.owner_phone}` : ""} · créé le {when(d.created_at)}
                </p>
                <p className="mt-1 text-sm">
                  {pot
                    ? <>Cagnotte · {formatMad(d.paid_amount, "fr")} sur {formatMad(d.pot_total, "fr")} · {formatMad(d.pot_review, "fr")} à vérifier</>
                    : <>{d.paid}/{d.total} payés · {d.review} à vérifier · {d.reserved} réservés · encaissé {formatMad(d.paid_amount, "fr")}</>}
                </p>
                <p className="mt-1 text-sm text-ink-soft">
                  Livraison : {[d.delivery_city, d.delivery_address, d.delivery_phone].filter(Boolean).join(" · ") || "adresse pas encore donnée"}
                </p>
                {d.paid_items.length > 0 && (
                  <details className="mt-2 text-sm" open={d.status === "open" || d.status === "preparing"}>
                    <summary className="font-semibold">Articles payés à préparer ({d.paid_items.reduce((n, x) => n + x.qty, 0)})</summary>
                    <ul className="mt-1 list-disc ps-5 text-ink-soft">
                      {d.paid_items.map((x, i) => <li key={i}>{x.name}{x.qty > 1 ? ` × ${x.qty}` : ""}{x.seller ? <span className="text-muted"> · {x.seller}</span> : null}{x.seller ? <ShipBadge ship={x.ship} /> : null}</li>)}
                    </ul>
                  </details>
                )}
              </div>
              <form method="post" className="flex flex-wrap items-center gap-2"><input type="hidden" name="_action" value="status" />
                <input type="hidden" name="code" value={d.code} />
                <select name="status" defaultValue={d.status} className={input}>
                  {Object.entries(DOSSIER_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                <button className={btn}>Mettre à jour</button>
                {d.owner_phone && <a href={waLink(d.owner_phone)} target="_blank" rel="noopener noreferrer" className={btnGhost}>WhatsApp</a>}
              </form>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

type SettingRow = [SettingKey, string, string];
const SETTINGS_PARTS: Array<{ id: string; label: string; intro: string; rows: SettingRow[] }> = [
  {
    id: "agence", label: "A. Agences", intro: "Cash Plus, Wafacash, Damane Cash, Barid Cash, Lana Cash, Al Filahi Cash, Chaabi Cash. Téléphone vide = « bientôt » sur le site.",
    rows: [
      ["pay_cash_holder", "Bénéficiaire (nom et prénom)", "Vide = le titulaire du compte bancaire"],
      ["pay_phone", "Téléphone du bénéficiaire", "Ex. 06 12 34 56 78"],
      ["pay_city", "Ville de retrait", "Ex. Casablanca"],
    ],
  },
  {
    id: "international", label: "B. International", intro: "Western Union, MoneyGram, Ria, Remitly. Téléphone vide = « bientôt » sur le site.",
    rows: [
      ["pay_intl_holder", "Bénéficiaire (nom et prénom, comme sur la CIN)", "Vide = le titulaire du compte bancaire"],
      ["pay_intl_phone", "Téléphone du bénéficiaire", "Avec l'indicatif, ex. +212 6 12 34 56 78"],
      ["pay_intl_city", "Ville de retrait", "Ex. Casablanca"],
    ],
  },
  {
    id: "portefeuille", label: "C. Portefeuilles", intro: "Inwi Money et Orange Money. Un numéro vide = ce portefeuille n'est pas proposé ; les deux vides = « bientôt ».",
    rows: [
      ["pay_inwi", "Numéro Inwi Money", "Ex. 06 12 34 56 78"],
      ["pay_orange", "Numéro Orange Money", "Ex. 06 12 34 56 78"],
      ["pay_wallet_holder", "Nom du titulaire", "Vide = le titulaire du compte bancaire"],
    ],
  },
  {
    id: "banque", label: "D. Banque", intro: "Virement bancaire (Al Barid Bank, CIH, Attijariwafa…). RIB vide = « bientôt » sur le site.",
    rows: [
      ["bank_holder", "Titulaire du compte", "Nom affiché aux familles"],
      ["bank_name", "Banque", "Ex. Attijariwafa bank"],
      ["bank_rib", "RIB (24 chiffres)", "Affiché à chaque personne qui paie"],
    ],
  },
  {
    id: "general", label: "Réservation et livraison", intro: "Délai pour payer et informations de livraison.",
    rows: [
      ["reservation_hours", "Délai pour payer une réservation (heures)", "Après ce délai sans reçu, l'article redevient libre"],
      ["delivery_city", "Ville de livraison", "Ex. Casablanca"],
      ["delivery_note", "Note de livraison", "Ex. Livraison sous 3 jours ouvrés"],
    ],
  },
];
const LTR_KEYS = new Set<SettingKey>(["bank_rib", "pay_phone", "pay_intl_phone", "pay_inwi", "pay_orange"]);

/** Réglages : un onglet par moyen de paiement, chacun enregistré à part. */
/** Réglages → Occasions : chaque occasion cochée est proposée sur le site (accueil, quiz, boutique). */
function OccasionsForm({ hidden }: { hidden: string }) {
  const off = new Set(hidden.split(","));
  const shown = OCCASIONS.filter((o) => !off.has(o.id)).length || OCCASIONS.length;
  return (
    <form method="post" className="grid gap-4"><input type="hidden" name="_action" value="occasions" />
      <ul className="grid gap-2 sm:grid-cols-2">
        {OCCASIONS.map((o) => (
          <li key={o.id}>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5 has-[:checked]:border-ink">
              <img src={o.icon} alt="" width={40} height={40} className="size-10 shrink-0" />
              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{o.name.fr}</span><span className="block text-xs text-muted">{o.hint.fr}</span></span>
              <input type="checkbox" name="occ_show" value={o.id} defaultChecked={!off.has(o.id) || shown === OCCASIONS.length} className="size-5 accent-[var(--color-ink)]" />
            </label>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted">S'il ne reste qu'une occasion, l'accueil et le quiz entrent directement dedans. Les listes déjà créées pour une occasion cachée continuent de marcher.</p>
      <button className={`${btn} !py-2.5`}>Enregistrer les occasions</button>
    </form>
  );
}

export function SettingsForm({ s, part }: { s: Settings; part?: string | null }) {
  const occ = part === "occasions";
  const cur = SETTINGS_PARTS.find((p) => p.id === part) ?? SETTINGS_PARTS[0];
  const filled = (p: (typeof SETTINGS_PARTS)[number]) => {
    if (p.id === "agence") return !!s.pay_phone;
    if (p.id === "international") return !!s.pay_intl_phone;
    if (p.id === "portefeuille") return !!(s.pay_inwi || s.pay_orange || s.pay_wallet);
    if (p.id === "banque") return !!s.bank_rib;
    return true;
  };
  return (
    <div className="max-w-xl">
      <nav className="mb-4 flex flex-wrap gap-2" aria-label="Réglages">
        {SETTINGS_PARTS.map((p) => {
          const on = !occ && p.id === cur.id;
          return (
            <a key={p.id} href={`?onglet=reglages&moyen=${p.id}`} aria-current={on ? "page" : undefined}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold ${on ? "border-brand bg-brand text-white" : "border-line-strong bg-surface"}`}>
              {p.label}
              {!filled(p) && <span title="À remplir" className={`size-2 rounded-full ${on ? "bg-white" : "bg-sun"}`} />}
            </a>
          );
        })}
        <a href="?onglet=reglages&moyen=occasions" aria-current={occ ? "page" : undefined}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold ${occ ? "border-brand bg-brand text-white" : "border-line-strong bg-surface"}`}>Occasions</a>
      </nav>
      {occ ? <><p className="mb-4 text-sm text-ink-soft">Coche les occasions à montrer sur le site, décoche celles à cacher.</p><OccasionsForm hidden={s.occasions_hidden ?? ""} /></> : <>
      <p className="mb-4 text-sm text-ink-soft">{cur.intro}</p>
      <form method="post" className="grid gap-4"><input type="hidden" name="_action" value="settings" />
        {cur.rows.map(([k, label, hint]) => (
          <label key={k} className="text-sm font-semibold">
            {label}
            <input name={k} defaultValue={s[k] || (k === "pay_inwi" && !s.pay_orange ? s.pay_wallet : "")} dir={LTR_KEYS.has(k) ? "ltr" : undefined} className={`${input} mt-1 block w-full !py-2.5 !text-base`} />
            <span className="mt-1 block font-normal text-muted">{hint}</span>
          </label>
        ))}
        <button className={`${btn} !py-2.5`}>Enregistrer « {cur.label} »</button>
      </form></>}
    </div>
  );
}

const TOPIC_LABEL: Record<string, string> = {
  question: "Question", gift: "Cadeau ou paiement", delivery: "Livraison", account: "Compte ou données", other: "Autre",
};

/** Messages de la page Contact : les nouveaux en haut, puis ceux déjà traités. */
export function Messages({ list, msg }: { list: AdminMessage[]; msg?: string }) {
  const open = list.filter((m) => !m.done).length;
  return (
    <div>
      <Flash msg={msg} />
      <p className="mb-4 text-sm text-ink-soft">
        Messages envoyés depuis la page Contact du site. {open > 0 ? <strong className="text-ink">{open} à traiter.</strong> : "Tout est traité."}
      </p>
      {!list.length ? <p className="text-ink-soft">Aucun message pour le moment.</p> : (
        <ul className="grid gap-3">
          {list.map((m) => (
            <li key={m.id} className={`rounded-[var(--radius-card)] border bg-surface p-4 ${m.done ? "border-line opacity-70" : "border-sun"}`}>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <p className="font-semibold">{m.name}</p>
                <span className="rounded-full bg-sand px-2 py-0.5 text-xs font-semibold">{TOPIC_LABEL[m.topic] ?? m.topic}</span>
                {!m.done && <span className="rounded-full bg-sun-soft px-2 py-0.5 text-xs font-semibold text-sun">Nouveau</span>}
                <span className="text-xs text-muted">{when(m.created_at)} · {m.lang.toUpperCase()}</span>
              </div>
              <p className="mt-2 whitespace-pre-line break-words text-[0.95rem]">{m.message}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <a href={`mailto:${m.email}?subject=${encodeURIComponent(`${BRAND} : ta question`)}`} className={btnGhost} dir="ltr">{m.email}</a>
                {m.phone && <a href={waLink(m.phone)} target="_blank" rel="noopener noreferrer" className={btnGhost} dir="ltr">WhatsApp {m.phone}</a>}
                {m.user_id && <Link href={`/fr/admin?onglet=utilisateurs&id=${m.user_id}`} className="text-sm underline">Voir son compte</Link>}
                <span className="flex-1" />
                <form method="post"><input type="hidden" name="_action" value="messageDone" /><input type="hidden" name="id" value={m.id} /><input type="hidden" name="done" value={m.done ? "0" : "1"} />
                  <button className={m.done ? btnGhost : btn}>{m.done ? "Remettre à traiter" : "Marquer comme traité"}</button>
                </form>
                <form method="post"><input type="hidden" name="_action" value="messageDelete" /><input type="hidden" name="id" value={m.id} /><button className={btnGhost}>Supprimer</button></form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const MAIL_STATUS = {
  sent: { label: "Envoyé", cls: "bg-pistache/10 text-pistache-strong" },
  failed: { label: "Échec", cls: "bg-danger-soft text-danger" },
  limit: { label: "Pas envoyé · limite 3 par heure", cls: "bg-sand text-ink-soft" },
} as const;

/** Onglet E-mails : messages de la page Contact, e-mails « mot de passe oublié » envoyés, e-mails sans compte. */
export function Emails({ type = "", messages, sent, leads, msg }: { type?: string; messages: AdminMessage[]; sent: AdminMail[]; leads: AdminLead[]; msg?: string }) {
  const base = "/fr/admin?onglet=messages";
  const resets = sent.filter((m) => m.kind === "reset");
  // E-mails aux vendeurs : alerte « stock bas », produit validé ou refusé.
  const sellers = sent.filter((m) => m.kind === "stock" || m.kind === "product" || m.kind === "order");
  const items = [
    { href: base, label: "Contact", count: messages.filter((m) => !m.done).length, on: type !== "mdp" && type !== "sans-compte" && type !== "vendeurs" },
    { href: `${base}&type=mdp`, label: "Mot de passe oublié", count: resets.length, on: type === "mdp" },
    { href: `${base}&type=vendeurs`, label: "Vendeurs", count: sellers.length, on: type === "vendeurs" },
    { href: `${base}&type=sans-compte`, label: "Sans compte", count: leads.length, on: type === "sans-compte" },
  ];
  return (
    <div>
      <div className="mb-4"><Pills items={items} /></div>
      {type === "mdp" ? <ResetMails list={resets} /> : type === "vendeurs" ? <ResetMails list={sellers} intro="E-mails aux vendeurs : nouvelle commande, alerte « stock bas », produit validé ou refusé (gardés 6 mois)." /> : type === "sans-compte" ? (leads.length ? <Leads leads={leads} /> : <p className="text-ink-soft">Aucun e-mail sans compte pour le moment.</p>) : <Messages list={messages} msg={msg} />}
    </div>
  );
}

function ResetMails({ list, intro = "E-mails « mot de passe oublié » envoyés par le site (gardés 6 mois)." }: { list: AdminMail[]; intro?: string }) {
  const failed = list.filter((m) => m.status === "failed").length;
  return (
    <div>
      <p className="mb-4 text-sm text-ink-soft">
        {intro} {failed > 0 ? <strong className="text-danger">{failed} en échec.</strong> : list.length ? "Aucun échec." : ""}
      </p>
      {!list.length ? <p className="text-ink-soft">Aucun e-mail envoyé pour le moment.</p> : (
        <ul className={`${card} divide-y divide-line px-4`}>
          {list.map((m) => {
            const st = MAIL_STATUS[m.status];
            return (
              <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere] text-sm" dir="ltr">{m.user_id ? <Link href={`/fr/admin?onglet=utilisateurs&id=${m.user_id}`} className="font-semibold underline underline-offset-4">{m.to_email}</Link> : <span className="font-semibold">{m.to_email}</span>}</span>
                <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${st.cls}`}>{st.label}</span>
                <span className="w-full text-xs text-muted">{when(m.created_at)}{m.error && <span dir="ltr"> · {m.error}</span>}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
