"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n/locales";

const LABELS = {
  in: { fr: "Mes dossiers", en: "My folders", ar: "دوسياتي" },
  out: { fr: "Connexion", en: "Sign in", ar: "دخول" },
} as const;

/** « Connexion » si personne n'est connecté sur ce navigateur, sinon « Mes dossiers ». */
export function AccountLink({ locale, className }: { locale: Locale; className?: string }) {
  const pathname = usePathname();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  useEffect(() => {
    const check = () => setSignedIn(document.cookie.split("; ").some((c) => c === "mn_in=1"));
    check();
    // Le repère peut manquer (session plus ancienne) ou être périmé : on demande au serveur une fois.
    fetch("/api/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { signedIn: boolean }) => setSignedIn(d.signedIn))
      .catch(() => {});
    window.addEventListener("mn-auth", check);
    return () => window.removeEventListener("mn-auth", check);
  }, [pathname]);
  if (signedIn === null) return <span className={className}>{LABELS.in[locale]}</span>;
  return signedIn ? (
    <Link href={`/${locale}/moi`} className={className}>{LABELS.in[locale]}</Link>
  ) : (
    <Link href={`/${locale}/connexion`} className={className}>{LABELS.out[locale]}</Link>
  );
}
