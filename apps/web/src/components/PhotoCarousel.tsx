import { useRef, useState } from "react";

/** Photos d'un produit qu'on fait défiler du doigt (ou avec les flèches), avec des points pour savoir où on est. */
export function PhotoCarousel({ photos, className }: { photos: string[]; className: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const n = (i + photos.length) % photos.length;
    el.scrollTo({ left: n * el.clientWidth * (document.dir === "rtl" ? -1 : 1), behavior: "smooth" });
  };
  const arrow = "absolute top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-surface/90 text-lg font-semibold text-ink shadow hover:bg-surface";
  return (
    <div className="relative">
      <div
        ref={track}
        onScroll={(e) => setIndex(Math.round(Math.abs(e.currentTarget.scrollLeft) / e.currentTarget.clientWidth))}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((src, i) => (
          <img key={src} src={src} alt="" loading={i ? "lazy" : undefined} className={`${className} shrink-0 snap-center object-contain`} />
        ))}
      </div>
      <button type="button" aria-label="‹" onClick={() => go(index - 1)} className={`${arrow} start-2`}><span className="rtl:rotate-180">‹</span></button>
      <button type="button" aria-label="›" onClick={() => go(index + 1)} className={`${arrow} end-2`}><span className="rtl:rotate-180">›</span></button>
      <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5">
        {photos.map((src, i) => (
          <button key={src} type="button" aria-label={`${i + 1} / ${photos.length}`} onClick={() => go(i)} className={`size-2 rounded-full transition ${i === index ? "bg-pistache" : "bg-ink/25"}`} />
        ))}
      </div>
    </div>
  );
}
