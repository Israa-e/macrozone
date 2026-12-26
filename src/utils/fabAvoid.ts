/**
 * Keeps the floating "add meal" button from sitting on top of a mascot.
 *
 * The button floats above scrolling content, so while the user scrolls the Scan card's camera mascot passes under it. A screen
 * registers the on-screen box of anything the button must not cover ("avoid zones", window coordinates); the tab bar reports the
 * button's own box. While the two overlap the button fades out and stops taking touches, then returns as soon as they separate.
 */
export type Rect = { x: number; y: number; width: number; height: number };

/** True when the two boxes share any area once `pad` is added around `b`. */
export function rectsOverlap(a: Rect, b: Rect, pad = 0): boolean {
  if (a.width <= 0 || a.height <= 0 || b.width <= 0 || b.height <= 0) return false;
  return a.x < b.x + b.width + pad && a.x + a.width > b.x - pad && a.y < b.y + b.height + pad && a.y + a.height > b.y - pad;
}

let fab: Rect | null = null;
let covered = false;
const zones = new Map<string, Rect>();
const listeners = new Set<() => void>();
const scrollTicks = new Set<() => void>();
let scrolling = false;
let scrollTimer: ReturnType<typeof setTimeout> | null = null;
/** How long after the last scroll event the list counts as at rest again. */
export const SCROLL_REST_MS = 200;

function recompute() {
  const next = fab !== null && (scrolling || [...zones.values()].some((z) => rectsOverlap(fab as Rect, z, 4)));
  if (next === covered) return;
  covered = next;
  listeners.forEach((fn) => fn());
}

/** The tab bar reports where the floating button is (null when it is not shown). */
export function setFabRect(rect: Rect | null) {
  fab = rect;
  recompute();
}

/** A screen reports (or, with null, removes) a box the floating button must not cover. */
export function setAvoidZone(id: string, rect: Rect | null) {
  if (rect) zones.set(id, rect);
  else zones.delete(id);
  recompute();
}

/** Screens call this from their scroll handler; zones re-measure themselves on it. */
export function notifyScroll() {
  scrollTicks.forEach((fn) => fn());
  // While the list moves, rows (their delete buttons, their totals) pass under the floating button, which would block touches
  // and hide text. It steps aside while scrolling and comes back once the list is still.
  if (!scrolling) {
    scrolling = true;
    recompute();
  }
  if (scrollTimer) clearTimeout(scrollTimer);
  scrollTimer = setTimeout(() => {
    scrolling = false;
    scrollTimer = null;
    recompute();
  }, SCROLL_REST_MS);
}

export function onScrollTick(fn: () => void): () => void {
  scrollTicks.add(fn);
  return () => {
    scrollTicks.delete(fn);
  };
}

/** For `useSyncExternalStore`: subscribe to changes of "is the floating button covering a zone". */
export function subscribeFabCovered(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Test helper: forget everything. */
export function resetFabAvoid() {
  fab = null;
  zones.clear();
  scrollTicks.clear();
  scrolling = false;
  if (scrollTimer) clearTimeout(scrollTimer);
  scrollTimer = null;
  recompute();
}

export const isFabCovered = () => covered;
