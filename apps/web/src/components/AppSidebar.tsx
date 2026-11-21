
import { useVisibleOccasions } from "@/lib/occasions";
import { GuideTour } from "@/components/GuideTour";
import { Skel } from "@/components/Skel";
import Link from "@/components/Link";
import { usePathname, useRouter } from "@/lib/router";
import { useCallback, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { SearchDialog } from "@/components/SearchDialog";
import { logoutAction, pinDossierAction } from "@/lib/actions";
import { Avatar } from "@/components/Avatar";
import { Icon as UiIcon, type IconName } from "@/components/Icon";
import { Logo } from "@/components/Logo";
import { SOCIAL_LINKS } from "@/lib/site";
import { SocialIcon } from "@/components/SocialIcon";
import { CATEGORIES, occasionHref } from "@mamanona/shared";
import { LOCALES, type Locale } from "@mamanona/shared";
import type { DossierSummary } from "@mamanona/shared";
import { BRAND } from "@mamanona/shared";
import { v2 } from "@/lib/i18n/v2";
import { CartButton } from "@/components/Cart";
import { SALES } from "@mamanona/shared";

const LANG_NAME: Record<Locale, string> = { fr: "Français", ar: "العربية", en: "English" };

const L = {
  home: { fr: "Accueil", en: "Home", ar: "الرئيسية" },
  createList: { fr: "Créer une liste", en: "Create a list", ar: "صايبي ليستة" },
  products: { fr: "Produits", en: "Products", ar: "المنتوجات" },
  buyProduct: { fr: "Acheter pour moi", en: "Buy for myself", ar: "شري لراسي" },
  guides: { fr: "Guides", en: "Guides", ar: "النصائح" },
  pinned: { fr: "Épinglées", en: "Pinned", ar: "المثبّتة" },
  recents: { fr: "Récentes", en: "Recent", ar: "الأخيرة" },
  pin: { fr: "Épingler", en: "Pin", ar: "ثبّت" },
  unpin: { fr: "Retirer des épinglées", en: "Unpin", ar: "حيّد من المثبّتة" },
  account: { fr: "Mon compte", en: "My account", ar: "حسابي" },
  history: { fr: "Historique d'achats", en: "Purchase history", ar: "تاريخ المشتريات" },
  guide: { fr: "Revoir le guide", en: "Replay the tour", ar: "عاود شوف الدليل" },
  language: { fr: "Langue", en: "Language", ar: "اللغة" },
  logout: { fr: "Se déconnecter", en: "Sign out", ar: "خروج" },
  collapse: { fr: "Réduire la barre", en: "Collapse sidebar", ar: "صغّر الشريط" },
  expand: { fr: "Ouvrir la barre", en: "Expand sidebar", ar: "كبّر الشريط" },
  menu: { fr: "Menu", en: "Menu", ar: "القائمة" },
  search: { fr: "Rechercher", en: "Search", ar: "قلّب" },
  close: { fr: "Fermer", en: "Close", ar: "سدّ" },
  done: { fr: "Tout est offert", en: "All gifted", ar: "كلشي تهدى" },
  privacy: { fr: "Confidentialité", en: "Privacy", ar: "الخصوصية" },
  terms: { fr: "CGU", en: "Terms", ar: "الشروط" },
  about: { fr: "À propos", en: "About", ar: "علينا" },
  faq: { fr: "FAQ", en: "FAQ", ar: "الأسئلة" },
  legal: { fr: "Mentions légales", en: "Legal notice", ar: "المعلومات القانونية" },
  shipping: { fr: "Livraison", en: "Delivery", ar: "التوصيل" },
  howItWorks: { fr: "Comment ça marche", en: "How it works", ar: "كيفاش كيخدم" },
  contact: { fr: "Contact", en: "Contact", ar: "تواصل معانا" },
  press: { fr: "Presse", en: "Press", ar: "الصحافة" },
  supplierSpace: { fr: "Ma boutique", en: "My shop", ar: "المحل ديالي" },
  affiliateSpace: { fr: "Mon affiliation", en: "My affiliate space", ar: "الأفلييشن ديالي" },
  ideas: { fr: "Idées de cadeaux", en: "Gift ideas", ar: "أفكار ديال الهدايا" },
  suppliers: { fr: "Boutiques partenaires", en: "Partner shops", ar: "المحلات الشريكة" },
  affiliates: { fr: "Affiliation", en: "Affiliates", ar: "الأفلييشن" },
  login: { fr: "Se connecter", en: "Sign in", ar: "دخل للحساب" },
  signup: { fr: "S’inscrire", en: "Sign up", ar: "تسجّل" },
  showAll: { fr: "Afficher tout", en: "Show all", ar: "شوف كلشي" },
  guestNote: { fr: "Connecte-toi pour retrouver tes listes ici.", en: "Sign in to find your lists here.", ar: "دخل باش تلقى الليستات ديالك هنا." },
} as const;

/** Icônes au trait, même épaisseur que le reste du site. */
const ICONS = {
  plus: "M12 5v14M5 12h14",
  home: "M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  pen: "M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z",
  bag: "M16 10a4 4 0 0 1-8 0M3.103 6.034h17.794M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z",
  search: "M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM21 21l-4.3-4.3",
  book: "M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c0-3.3 3.6-6 8-6s8 2.7 8 6",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z",
  logout: "M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10",
  side: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 3v18",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6L6 18",
  pin: "M9 4h6l-1 5 3 3v2H7v-2l3-3zM12 14v6",
  chevron: "M7 10l5 5 5-5",
  more: "M4.8 12a1.2 1.2 0 1 0 2.4 0 1.2 1.2 0 1 0-2.4 0zM10.8 12a1.2 1.2 0 1 0 2.4 0 1.2 1.2 0 1 0-2.4 0zM16.8 12a1.2 1.2 0 1 0 2.4 0 1.2 1.2 0 1 0-2.4 0z",
} as const;

/** Nombre de listes récentes montrées dans la barre ; le reste est derrière « Afficher tout ». */
const SHOWN = 4;
function Icon({ name, className = "size-[1.05rem]" }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
      <path d={ICONS[name]} />
    </svg>
  );
}

