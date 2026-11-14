import { useEffect, useRef, useState } from "react";
import type { v2 } from "@/lib/i18n/v2";

type T = ReturnType<typeof v2>;

function CopyButton({ value, t, className = "" }: { value: string; t: T; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={`shrink-0 rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 py-1.5 text-sm font-semibold ${className}`}
      onClick={async () => {
        try { await navigator.clipboard.writeText(value); setCopied(true); } catch { setCopied(false); }
      }}
    >
      {copied ? t.payCopied : t.payCopy}
    </button>
  );
}

export function CopyRow({ label, value, t }: { label: string; value: string; t: T }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line py-2.5 last:border-0">
      <div className="min-w-0">
        <p className="text-xs text-muted">{label}</p>
        <p className="break-words font-semibold" dir="ltr">{value}</p>
      </div>
      <CopyButton value={value} t={t} />
    </div>
  );
}


/** Coordonnées d'un transfert (agence ou international). */
export type Transfer = { holder: string; phone: string; city: string };

/**
 * Coordonnées de paiement (Admin → Réglages, un onglet par moyen). Un moyen sans coordonnées affiche « bientôt ».
 * Le bénéficiaire d'un moyen vide reprend le titulaire du compte bancaire.
 */
export type Bank = { holder: string; name: string; rib: string; cash: Transfer; intl: Transfer; inwi: string; orange: string; walletHolder: string };

type PaySettings = Partial<Record<
  "bank_holder" | "bank_name" | "bank_rib" | "pay_phone" | "pay_city" | "pay_wallet" | "pay_cash_holder" | "pay_intl_holder" | "pay_intl_phone" | "pay_intl_city" | "pay_inwi" | "pay_orange" | "pay_wallet_holder",
  string
>>;

export function bankFrom(s: PaySettings | null | undefined): Bank {
  const v = (k: keyof PaySettings) => (s?.[k] ?? "").trim();
  const holder = v("bank_holder");
  return {
    holder,
    name: v("bank_name"),
    rib: v("bank_rib"),
    cash: { holder: v("pay_cash_holder") || holder, phone: v("pay_phone"), city: v("pay_city") },
    intl: { holder: v("pay_intl_holder") || holder, phone: v("pay_intl_phone"), city: v("pay_intl_city") },
    // pay_wallet : ancien champ unique Inwi/Orange, gardé si les nouveaux sont vides.
    inwi: v("pay_inwi") || (v("pay_orange") ? "" : v("pay_wallet")),
    orange: v("pay_orange"),
    walletHolder: v("pay_wallet_holder") || holder,
  };
}

type Group = "cash" | "intl" | "wallet" | "bank";

/** Logos officiels sur fond blanc (public/logos). */
const LOGOS: Record<Group, Array<[string, string]>> = {
  cash: [
    ["cashplus.png", "Cash Plus"], ["wafacash.png", "Wafacash"], ["damanecash.png", "Damane Cash"], ["baridcash.png", "Barid Cash"],
    ["lanacash.png", "Lana Cash"], ["alfilahicash.png", "Al Filahi Cash"], ["chaabicash.png", "Chaabi Cash"],
  ],
  intl: [["westernunion.png", "Western Union"], ["moneygram.svg", "MoneyGram"], ["ria.svg", "Ria Money Transfer"], ["remitly.png", "Remitly"]],
  wallet: [["inwimoney.png", "Inwi Money"], ["orangemoney.svg", "Orange Money"]],
  bank: [
    ["albaridbank.png", "Al Barid Bank"], ["cihbank.png", "CIH Bank"], ["attijariwafa.png", "Attijariwafa Bank"], ["bankofafrica.png", "Bank of Africa"],
    ["banquepopulaire.png", "Banque Populaire"], ["creditagricole.png", "Crédit Agricole du Maroc"],
  ],
};

const ORDER: Group[] = ["cash", "intl", "wallet", "bank"];
const LETTER: Record<Group, string> = { cash: "A", intl: "B", wallet: "C", bank: "D" };

function Logo({ slug, name }: { slug: string; name: string }) {
  return (
    <span className="flex w-[3.75rem] shrink-0 flex-col items-center gap-0.5 text-center" title={name}>
      <span className="flex h-10 w-[3.5rem] items-center justify-center overflow-hidden rounded-lg border border-line bg-white p-1 shadow-sm">
        <img src={`/logos/${slug}`} alt="" loading="lazy" className="size-full object-contain" />
      </span>
      <span className="line-clamp-2 text-[0.6rem] leading-tight text-ink-soft">{name}</span>
    </span>
  );
}

/**
 * Onglet « Paiement » : les 4 familles (agences, international, portefeuilles, banque), toujours
 * affichées avec leurs logos. On touche une famille pour voir les coordonnées à utiliser.
 * `refLabel`/`reference` : le motif à reporter ; `amount` : ligne Montant (facultative).
 */
