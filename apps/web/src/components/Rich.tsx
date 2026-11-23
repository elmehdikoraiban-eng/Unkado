/**
 * Affiche un texte avec des passages en **gras** et des liens internes [texte](/fr/page), sans HTML brut.
 * Seuls les liens qui commencent par « / » (pages du site) deviennent des liens.
 */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(\/[^)\s]*\))/g);
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith("**") && p.endsWith("**")) return <strong key={i}>{p.slice(2, -2)}</strong>;
        const link = /^\[([^\]]+)\]\((\/[^)\s]*)\)$/.exec(p);
        if (link) return <a key={i} href={link[2]} className="font-semibold text-ink underline">{link[1]}</a>;
        return p;
      })}
    </>
  );
}