type User = { id: string; name: string; role: string; avatarUrl: string | null; admin?: boolean; partner?: boolean; affiliate?: boolean };
/** Rubriques de l'admin : elles remplacent les listes et les guides dans la barre de gauche. */
export type AdminLink = { href: string; label: string; icon: IconName; on: boolean; count?: number };
type Props = { locale: Locale; user: User | null; loading?: boolean; lists: DossierSummary[]; active: "home" | "account" | "list" | "new" | "admin" | "guide" | "shop"; current?: string; startCollapsed: boolean; greeting: string; guides: GuideLink[]; adminNav?: AdminLink[]; back?: string };
type GuideLink = { slug: string; title: string };

/** Accueil : l'espace pour un compte, la page publique pour un visiteur. */
const homeOf = (locale: Locale, _user: User | null) => `/${locale}`;

const WIDE = "17rem";
const NARROW = "4.25rem";

export function AppSidebar({ locale, user, loading = false, lists, active, current, startCollapsed, greeting, guides, adminNav, back }: Props) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(startCollapsed);
  const [drawer, setDrawer] = useState(false);
  // Fermeture animée : le menu glisse vers le bord, puis disparaît.
  const [closing, setClosing] = useState(false);
  const closeDrawer = () => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return setDrawer(false);
    setClosing(true);
    window.setTimeout(() => { setDrawer(false); setClosing(false); }, 200);
  };

  useEffect(() => setDrawer(false), [pathname]);
  useEffect(() => {
    // Les barres fixes en bas de page se décalent de la largeur de la barre.
    const shell = document.querySelector<HTMLElement>("[data-app-shell]");
    shell?.style.setProperty("--side-w", collapsed ? NARROW : WIDE);
    // Barre fermée : la salutation revient en haut à gauche du contenu.
    if (shell) shell.dataset.side = collapsed ? "closed" : "open";
  }, [collapsed]);
  useEffect(() => {
    if (!drawer) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") closeDrawer(); };
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [drawer]);

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `mn_side=${next ? "0" : "1"}; path=/; max-age=31536000; samesite=lax`;
  };

  return (
    <>
      {/* Le guide part tout seul seulement pour qui a déjà créé sa liste : jamais chez une invitée en train d'offrir un cadeau. */}
      {user && !adminNav && !loading && <GuideTour locale={locale} auto={lists.some((d) => d.owner)} />}
      {/* Ordinateur : barre fixe à gauche, repliable. z-40 : ses menus (Langue…) passent au-dessus de la barre « à payer » du bas (z-30), sous les fenêtres (z-50). */}
      <aside
        style={{ width: collapsed ? NARROW : WIDE }}
        className="sticky top-0 z-40 hidden h-dvh shrink-0 border-e border-line bg-surface transition-[width] duration-200 lg:block"
      >
        <Panel locale={locale} user={user} loading={loading} lists={lists} active={active} current={current} greeting={greeting} guides={guides} adminNav={adminNav} collapsed={collapsed} onToggle={toggle} />
      </aside>

      {/* Mobile : petite barre en haut, la barre de gauche s'ouvre en tiroir. */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 bg-canvas/90 px-2 backdrop-blur pointer-events-none [&>*]:pointer-events-auto lg:hidden">
        <div className="flex min-w-0 items-center gap-1">
          <button type="button" data-tour="menu" onClick={() => setDrawer(true)} aria-label={L.menu[locale]} aria-expanded={drawer} className="flex size-10 items-center justify-center rounded-full text-ink hover:bg-sand">
            <Icon name="menu" className="size-6" />
          </button>
          {/* Mobile : « ← Retour » à la place du logo quand la page en a un (choix d'El Mehdi) ;
              sinon le logo, pour un visiteur comme pour une personne connectée (« Bonjour, prénom » reste dans le tiroir). */}
          {(() => {
            const brand = <Link href={homeOf(locale, user)} className="min-w-0">{loading ? <Skel className="h-5 w-32" /> : <Logo className="text-[1.45rem]" />}</Link>;
            return back ? <BackLink locale={locale} back={back} fallback={brand} /> : brand;
          })()}
        </div>
        {loading ? <Skel className="size-9 rounded-full" /> : user ? <span className="flex items-center gap-1">{SALES && <CartButton locale={locale} />}<AccountMenu locale={locale} user={user} active={active === "account"} /></span> : <LoginLink locale={locale} />}
      </div>
      {drawer && (
        <div className={`fixed inset-0 z-50 lg:hidden ${closing ? "drawer-closing" : ""}`} role="dialog" aria-modal="true" aria-label={L.menu[locale]}>
          <button type="button" aria-label={L.close[locale]} onClick={closeDrawer} className="drawer-backdrop absolute inset-0 bg-ink/30 backdrop-blur-[2px]" />
          <div className="drawer-panel absolute inset-y-0 start-0 w-[86%] max-w-[19rem] bg-surface shadow-2xl">
            <Panel locale={locale} user={user} loading={loading} lists={lists} active={active} current={current} greeting={greeting} guides={guides} adminNav={adminNav} collapsed={false} onClose={closeDrawer} touch />
          </div>
        </div>
      )}
    </>
  );
}

