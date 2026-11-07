"use client";

import { useRef, useState, useTransition } from "react";
import { avatarAction } from "@/app/dossier-actions";
import { compressImage } from "@/lib/compress";

/** Photo ronde de la personne, ou ses initiales si elle n'a pas mis de photo. */
/** Illustration par type de compte, utilisée tant que la personne n'a pas mis sa photo. */
/** Le compte « femme » ou « homme » (sans rôle de liste) prend les avatars de tante ou d'oncle. */
const ALIAS: Record<string, string> = { femme: "tante", homme: "oncle" };
const ROLE_IMAGES = new Set(["maman", "papa", "grand-mere", "grand-pere", "tante", "oncle", "soeur", "frere", "cousine", "cousin", "amie", "autre"]);
/** 10 illustrations par rôle : chaque compte reçoit toujours la même, choisie d'après son identifiant. */
export const roleImage = (role?: string | null, seed?: string | null) => {
  if (role && ALIAS[role]) role = ALIAS[role];
  if (!role || !ROLE_IMAGES.has(role)) return null;
  if (!seed) return `/avatars/${role}-1.webp`;
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `/avatars/${role}-${(h % 10) + 1}.webp`;
};

/** Avatar, avec une petite étoile quand la personne a créé la liste. */
export function Avatar({ star, starLabel, ...rest }: { name: string; url: string | null; role?: string | null; seed?: string | null; className?: string; star?: boolean; starLabel?: string }) {
  if (!star) return <AvatarImage {...rest} />;
  const big = /size-(1[6-9]|2\d)/.test(rest.className ?? "");
  return (
    <span className="relative inline-flex shrink-0" title={starLabel}>
      <AvatarImage {...rest} />
      <span aria-label={starLabel} role="img" className={`absolute -end-1 -top-1 flex items-center justify-center rounded-full bg-star text-white shadow ring-2 ring-surface ${big ? "size-7 text-sm" : "size-4 text-[0.55rem]"}`}>★</span>
    </span>
  );
}

function AvatarImage({ name, url, role, seed, className = "size-9 text-xs" }: { name: string; url: string | null; role?: string | null; seed?: string | null; className?: string }) {
  url = url ?? roleImage(role, seed);
  const letters = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" className={`${className} shrink-0 rounded-full border-2 border-surface object-cover`} />
  ) : (
    <span aria-hidden="true" className={`${className} flex shrink-0 items-center justify-center rounded-full border-2 border-surface bg-blush-soft font-bold text-ink`}>{letters || "?"}</span>
  );
}

/** Choisir ou changer sa photo de profil (réduite à 320 px dans le navigateur). */
export function AvatarPicker({ name, url, role, seed, label, removeLabel, onChange }: { name: string; url: string | null; role?: string | null; seed?: string | null; label: string; removeLabel: string; onChange?: (url: string | null) => void }) {
  const [current, setCurrent] = useState(url);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  function send(photo: string | null) {
    setError(false);
    start(async () => {
      const res = await avatarAction({ photo }).catch(() => ({ ok: false as const }));
      if (res.ok) {
        setCurrent(res.url);
        onChange?.(res.url);
      } else setError(true);
    });
  }
  return (
    <div className="flex items-center gap-4">
      <button type="button" onClick={() => input.current?.click()} disabled={pending} className="relative rounded-full" aria-label={label}>
        <Avatar name={name} url={current} role={role} seed={seed} className="size-20 text-xl" />
        <span className="absolute -bottom-1 -end-1 flex size-8 items-center justify-center rounded-full bg-ink text-sm text-white">📷</span>
        {pending && <span className="absolute inset-0 flex items-center justify-center rounded-full bg-white/70">…</span>}
      </button>
      <div className="grid gap-1 text-start">
        <button type="button" onClick={() => input.current?.click()} disabled={pending} className="text-sm font-semibold text-brand underline-offset-4 hover:underline">{label}</button>
        {current && <button type="button" onClick={() => send(null)} disabled={pending} className="text-sm text-muted underline-offset-4 hover:underline">{removeLabel}</button>}
        {error && <span className="text-xs font-semibold text-danger">⚠️</span>}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) send(await compressImage(file, 320, 0.8));
        }}
      />
    </div>
  );
}
