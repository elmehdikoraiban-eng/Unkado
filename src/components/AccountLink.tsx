"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { logoutAction } from "@/app/dossier-actions";
import { Avatar } from "@/components/Avatar";
import type { Locale } from "@/lib/i18n/locales";

const L = {
  signIn: { fr: "Connexion", en: "Sign in", ar: "دخول" },
  dossiers: { fr: "Mes dossiers", en: "My folders", ar: "دوسياتي" },
  account: { fr: "Mon compte", en: "My account", ar: "حسابي" },
  create: { fr: "Créer une nouvelle liste", en: "Create a new list", ar: "صاوب لائحة جديدة" },
  logout: { fr: "Se déconnecter", en: "Sign out", ar: "خروج" },
} as const;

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
      fetch("/api/me", { cache: "no-store" })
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

  if (me === null) return <span className={`${className} inline-block h-9 w-9`} aria-hidden="true" />;
  if (!me.signedIn || !("name" in me)) return <Link href={`/${locale}/connexion`} className={className}>{L.signIn[locale]}</Link>;

  const first = me.name.split(/\s+/)[0];
  const item = "block w-full px-4 py-2.5 text-start text-[0.95rem] text-ink hover:bg-sand";
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" className="flex items-center gap-2 rounded-full py-1 pe-2 ps-1 hover:bg-sand">
        <Avatar name={me.name} url={me.avatarUrl} role={me.role} seed={me.id} className="size-9 text-xs" />
        <span className="hidden max-w-[8rem] truncate font-semibold text-ink sm:inline">{first}</span>
        <svg aria-hidden="true" viewBox="0 0 20 20" className={`size-4 text-muted transition ${open ? "rotate-180" : ""}`}><path fill="currentColor" d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4z" /></svg>
      </button>
      {open && (
        <div role="menu" className="absolute end-0 top-full z-40 mt-2 w-60 overflow-hidden rounded-2xl border border-line bg-surface py-2 shadow-lg">
          <p className="truncate px-4 pb-2 pt-1 text-sm text-muted">{me.name}</p>
          <Link role="menuitem" href={me.latest ? `/${locale}/d/${me.latest}` : `/${locale}/quiz`} className={item}>📁 {L.dossiers[locale]}</Link>
          <Link role="menuitem" href={`/${locale}/compte`} className={item}>👤 {L.account[locale]}</Link>
          <Link role="menuitem" href={`/${locale}/quiz`} className={item}>➕ {L.create[locale]}</Link>
          <div className="my-1 border-t border-line" />
          <button role="menuitem" type="button" className={`${item} text-ink-soft`} onClick={async () => { await logoutAction(); setMe({ signedIn: false }); setOpen(false); router.push(`/${locale}`); router.refresh(); }}>
            ↩ {L.logout[locale]}
          </button>
        </div>
      )}
    </div>
  );
}
