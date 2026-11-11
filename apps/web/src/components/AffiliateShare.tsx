import { useState } from "react";
import { ShareSheet } from "@/components/ShareSheet";
import { v2 } from "@/lib/i18n/v2";

/** Espace affiliation : « Partager mon lien » ouvre la même fenêtre que « Inviter mes proches » (tous les réseaux). */
export function AffiliateShare({ link, message }: { link: string; message: string }) {
  const [open, setOpen] = useState(false);
  const t = { ...v2("fr"), shareSheetTitle: "Partager mon lien", shareSheetText: "Choisis où envoyer ton lien." };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn btn-primary">
        Partager mon lien
      </button>
      <ShareSheet open={open} onClose={() => setOpen(false)} t={t} url={link} message={message} publicText={message} hasCode={false} />
    </>
  );
}
