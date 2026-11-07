"use client";

import { useRef, useState, useTransition } from "react";
import { productPhotoAction } from "@/app/admin-actions";
import { compressImage } from "@/lib/compress";

/** Photo d'un produit dans l'admin : on choisit une image, elle est réduite puis enregistrée tout de suite. */
export function AdminPhoto({ id, url, emoji }: { id: string; url: string | null; emoji: string }) {
  const [current, setCurrent] = useState(url);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  function send(photo: string | null) {
    setError(false);
    start(async () => {
      const res = await productPhotoAction({ id, photo }).catch(() => ({ ok: false as const }));
      if (res.ok) setCurrent(res.url ?? null);
      else setError(true);
    });
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={pending}
        title={current ? "Changer la photo" : "Ajouter une photo"}
        className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-line-strong bg-sand text-xs font-semibold text-muted hover:border-brand"
      >
        {current ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={current} alt="" className="size-full object-cover" />
        ) : (
          <span className="text-center leading-tight">📷<br />Photo</span>
        )}
        {pending && <span className="absolute inset-0 flex items-center justify-center bg-white/70">…</span>}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) send(await compressImage(file, 1000, 0.8));
        }}
      />
      {current && !pending && (
        <button type="button" onClick={() => send(null)} className="text-xs text-muted underline-offset-4 hover:underline">Retirer</button>
      )}
      {error && <span className="text-xs font-semibold text-[#a63d2f]">Échec, réessaie</span>}
      <span className="sr-only">{emoji}</span>
    </div>
  );
}
