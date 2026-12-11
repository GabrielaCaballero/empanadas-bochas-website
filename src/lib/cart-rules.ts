// Cart rules shared by the browser (cart-context.tsx, a client module) and the
// server (the checkout API), so both always agree.

// The free-sauce perk scales with how many empanadas are IN A GIVEN BOX —
// Box of 3 → 2 sauces, Box of 6 → 4, Box of 12 → 6, and any single empanada
// still gets to pick 1. Applied per cart item (not pooled across the cart) so
// it can be shown as a sub-picker grouped under each box, per the business's
// request.
export function sauceAllotmentForCount(empanadaCount: number): number {
  if (empanadaCount >= 12) return 6;
  if (empanadaCount >= 6) return 4;
  if (empanadaCount >= 3) return 2;
  if (empanadaCount >= 1) return 1;
  return 0;
}

// Most of one item a single order can hold. Far above any real order; stops
// typos (999) and nonsense.
export const MAX_LINE_QUANTITY = 50;