/** Trois lignes de liste en attente. */
function SkelRows({ collapsed }: { collapsed: boolean }) {
  return (
    <div aria-busy="true" className="grid gap-1.5">
      {collapsed
        ? [0, 1, 2].map((i) => <Skel key={i} className="mx-auto size-10 rounded-xl" />)
        : [0, 1, 2].map((i) => (
            <span key={i} className="flex items-center gap-3 px-3 py-1.5">
              <Skel className="size-7 shrink-0" />
              <Skel className={`h-3.5 ${["w-28", "w-36", "w-24"][i]}`} />
            </span>
          ))}
    </div>
  );
}

/** Le logo animé, pour un visiteur comme pour une personne connectée (choix d'El Mehdi, 2026-11-11 : plus de « Bonjour, prénom »). */
function Brand(_: { user: User | null; greeting: string }) {
  return <Logo className="text-[1.45rem]" />;
}

function Panel({ locale, user, loading = false, lists, active, current, greeting, guides, adminNav, collapsed, onToggle, onClose, touch = false }: Omit<Props, "startCollapsed"> & { collapsed: boolean; onToggle?: () => void; onClose?: () => void; touch?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const onHome = /^\/(fr|ar|en)\/?$/.test(pathname ?? "");
  // Une seule occasion ouverte dans l'admin : « Créer une liste » va droit au questionnaire ; l'accueil (logo) montre sa page d'introduction (El Mehdi, 2026-11-14).
  const occs = useVisibleOccasions();
  const single = occs.fresh && occs.list.length === 1 ? occasionHref(occs.list[0], locale) : null;
  const [pins, setPins] = useState(() => new Set(lists.filter((d) => d.pinned).map((d) => d.code)));
  const [, start] = useTransition();
  useEffect(() => setPins(new Set(lists.filter((d) => d.pinned).map((d) => d.code))), [lists]);

  const togglePin = (code: string) => {
    const pin = !pins.has(code);
    setPins((s) => { const n = new Set(s); if (pin) n.add(code); else n.delete(code); return n; });
    start(async () => { await pinDossierAction({ code, pin }); router.refresh(); });
  };

  // Recherche : bouton loupe en haut de la barre, ou Ctrl/⌘ + K.
  const [search, setSearch] = useState(false);
  const closeSearch = useCallback(() => setSearch(false), []);
  useEffect(() => {
    if (touch) return;
    const key = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearch(true); } };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [touch]);

  const pinned = lists.filter((d) => pins.has(d.code));
  const recents = lists.filter((d) => !pins.has(d.code));
  // Les 3 plus récentes, plus celle qu'on regarde si elle est plus loin.
  // Jamais plus de SHOWN listes : la liste ouverte prend la dernière place si elle est plus loin.
  const cur = recents.findIndex((d) => d.code === current);
  const shownRecents = cur >= SHOWN ? [...recents.slice(0, SHOWN - 1), recents[cur]] : recents.slice(0, SHOWN);

  return (
    <div className="flex h-full flex-col">
      <div className={`flex items-center pt-4 ${collapsed ? "flex-col gap-3 px-3" : "justify-between px-4"}`}>
        {!collapsed && <Link href={homeOf(locale, user)} className="min-w-0">{loading ? <Skel className="h-5 w-36" /> : <Brand user={user} greeting={greeting} />}</Link>}
        <span className={`flex items-center ${collapsed ? "flex-col gap-3" : "gap-0.5"}`}>
        {!collapsed && <SearchButton locale={locale} onOpen={() => setSearch(true)} />}
        {onToggle && (
          <button type="button" onClick={onToggle} title={collapsed ? L.expand[locale] : L.collapse[locale]} aria-label={collapsed ? L.expand[locale] : L.collapse[locale]} className="flex size-9 items-center justify-center rounded-lg text-ink hover:bg-sand">
            <Icon name="side" className="size-5 rtl:-scale-x-100" />
          </button>
        )}
        {collapsed && <SearchButton locale={locale} onOpen={() => setSearch(true)} />}
        {onClose && (
          <button type="button" onClick={onClose} aria-label={L.close[locale]} className="flex size-9 items-center justify-center rounded-lg text-ink hover:bg-sand">
            <Icon name="close" className="size-5" />
          </button>
        )}
        </span>
      </div>
      {search && <SearchDialog locale={locale} lists={lists} guides={guides} onClose={closeSearch} />}

      {/* Dans l'admin, la barre ne montre que les rubriques de l'admin. */}
      {!adminNav && <nav className={`mt-4 grid gap-0.5 ${collapsed ? "justify-items-center px-3" : "px-2.5"}`}>
        {/* Comme la barre de ChatGPT (choix d'El Mehdi) : icône fine noire, texte noir, fond gris sur la page ouverte. */}
        {[
          // Plus de « Nouvelle liste » (choix d'El Mehdi, 2026-11-11) : on crée sa liste depuis l'accueil, en choisissant un sujet.
          // Deux verbes, les deux choses qu'on fait sur le site (choix d'El Mehdi, 2026-11-11). Le logo en haut ramène à l'accueil.
          { href: single ?? `/${locale}`, label: L.createList[locale], icon: "plus" as const, on: single ? pathname === single : onHome, tour: "new" },
          // MVP sans vente (2026-11-20) : La boutique est cachée.
          ...(SALES ? [{ href: `/${locale}/acheter`, label: L.buyProduct[locale], icon: "bag" as const, on: active === "shop", tour: "shop" }]
            // Catalogue des boutiques marocaines (2026-11-21) : chercher un vrai produit et l'ajouter à sa liste.
            : [{ href: `/${locale}/produits`, label: L.products[locale], icon: "bag" as const, on: pathname.startsWith(`/${locale}/produits`), tour: "products" }]),
        ].map((a) => {
          // Style ChatGPT : icônes au trait, noires, un peu plus grandes ; seul le fond gris marque la page ouverte.
          const ic = "size-5 shrink-0 text-ink";
          return (
          <Link key={a.href} href={a.href} data-tour={a.tour} title={collapsed ? a.label : undefined} aria-label={collapsed ? a.label : undefined} aria-current={a.on ? "page" : undefined}
            className={`flex items-center rounded-xl transition ${a.on ? "bg-sand" : "hover:bg-sand/70"} ${collapsed ? "mx-auto size-10 justify-center" : "gap-3 px-3 py-2"}`}>
            <Icon name={a.icon} className={ic} />
            {!collapsed && <span className={`min-w-0 flex-1 truncate text-[0.95rem] text-ink ${a.on ? "font-medium" : ""}`}>{a.label}</span>}
          </Link>
          );
        })}
      </nav>}

      <div className={`mt-5 min-h-0 flex-1 overflow-y-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${collapsed ? "px-3" : "px-2.5"}`}>
        {adminNav ? (
          <>
            {/* Retour rapide au site depuis l'admin. */}
            <Link href={`/${locale}`} title={collapsed ? L.home[locale] : undefined} aria-label={collapsed ? L.home[locale] : undefined}
              className={`mb-3 flex items-center rounded-xl transition hover:bg-sand/70 ${collapsed ? "mx-auto size-10 justify-center" : "gap-3 px-3 py-2"}`}>
              <Icon name="home" className="size-[1.05rem] shrink-0 text-muted" />
              {!collapsed && <span className="min-w-0 flex-1 truncate text-[0.95rem] text-ink-soft">{L.home[locale]}</span>}
            </Link>
            <Section title="Admin" collapsed={collapsed} />
            {adminNav.map((a) => (
              <Link key={a.href} href={a.href} title={collapsed ? a.label : undefined} aria-label={collapsed ? a.label : undefined} aria-current={a.on ? "page" : undefined}
                className={`relative mb-0.5 flex items-center rounded-xl transition ${a.on ? "bg-sand" : "hover:bg-sand/70"} ${collapsed ? "mx-auto size-10 justify-center" : "gap-3 px-3 py-2"}`}>
                <UiIcon name={a.icon} className={`size-[1.05rem] shrink-0 ${a.on ? "text-ink" : "text-muted"}`} />
                {!collapsed && <span className={`min-w-0 flex-1 truncate text-[0.95rem] ${a.on ? "font-semibold text-ink" : "text-ink-soft"}`}>{a.label}</span>}
                {!!a.count && (
                  <span className={`inline-flex min-w-5 items-center justify-center rounded-full bg-blush px-1.5 text-[0.7rem] font-bold leading-5 text-white ${collapsed ? "absolute -end-1 -top-1" : ""}`}>{a.count}</span>
                )}
              </Link>
            ))}
          </>
        ) : <>
        {loading && <SkelRows collapsed={collapsed} />}
        {pinned.length > 0 && <Section title={L.pinned[locale]} collapsed={collapsed} />}
        {pinned.map((d) => <Row key={d.code} d={d} locale={locale} on={d.code === current} pinned collapsed={collapsed} touch={touch} onPin={() => togglePin(d.code)} />)}
        {recents.length > 0 && <Section title={L.recents[locale]} collapsed={collapsed} spaced={pinned.length > 0} />}
        {shownRecents.map((d) => <Row key={d.code} d={d} locale={locale} on={d.code === current} pinned={false} collapsed={collapsed} touch={touch} onPin={() => togglePin(d.code)} />)}
        {recents.length > shownRecents.length && <ShowAll href={`/${locale}/moi`} locale={locale} collapsed={collapsed} on={pathname === `/${locale}/moi`} />}
        {!user && !loading && !collapsed && <p className="px-3 text-sm text-muted">{L.guestNote[locale]}</p>}
        </>}
      </div>
      {!collapsed && !adminNav && <MiniFooter locale={locale} />}
    </div>
  );
}

