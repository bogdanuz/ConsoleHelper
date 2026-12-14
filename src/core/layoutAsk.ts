/**
 * §8.7 / D31: when the analyzer is only ~40% sure, ask before
 * silently rewriting the grid. No «карточки» wording (D28/D32).
 */

/** Accept a DOM guess from this floor; below → ignore. */
export const LAYOUT_ASK_FLOOR = 0.4;

/** From this floor and up → apply without asking. */
export const LAYOUT_AUTO_FLOOR = 0.75;

export const LAYOUT_ASK_QUESTION =
  'Не уверены в сетке — умная вёрстка или оставить как на странице?';

/** True when confidence is in the ask band [0.4, 0.75). */
export function needsLayoutAsk(confidence: number): boolean {
  return (
    Number.isFinite(confidence) &&
    confidence >= LAYOUT_ASK_FLOOR &&
    confidence < LAYOUT_AUTO_FLOOR
  );
}

/**
 * Decide whether to show the layout strip.
 * Clear shelf reshape → no ask. Mid confidence → ask.
 */
export function shouldAskLayoutForm(opts: {
  confidence: number | null | undefined;
  looksLikeShelf: boolean;
  /** Strong form from catalog — do not ask (KPI strip, clear shelf). */
  pageForm?: string | null;
}): boolean {
  if (opts.looksLikeShelf) return false;
  if (opts.pageForm === 'metric-strip' || opts.pageForm === 'card-shelf') return false;
  if (opts.confidence == null) return false;
  return needsLayoutAsk(opts.confidence);
}
