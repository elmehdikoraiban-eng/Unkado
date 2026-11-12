import { CATEGORIES, ITEMS, TIERS, type CategoryId, type Item, type Priority, type Tier } from "./catalog";
import type { Answers } from "./quiz";

export type ListLine = {
  id: string;
  category: CategoryId;
  priority: Priority;
  qty: number;
  /** Prix unitaire pour le niveau choisi, remise seconde main comprise. */
  unitPrice: number;
  /** Famille qui a déjà des enfants : article à chercher d'abord dans ses affaires. */
  maybeOwned: boolean;
  secondhand: boolean;
  /** Coché d'avance dans le quiz : les indispensables, ou ce que les réponses mettent en avant (style, suite des études…). */
  pre: boolean;
  /** L'article va avec les réponses. Sinon il est quand même proposé dans le quiz (large choix, demande d'El Mehdi), mais pas coché. */
  fits: boolean;
};

export type GeneratedList = {
  tier: Tier;
  lines: ListLine[];
};

/** Remise appliquée aux gros articles quand la famille accepte la seconde main. */
export const SECONDHAND_FACTOR = 0.5;
/** Poussette double pour des jumeaux : environ 1,8 fois le prix d'une simple. */
const TWIN_STROLLER_FACTOR = 1.8;

const PRIORITY_ORDER: Record<Priority, number> = { must: 0, useful: 1, bonus: 2 };

function quantity(item: Item, a: Answers): number {
  const base = item.qtyFor ? item.qtyFor(a) : (item.qty ?? 1);
  return item.perBaby && a.babies === "twins" ? base * 2 : base;
}

function unitPrice(item: Item, a: Answers, tier: Tier, secondhand: boolean): number {
  let price = item.price[TIERS.indexOf(tier)];
  if (item.id === "poussette" && a.babies === "twins") price = Math.round(price * TWIN_STROLLER_FACTOR);
  if (secondhand) price = Math.round(price * SECONDHAND_FACTOR);
  return price;
}

/** Coché d'avance : la réponse propre à l'article d'abord, puis le style choisi, sinon les indispensables. */
function preChecked(item: Item, a: Answers, priority: Priority, maybeOwned: boolean): boolean {
  if (maybeOwned) return false;
  const own = item.preFor?.(a);
  if (own !== undefined) return own;
  if (item.style && a.style !== "mix") return item.style === a.style;
  return priority === "must";
}

export function buildList(a: Answers, tier: Tier = a.budget): GeneratedList {
  const lines: ListLine[] = [];
  for (const item of ITEMS) {
    const fits = !item.when || item.when(a);
    if (item.category === "sbou3" && !a.prefs.includes("sbou3")) continue;
    if (item.category === "anniversaire" && !a.prefs.includes("anniversaire")) continue;
    const secondhand = !!item.secondhandOk && a.prefs.includes("secondhand");
    const priority = item.priorityFor ? item.priorityFor(a) : item.priority;
    const maybeOwned = (a.first === "no" && !!item.reusable) || (a.settled === "complete" && !!item.basic);
    lines.push({
      id: item.id,
      category: item.category,
      priority,
      qty: quantity(item, a),
      unitPrice: unitPrice(item, a, tier, secondhand),
      maybeOwned,
      secondhand,
      pre: fits && preChecked(item, a, priority, maybeOwned),
      fits,
    });
  }
  const catOrder = (id: CategoryId) => CATEGORIES.findIndex((c) => c.id === id);
  lines.sort((x, y) => catOrder(x.category) - catOrder(y.category) || PRIORITY_ORDER[x.priority] - PRIORITY_ORDER[y.priority]);
  return { tier, lines };
}

export function lineTotal(line: Pick<ListLine, "qty" | "unitPrice">): number {
  return line.qty * line.unitPrice;
}

/** Total des lignes retenues. Les articles « peut-être déjà chez vous » ne comptent que si on les garde. */
export function total(lines: ListLine[], kept: (line: ListLine) => boolean = (l) => !l.maybeOwned): number {
  return lines.filter(kept).reduce((sum, l) => sum + lineTotal(l), 0);
}

export function totalsByPriority(lines: ListLine[]): Record<Priority, number> {
  const out: Record<Priority, number> = { must: 0, useful: 0, bonus: 0 };
  for (const l of lines) if (!l.maybeOwned) out[l.priority] += lineTotal(l);
  return out;
}
