import { useState } from "react";
import { CITIES, knownCity, type Locale } from "@mamanona/shared";

const T = {
  pick: { fr: "Choisis ta ville", en: "Choose your city", ar: "ختار المدينة" },
  other: { fr: "Autre ville…", en: "Another city…", ar: "مدينة أخرى…" },
  name: { fr: "Nom de la ville", en: "City name", ar: "سمية المدينة" },
};
const OTHER = "__other";

/**
 * Ville de livraison : une liste (pas de faute de frappe, mêmes noms dans les chiffres de l'admin),
 * avec « Autre ville… » qui garde la saisie libre. Une ancienne saisie comme « casa » retrouve sa ville.
 */
export function CitySelect({ locale, value, onChange, className, name }: { locale: Locale; value: string; onChange: (city: string) => void; className: string; name?: string }) {
  const known = knownCity(value);
  // « Autre ville » : choisie à la main, ou ancienne saisie qui n'est pas dans la liste.
  const [picked, setPicked] = useState(false);
  const other = picked || (!!value.trim() && !known);
  return (
    <>
      <select name={name} value={other ? OTHER : known ?? ""} autoComplete="address-level2" className={className}
        onChange={(e) => { const v = e.target.value; setPicked(v === OTHER); onChange(v === OTHER ? "" : v); }}>
        <option value="" disabled>{T.pick[locale]}</option>
        {CITIES.map((c) => <option key={c.fr} value={c.fr}>{locale === "ar" ? c.ar : c.fr}</option>)}
        <option value={OTHER}>{T.other[locale]}</option>
      </select>
      {other && <input value={value} onChange={(e) => onChange(e.target.value)} maxLength={60} placeholder={T.name[locale]} aria-label={T.name[locale]} autoFocus className={className} />}
    </>
  );
}
