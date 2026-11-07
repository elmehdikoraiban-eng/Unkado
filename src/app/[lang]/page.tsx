import Link from "next/link";
import { notFound } from "next/navigation";
import { CATEGORIES } from "@/lib/catalog";
import { isLocale } from "@/lib/i18n/locales";
import { messages } from "@/lib/i18n/messages";

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = messages(lang);
  const steps = [
    { n: "1", title: t.how1Title, text: t.how1Text },
    { n: "2", title: t.how2Title, text: t.how2Text },
    { n: "3", title: t.how3Title, text: t.how3Text },
  ];
  const features = [t.feat1, t.feat2, t.feat3, t.feat4, t.feat5, t.feat6];
  return (
    <>
      <section className="bg-gradient-to-b from-blush-soft to-canvas">
        <div className="mx-auto max-w-5xl px-4 pb-14 pt-12 sm:pt-20">
          <p className="text-sm font-semibold text-brand">{t.heroKicker}</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">{t.heroTitle}</h1>
          <p className="mt-5 max-w-2xl text-lg text-ink-soft">{t.heroText}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`/${lang}/quiz`} className="rounded-full bg-brand px-6 py-3.5 text-base font-bold text-white shadow-sm hover:bg-brand-strong">
              {t.heroCta}
            </Link>
            <Link href={`/${lang}/guides`} className="rounded-full border border-line-strong bg-surface px-6 py-3.5 text-base font-bold text-ink hover:border-brand">
              {t.heroSecondary}
            </Link>
          </div>
          <ul className="mt-10 flex flex-wrap gap-2" aria-label={t.listTitle}>
            {CATEGORIES.map((c) => (
              <li key={c.id} className="rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-ink-soft">
                <span aria-hidden="true">{c.emoji}</span> {c.name[lang]}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-12">
        <ol className="grid gap-4 sm:grid-cols-3">
          {steps.map((s) => (
            <li key={s.n} className="rounded-[var(--radius-card)] border border-line bg-surface p-6">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-soft font-bold text-brand">{s.n}</span>
              <h2 className="mt-4 text-lg font-bold">{s.title}</h2>
              <p className="mt-2 text-ink-soft">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-6">
        <div className="rounded-[var(--radius-card)] bg-sand p-6 sm:p-10">
          <h2 className="text-2xl font-extrabold">{t.featuresTitle}</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {features.map((f) => (
              <li key={f} className="flex gap-3 text-ink-soft">
                <span aria-hidden="true" className="mt-0.5 text-sage">✓</span>
                <span>{f}</span>
              </li>
            ))}
          </ul>
          <Link href={`/${lang}/quiz`} className="mt-8 inline-block rounded-full bg-brand px-6 py-3 font-bold text-white hover:bg-brand-strong">
            {t.heroCta}
          </Link>
        </div>
      </section>
    </>
  );
}