/** Loupe en haut de la barre : ouvre la recherche. */
function SearchButton({ locale, onOpen }: { locale: Locale; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} title={L.search[locale]} aria-label={L.search[locale]} className="flex size-9 items-center justify-center rounded-lg text-ink hover:bg-sand">
      <Icon name="search" className="size-5" />
    </button>
  );
}

/** « Afficher tout » : mène à la page qui montre toutes les listes, ou tous les guides. */
function ShowAll({ href, locale, collapsed, on }: { href: string; locale: Locale; collapsed: boolean; on: boolean }) {
  return collapsed ? (
    <Link href={href} title={L.showAll[locale]} aria-label={L.showAll[locale]} aria-current={on ? "page" : undefined} className={`mx-auto mb-1 flex size-10 items-center justify-center rounded-xl text-muted transition hover:text-ink ${on ? "bg-sand" : "hover:bg-sand/70"}`}>
      <Icon name="more" className="size-5" />
    </Link>
  ) : (
    <Link href={href} aria-current={on ? "page" : undefined} className={`mb-0.5 flex items-center gap-3 rounded-xl py-1.5 pe-3 ps-3 text-[0.95rem] text-muted transition hover:text-ink ${on ? "bg-sand font-semibold text-ink" : "hover:bg-sand/70"}`}>
      <span className="flex size-7 shrink-0 items-center justify-center"><Icon name="more" className="size-5" /></span>
      {L.showAll[locale]}
    </Link>
  );
}

