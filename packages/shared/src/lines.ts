import type { CategoryId } from "./catalog";
import { completeAnswers } from "./dossier";
import { buildList } from "./engine";
import type { Answers } from "./quiz";

export type Line = { productId: string; qty: number };

/** Liste conseillée pour ces sujets et ces réponses (prix « confort »). `all` : aussi les articles qui ne vont pas avec les réponses (choix libre du quiz). */
export function linesFor(topics: CategoryId[], answers: Partial<Answers>, all = false): Line[] {
  const full = completeAnswers(answers, topics);
  return buildList(full, "confort")
    .lines.filter((l) => topics.includes(l.category) && (all || l.fits))
    .map((l) => ({ productId: l.id, qty: l.qty }));
}
