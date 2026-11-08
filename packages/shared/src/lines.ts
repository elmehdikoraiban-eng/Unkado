import type { CategoryId } from "./catalog";
import { completeAnswers } from "./dossier";
import { buildList } from "./engine";
import type { Answers } from "./quiz";

export type Line = { productId: string; qty: number };

/** Liste conseillée pour ces sujets et ces réponses (prix « confort »). */
export function linesFor(topics: CategoryId[], answers: Partial<Answers>): Line[] {
  const full = completeAnswers(answers, topics);
  return buildList(full, "confort")
    .lines.filter((l) => topics.includes(l.category))
    .map((l) => ({ productId: l.id, qty: l.qty }));
}