function Section({ title, collapsed, spaced = false }: { title: string; collapsed: boolean; spaced?: boolean }) {
  if (collapsed) return <div className={`mx-auto my-2 h-px w-6 bg-line ${spaced ? "mt-3" : ""}`} />;
  return <p className={`px-3 pb-1 text-xs font-semibold text-muted ${spaced ? "mt-4" : ""}`}>{title}</p>;
}

function Row({ d, locale, on, pinned, collapsed, touch, onPin }: { d: DossierSummary; locale: Locale; on: boolean; pinned: boolean; collapsed: boolean; touch: boolean; onPin: () => void }) {
  const cat = CATEGORIES.find((c) => d.topics.includes(c.id));
  const name = d.babyName.charAt(0).toLocaleUpperCase(locale) + d.babyName.slice(1);
  const done = d.status !== "open" || (d.total > 0 && d.paid >= d.total);
  const icon = cat ? (
    <img src={`/illus/${cat.id}.webp`} alt="" width={28} height={28} className="size-7 shrink-0" />
  ) : <span aria-hidden="true" className="w-7 shrink-0 text-center">🍼</span>;

  if (collapsed) {
    return (
      <Link href={`/${locale}/d/${d.code}`} title={name} aria-label={name} aria-current={on ? "page" : undefined} className={`mx-auto mb-1 flex size-10 items-center justify-center rounded-xl transition ${on ? "bg-sand" : "hover:bg-sand/70"}`}>
        {icon}
      </Link>
    );
  }
  return (
    <div className={`group relative mb-0.5 flex items-center rounded-xl transition ${on ? "bg-sand" : "hover:bg-sand/70"}`}>
      <Link href={`/${locale}/d/${d.code}`} aria-current={on ? "page" : undefined} className="flex min-w-0 flex-1 items-center gap-3 py-1.5 pe-9 ps-3">
        {icon}
        <span className={`min-w-0 flex-1 truncate text-[0.95rem] ${on ? "font-semibold text-ink" : "text-ink-soft"}`}>
          {d.owner && <span aria-hidden="true" className="me-1 text-[0.8rem] text-star">★</span>}{name}
        </span>
        <span className="shrink-0 text-[0.7rem] font-semibold text-muted" dir="ltr">{done ? <IconCheck /> : d.pot ? `${d.total ? Math.floor((d.paid / d.total) * 100) : 0} %` : `${d.paid}/${d.total}`}</span>
      </Link>
      <button
        type="button"
        onClick={onPin}
        title={pinned ? L.unpin[locale] : L.pin[locale]}
        aria-label={`${pinned ? L.unpin[locale] : L.pin[locale]} : ${name}`}
        aria-pressed={pinned}
        className={`absolute end-1 flex size-7 items-center justify-center rounded-lg hover:bg-surface ${pinned ? "text-pistache" : "text-muted"} ${pinned || touch ? "" : "opacity-0 focus-visible:opacity-100 group-hover:opacity-100"}`}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill={pinned ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className="size-4"><path d={ICONS.pin} /></svg>
      </button>
    </div>
  );
}

/** Barre du haut sur ordinateur : Accueil, Guides et le menu avatar, à droite. */
/**
 * « ← Retour » dans la barre du haut : sur ordinateur à la place de l'heure ou du titre, sur mobile à la place du logo.
 * `fallback` : ce qu'on montre quand il n'y a pas de retour possible (première étape du quiz).
 * `back` : une adresse, ou « event » pour une page qui gère elle-même le retour (le quiz revient d'une étape).
 */
function BackLink({ locale, back, fallback = null }: { locale: Locale; back: string; fallback?: ReactNode }) {
  const [enabled, setEnabled] = useState(true);
  // Une seule occasion visible : l'accueil renvoie dedans, donc « Retour » vers l'accueil ne mènerait nulle part.
  const occs = useVisibleOccasions();
  useEffect(() => {
    if (back !== "event") return;
    const on = (e: Event) => setEnabled((e as CustomEvent<boolean>).detail);
    window.addEventListener("mn:back-state", on);
    window.dispatchEvent(new Event("mn:back-ask"));
    return () => window.removeEventListener("mn:back-state", on);
  }, [back]);
  const cls = "-ms-2 flex items-center gap-1.5 rounded-[var(--radius-control)] px-2 py-1 text-[0.95rem] font-semibold text-muted transition-colors hover:bg-sand hover:text-ink";
  const inner = <><span aria-hidden="true" className="inline-block rtl:rotate-180">←</span>{v2(locale).back}</>;
  if (back !== "event") return back === `/${locale}` && occs.list.length === 1 ? <>{fallback}</> : <Link href={back} className={cls}>{inner}</Link>;
  if (!enabled) return <>{fallback}</>;
  return <button type="button" onClick={() => window.dispatchEvent(new Event("mn:back"))} className={cls}>{inner}</button>;
}

export function TopBar({ locale, user, loading = false, active, title, greeting, back }: { locale: Locale; user: User | null; loading?: boolean; active: Props["active"]; title?: string; greeting: string; back?: string }) {
  // Fond comme sur mobile, seulement quand la page défile sous la barre ; transparente sinon.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const check = () => setScrolled(window.scrollY > 0);
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, []);
  return (
    <div className={`sticky top-0 z-30 hidden h-16 items-center gap-1 px-6 transition-colors pointer-events-none [&>*]:pointer-events-auto lg:flex ${scrolled ? "bg-canvas/90 backdrop-blur" : ""}`}>
      <div className="me-auto flex min-w-0 items-center gap-4 truncate">
        <Link href={homeOf(locale, user)} className="hidden min-w-0 group-data-[side=closed]/shell:block">{loading ? <Skel className="h-5 w-36" /> : <Brand user={user} greeting={greeting} />}</Link>
        {/* L'heure du Maroc : seule quand la barre est ouverte, à côté de la salutation quand elle est fermée. */}
        {/* Sur une page avec un titre (ex. Mon compte), le titre prend la place de l'heure, même style. */}
        {back ? (
          <BackLink locale={locale} back={back} />
        ) : title ? (
          <span className="flex items-center gap-1.5 text-[0.95rem] text-muted">{active === "admin" ? <UiIcon name="settings" className="size-4" /> : active === "shop" ? <UiIcon name="bag" className="size-4" /> : <Icon name={active === "account" ? "user" : active === "new" ? "plus" : active === "guide" ? "book" : "home"} className="size-4" />}{title}</span>
        ) : null}
      </div>
      {loading ? (
        <Skel className="ms-3 size-9 rounded-full" />
      ) : user ? (
        <span className="ms-3 flex items-center gap-1.5">{SALES && <CartButton locale={locale} />}<AccountMenu locale={locale} user={user} active={active === "account"} /></span>
      ) : (
        <>
          <LoginLink locale={locale} />
        </>
      )}
    </div>
  );
}

