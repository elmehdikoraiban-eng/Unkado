
import Link from "@/components/Link";
import { usePathname, useRouter } from "@/lib/router";
import { useEffect, useRef, useState } from "react";
import { logoutAction } from "@/lib/actions";
import { Avatar } from "@/components/Avatar";
import { LOCALES, type Locale } from "@mamanona/shared";

const LANG: Record<Locale, string> = { fr: "FR", ar: "عربي", en: "EN" };

const L = {
  signIn: { fr: "Connexion", en: "Sign in", ar: "دخول" },
  dossiers: { fr: "Mes listes", en: "My lists", ar: "ليستة ديالي" },
  account: { fr: "Mon compte", en: "My account", ar: "حسابي" },
  language: { fr: "Langue", en: "Language", ar: "اللغة" },
  logout: { fr: "Se déconnecter", en: "Sign out", ar: "خروج" },
} as const;


/** Petites icônes au trait, même épaisseur partout. */
const ICONS = {
  list: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c0-3.3 3.6-6 8-6s8 2.7 8 6",
  plus: "M12 5v14M5 12h14",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z",
  logout: "M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10",
} as const;
function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className="size-[1.1rem] shrink-0 text-muted rtl:-scale-x-100">
      <path d={ICONS[name]} />
    </svg>
  );
}

type Me = { signedIn: false } | { signedIn: true; id: string; name: string; role: string; avatarUrl: string | null; latest: string | null };

/** « Connexion » si personne n'est connecté, sinon un menu avec l'avatar et le prénom. */
export function AccountLink({ locale, className }: { locale: Locale; className?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const load = () =>
      fetch("/api/auth/me", { cache: "no-store" })
        .then((r) => r.json())
        .then((d: Me) => setMe(d))
        .catch(() => setMe({ signedIn: document.cookie.split("; ").includes("mn_in=1") } as Me));
    load();
    setOpen(false);
    window.addEventListener("mn-auth", load);
    return () => window.removeEventListener("mn-auth", load);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  if (me === null) return <span className={`${className} inline-block size-9 animate-pulse rounded-full bg-sand`} aria-hidden="true" />;
  if (!me.signedIn || !("name" in me)) return <Link href={`/${locale}/connexion`} className={className}>{L.signIn[locale]}</Link>;

  const rest = (pathname ?? "").replace(/^\/(fr|ar|en)(?=\/|$)/, "");
  const first = me.name.split(/\s+/)[0];
  const item = "flex w-full items-center gap-3 px-4 py-2.5 text-start text-[0.95rem] text-ink hover:bg-sand";
  return (
    <div ref={box} className="relative" data-signed-in="">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" className="flex items-center gap-2 rounded-full py-1 pe-2 ps-1 hover:bg-sand">
        <Avatar name={me.name} url={me.avatarUrl} role={me.role} seed={me.id} className="size-9 text-xs" />
        <span className="hidden max-w-[8rem] truncate font-semibold text-ink sm:inline">{first}</span>
        <svg aria-hidden="true" viewBox="0 0 20 20" className={`size-4 text-muted transition ${open ? "rotate-180" : ""}`}><path fill="currentColor" d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4z" /></svg>
      </button>
      {open && (
        <div role="menu" className="absolute end-0 top-full z-40 mt-2 w-60 overflow-hidden rounded-2xl border border-line bg-surface py-2 shadow-lg">
          <p className="truncate px-4 pb-2 pt-1 text-sm text-muted">{me.name}</p>
          <Link role="menuitem" href={`/${locale}/moi`} className={item}><Icon name="list" />{L.dossiers[locale]}</Link>
          <Link role="menuitem" href={`/${locale}/compte`} className={item}><Icon name="user" />{L.account[locale]}</Link>
          <div className="my-1 border-t border-line" />
          <div className="px-4 py-2.5">
            <p className="flex items-center gap-3 text-[0.95rem] text-ink"><Icon name="globe" />{L.language[locale]}</p>
            <div className="mt-2 grid grid-cols-3 gap-1 rounded-[var(--radius-control)] bg-sand p-1">
              {LOCALES.map((l) => (
                <Link key={l} href={`/${l}${rest}`} hrefLang={l} lang={l} aria-current={l === locale ? "true" : undefined} className={`rounded-[var(--radius-small)] py-1.5 text-center text-sm font-semibold transition ${l === locale ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`}>
                  {LANG[l]}
                </Link>
              ))}
            </div>
          </div>
          <div className="my-1 border-t border-line" />
          <button role="menuitem" type="button" className={`${item} text-ink-soft`} onClick={async () => { await logoutAction(); setMe({ signedIn: false }); setOpen(false); router.push(`/${locale}`); router.refresh(); }}>
            <Icon name="logout" />{L.logout[locale]}
          </button>
        </div>
      )}
    </div>
  );
}
