"use client";

import { useRef, useState, useTransition } from "react";
import { avatarAction } from "@/app/dossier-actions";
import { compressImage } from "@/lib/compress";

/** Photo ronde de la personne, ou ses initiales si elle n'a pas mis de photo. */
export function Avatar({ name, url, className = "size-9 text-xs" }: { name: string; url: string | null; className?: string }) {
  const letters = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" className={`${className} shrink-0 rounded-full border-2 border-surface object-cover`} />
  ) : (
    <span aria-hidden="true" className={`${className} flex shrink-0 items-center justify-center rounded-full border-2 border-surface bg-blush-soft font-bold text-ink`}>{letters || "?"}</span>
  );
}

/** Choisir ou changer sa photo de profil (réduite à 320 px dans le navigateur). */
export function AvatarPicker({ name, url, label, removeLabel, onChange }: { name: string; url: string | null; label: string; removeLabel: string; onChange?: (url: string | null) => void }) {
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
        <Avatar name={name} url={current} className="size-20 text-xl" />
        <span className="absolute -bottom-1 -end-1 flex size-8 items-center justify-center rounded-full bg-ink text-sm text-white">📷</span>
        {pending && <span className="absolute inset-0 flex items-center justify-center rounded-full bg-white/70">…</span>}
      </button>
      <div className="grid gap-1 text-start">
        <button type="button" onClick={() => input.current?.click()} disabled={pending} className="text-sm font-semibold text-brand underline-offset-4 hover:underline">{label}</button>
        {current && <button type="button" onClick={() => send(null)} disabled={pending} className="text-sm text-muted underline-offset-4 hover:underline">{removeLabel}</button>}
        {error && <span className="text-xs font-semibold text-[#a63d2f]">⚠️</span>}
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