/** Mini pied de page, tout en bas de la barre de gauche. */
function MiniFooter({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const rest = (pathname ?? "").replace(/^\/(fr|ar|en)(?=\/|$)/, "");
  return (
    <div className="px-5 pb-4 pt-2 text-xs text-muted">
      <p className="-ms-1 mb-5 flex items-center gap-2">
        {SOCIAL_LINKS.map((s) => (
          <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} title={s.label} className="inline-flex size-6 items-center justify-center transition-colors hover:text-ink">
            <SocialIcon name={s.name} className="size-5" />
          </a>
        ))}
      </p>
      {/* Une ligne par thème : aide, la plateforme, légal, partenaires. */}
      <LinkRow locale={locale} links={SALES ? [["comment-ca-marche", L.howItWorks], ["livraison-paiement", L.shipping], ["faq", L.faq]] : [["comment-ca-marche", L.howItWorks], ["faq", L.faq]]} />
      <LinkRow locale={locale} links={[["a-propos", L.about], ["guides", L.guides], ["idees-cadeaux", L.ideas], ["contact", L.contact], ["presse", L.press]]} extra={<span className="inline-flex items-center before:inline-block before:w-[1.05rem] before:text-center before:content-['·']"><LangButton locale={locale} rest={rest} /></span>} />
      <LinkRow locale={locale} links={[["cgu", L.terms], ["confidentialite", L.privacy], ["mentions-legales", L.legal]]} />
      <LinkRow locale={locale} links={[["fournisseur", L.suppliers], ["affiliation", L.affiliates]]} />
      <div className="mt-1 flex items-center gap-1.5">
        <span>© {new Date().getFullYear()} {BRAND}</span>
        <span aria-hidden="true">·</span>
        <span dir="ltr">Made in <span className="font-semibold text-[#c1272d]">Morocco</span></span>
      </div>
    </div>
  );
}