export function PayMethods({ bank, t, reference, refLabel, amount, onChoose }: { bank: Bank; t: T; reference: string; refLabel: string; amount?: string;
  /** Moyen choisi (null = aucun) : « Suivant » attend un choix (demande d'El Mehdi, 2026-11-14). */
  onChoose?: (chosen: boolean) => void }) {
  const has: Record<Group, boolean> = {
    cash: !!(bank.cash.phone && bank.cash.holder),
    intl: !!(bank.intl.phone && bank.intl.holder),
    wallet: !!(bank.inwi || bank.orange),
    bank: !!(bank.rib && bank.holder),
  };
  // On ne montre que les moyens remplis dans l'admin : la cliente ne tombe jamais sur un moyen vide.
  const filled = ORDER.filter((g) => has[g]);
  const groups = filled.length ? filled : ORDER;
  const [sel, setSel] = useState<Group | null>(filled.length === 1 ? filled[0] : null);
  const detail = useRef<HTMLDivElement>(null);
  useEffect(() => { if (sel) detail.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); onChoose?.(!!sel && has[sel]); }, [sel]);
  const title: Record<Group, string> = { cash: t.payGroupCash, intl: t.payGroupIntl, wallet: t.payGroupWallet, bank: t.payGroupBank };
  const hint: Record<Group, string> = { cash: t.payHintCash, intl: t.payHintIntl, wallet: t.payHintWallet, bank: t.payHintBank };

  const rows = (g: Group) => (
    <div className="mt-3 rounded-[var(--radius-control)] border border-line bg-surface px-4">
      {amount && <CopyRow label={t.payAmount} value={amount} t={t} />}
      {g === "bank" && (
        <>
          <CopyRow label={t.payHolder} value={bank.holder} t={t} />
          {bank.name && <CopyRow label={t.payBank} value={bank.name} t={t} />}
          <CopyRow label={t.payRib} value={bank.rib} t={t} />
        </>
      )}
      {(g === "cash" || g === "intl") && (
        <>
          <CopyRow label={t.payBeneficiary} value={bank[g].holder} t={t} />
          <CopyRow label={t.payPhone} value={bank[g].phone} t={t} />
          {g === "intl" && <CopyRow label={t.payCountry} value={t.payCountryMa} t={t} />}
          {bank[g].city && <CopyRow label={t.payCity} value={bank[g].city} t={t} />}
        </>
      )}
      {g === "wallet" && (
        <>
          {bank.inwi && <CopyRow label="Inwi Money" value={bank.inwi} t={t} />}
          {bank.orange && <CopyRow label="Orange Money" value={bank.orange} t={t} />}
          {bank.walletHolder && <CopyRow label={t.payBeneficiary} value={bank.walletHolder} t={t} />}
        </>
      )}
      <CopyRow label={g === "bank" ? refLabel : t.payRefOther} value={reference} t={t} />
    </div>
  );

  return (
    <div className="mt-3 min-w-0">
      <p className="text-sm font-semibold">{t.payHow}</p>
      <div className="mt-2 grid gap-2">
        {groups.map((g) => {
          const on = g === sel;
          return (
            <div key={g} className={`min-w-0 rounded-[var(--radius-control)] border-2 transition ${on ? "border-pistache bg-blush-soft/40" : "border-line"}`}>
              <button type="button" aria-expanded={on} onClick={() => setSel(on ? null : g)} className="flex w-full items-center gap-2.5 px-3 pt-2 text-start">
                <span className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${on ? "bg-pistache text-white" : "bg-sand text-ink-soft"}`}>{LETTER[g]}</span>
                <span className="flex-1 text-[0.95rem] font-semibold">{title[g]}</span>
                <span aria-hidden="true" className={`size-4 shrink-0 rounded-full border-2 ${on ? "border-pistache bg-pistache shadow-[inset_0_0_0_2px_var(--color-surface)]" : "border-line-strong"}`} />
              </button>
              <button type="button" tabIndex={-1} onClick={() => setSel(g)} className="flex w-full flex-wrap gap-x-0.5 gap-y-1.5 px-2.5 pb-2 pt-1.5">
                {LOGOS[g].map(([slug, name]) => <Logo key={slug} slug={slug} name={name} />)}
              </button>
              {on && (
                <div ref={detail} className="scroll-mb-4 px-3 pb-3">
                  {has[g] ? (
                    <>
                      <p className="text-sm text-ink-soft">{hint[g]}</p>
                      {rows(g)}
                    </>
                  ) : (
                    <p className="rounded-[var(--radius-control)] bg-sun-soft px-3 py-2 text-sm">{t.payMissing}</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