/**
 * Une ligne de liens séparés par « · ». Chaque lien porte son point devant, et celui qui tombe
 * en début de ligne est masqué : la ligne peut se couper proprement.
 */
function LinkRow({ locale, links, extra }: { locale: Locale; links: (readonly [string, Record<Locale, string>])[]; extra?: ReactNode }) {
  // min-h-6 : chaque lien fait au moins 24 px de haut, la taille minimale d'une zone à toucher (WCAG 2.2).
  const cls = "inline-flex min-h-6 items-center before:inline-block before:w-[1.05rem] before:text-center before:content-['·'] hover:text-ink hover:underline";
  return (
    <div className="overflow-x-clip overflow-y-visible">
      <div className="-ms-[1.05rem] flex flex-wrap items-center">
        {links.map(([slug, label]) => (
          <Link key={slug} href={`/${locale}/${slug}`} data-tour={slug === "idees-cadeaux" ? "ideas" : undefined} className={cls}>{label[locale]}</Link>
        ))}
        {extra}
      </div>
    </div>
  );
}

/** Un bouton « Langue » : au clic, les trois langues en entier, au-dessus du bouton. */
function LangButton({ locale, rest }: { locale: Locale; rest: string }) {
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState<{ x: number; bottom: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  // Le menu est en position fixe, posé au-dessus du bouton : la ligne de liens coupe ce qui dépasse (overflow-x-clip),
  // il ne doit donc pas être dedans. Il reste dans la barre de gauche (12 px du bord), même quand le bouton est au milieu de la ligne.
  const toggle = () => {
    const r = box.current?.getBoundingClientRect();
    const bar = box.current?.closest("aside, [role=dialog]")?.getBoundingClientRect();
    if (r) {
      const rtl = document.documentElement.dir === "rtl";
      const w = 192, min = (bar?.left ?? 0) + 12, max = (bar?.right ?? window.innerWidth) - 12 - w;
      const x = Math.min(Math.max(rtl ? r.right - w : r.left - 6, min), Math.max(min, max));
      setAt({ x, bottom: window.innerHeight - r.top + 8 });
    }
    setOpen((o) => !o);
  };
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={toggle} aria-expanded={open} aria-haspopup="menu" className={`-ms-1.5 flex items-center gap-1.5 rounded-md px-1.5 py-0.5 transition ${open ? "bg-sand text-ink" : "hover:bg-sand/70 hover:text-ink"}`}>
        <Icon name="globe" className="size-3.5" />{L.language[locale]}
        <Icon name="chevron" className={`size-3 transition ${open ? "" : "rotate-180"}`} />
      </button>
      {open && (
        <div role="menu" style={at ? { left: at.x, bottom: at.bottom } : undefined} className="fixed z-50 w-48 overflow-hidden rounded-xl border border-line bg-surface py-1.5 shadow-lg">
          {LOCALES.map((l) => (
            <Link key={l} role="menuitem" href={`/${l}${rest}`} hrefLang={l} lang={l} aria-current={l === locale ? "true" : undefined} className="flex items-center justify-between px-4 py-2 text-[0.95rem] text-ink hover:bg-sand">
              {LANG_NAME[l]}
              {l === locale && <UiIcon name="check" className="size-4 text-pistache" />}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function LoginLink({ locale }: { locale: Locale }) {
  // « S'inscrire » en simple texte, sans cadre, à côté du bouton « Se connecter ».
  return (
    <span className="flex items-center gap-1 sm:gap-2">
      <Link href={`/${locale}/moi`} className="hidden whitespace-nowrap rounded-[var(--radius-control)] px-2 py-2 text-[0.95rem] font-semibold text-ink hover:bg-sand/70 sm:inline sm:px-3">{L.signup[locale]}</Link>
      {loginBtn(locale)}
    </span>
  );
}
function loginBtn(locale: Locale) {
  return <Link href={`/${locale}/connexion`} className="btn btn-primary whitespace-nowrap !px-3.5 !py-2 text-[0.9rem] sm:!px-5 sm:text-[0.95rem]">{L.login[locale]}</Link>;
}

function AccountMenu({ locale, user, active }: { locale: Locale; user: User; active: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  const first = user.name.split(/\s+/)[0];
  const item = "flex w-full items-center gap-3 px-4 py-2.5 text-start text-[0.95rem] text-ink hover:bg-sand";
  return (
    <div ref={box} className="relative">
      <button type="button" data-tour="account" aria-label={L.account[locale]} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" className={`flex items-center gap-2 rounded-full py-1 pe-2 ps-1 transition ${open || active ? "bg-sand" : "hover:bg-sand/70"}`}>
        <Avatar name={user.name} url={user.avatarUrl} role={user.role} seed={user.id} className="size-9 text-xs" />
        <span className="hidden max-w-[8rem] truncate font-semibold text-ink lg:inline">{first}</span>
        <Icon name="chevron" className={`size-4 text-muted transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div role="menu" className="absolute end-0 top-full z-40 mt-2 w-60 overflow-hidden rounded-2xl border border-line bg-surface py-2 shadow-lg">
          <p className="truncate px-4 pb-2 pt-1 text-sm text-muted">{user.name}</p>
          <Link role="menuitem" href={`/${locale}/compte`} className={item}><Icon name="user" className="size-[1.1rem] text-muted" />{L.account[locale]}</Link>
          {SALES && <Link role="menuitem" href={`/${locale}/achats`} className={item}><UiIcon name="bag" className="size-[1.1rem] text-muted" />{L.history[locale]}</Link>}
          {/* Espaces partenaires : visibles dès que la personne les a ouverts. */}
          {user.partner && <Link role="menuitem" href="/fr/fournisseur" className={item}><UiIcon name="box" className="size-[1.1rem] text-muted" />{L.supplierSpace[locale]}</Link>}
          {user.affiliate && <Link role="menuitem" href="/fr/affiliation" className={item}><UiIcon name="chart" className="size-[1.1rem] text-muted" />{L.affiliateSpace[locale]}</Link>}
          {user.admin && <Link role="menuitem" href="/fr/admin" className={item}><UiIcon name="settings" className="size-[1.1rem] text-muted" />Admin</Link>}
          <button role="menuitem" type="button" className={item} onClick={() => { setOpen(false); window.dispatchEvent(new Event("mn:guide")); }}>
            <UiIcon name="chat" className="size-[1.1rem] text-muted" />{L.guide[locale]}
          </button>
          <div className="my-1 border-t border-line" />
          <button role="menuitem" type="button" className={`${item} text-ink-soft`} onClick={async () => { await logoutAction(); setOpen(false); router.push(`/${locale}`); }}>
            <Icon name="logout" className="size-[1.1rem] text-muted rtl:-scale-x-100" />{L.logout[locale]}
          </button>
        </div>
      )}
    </div>
  );
}

function IconCheck() {
  return <UiIcon name="check" className="size-4 text-pistache" />;
}
