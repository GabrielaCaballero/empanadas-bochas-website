// Limited-time promotions: the ONE place that knows what's on sale, when, and
// how each deal works. Used by the shop (to show or hide the holiday bundles
// and their badges), the cart and checkout pages, and the checkout API (which
// is the source of truth for what Square actually charges).
//
// Current promotion: Holiday 2026. Two bundles that exist as their own items
// in Square ("Gift Box" and "Holiday Table"). When PROMO_END passes, the
// bundles disappear from the site and can no longer be checked out: no code
// to remove. See docs/promotions.md.
//
// This file must stay free of React and server-only imports: it runs in the
// browser and on the server.

export const PROMO_NAME = "Holiday";

// Both are America/New_York midnight (EST, UTC-5). The end is EXCLUSIVE:
// on Jan 2 00:00 the site goes back to normal (no bundles, no promo block),
// so the last day of the promotion is Jan 1 (New Year's Day).
export const PROMO_START = new Date("2026-12-11T00:00:00-05:00");
export const PROMO_END = new Date("2027-01-02T00:00:00-05:00");
// What the site says out loud ("through Jan 1"); keep in sync with PROMO_END.
export const PROMO_THROUGH_LABEL = "Jan 1";
// Last day (New York date, "YYYY-MM-DD") a holiday bundle can be picked up
// or delivered: the bundles are for the holidays, so nothing after Jan 1.
export const PROMO_LAST_DAY = "2027-01-01";

export function isPromoActive(now: Date = new Date()): boolean {
  return now >= PROMO_START && now < PROMO_END;
}

// ---- The holiday bundles --------------------------------------------------

// Square item IDs, for linking straight to each bundle's page.
export const GIFT_BOX_ID = "2APXPTXWL3T4TSXX6MKE36FK";
export const HOLIDAY_TABLE_ID = "JIN4BIDQ4VZMXXEAQAMM4KKA";

// Square's catalog has no categories, so items are recognized by name, the
// same way the shop already sorts Savory from Sweet (see catalog-sections.ts).
export function isGiftBoxName(name: string): boolean {
  return /gift box/i.test(name);
}
export function isHolidayTableName(name: string): boolean {
  return /holiday table/i.test(name);
}
// Items that only exist during the promotion: hidden from the shop and
// refused at checkout outside its dates.
export function isHolidayBundleName(name: string): boolean {
  return isGiftBoxName(name) || isHolidayTableName(name);
}

// The Holiday Table includes free delivery, even though its $110 price is
// under the usual $120 free-delivery threshold. Any cart that has one ships
// free while the promotion runs.
export function cartHasHolidayFreeDelivery(
  lines: { name: string }[],
  now: Date = new Date(),
): boolean {
  return isPromoActive(now) && lines.some((l) => isHolidayTableName(l.name));
}

// The latest pickup/delivery date ("YYYY-MM-DD") this cart allows, or null
// for no limit. Dates compare correctly as plain strings.
export function lastFulfillmentDate(lines: { name: string }[]): string | null {
  return lines.some((l) => isHolidayBundleName(l.name)) ? PROMO_LAST_DAY : null;
}

// ---- Shared name helpers --------------------------------------------------

export function isAlfajorName(name: string): boolean {
  return /alfajor/i.test(name);
}
export function isBoxOf12Name(name: string): boolean {
  return /box of 12/i.test(name) && !isAlfajorName(name);
}

// ---- Box of 12 ------------------------------------------------------------

// The Box of 12 used to be "buy 12, get 2 free" (pick 14 flavors). Since
// Dec 11, 2026 it's a plain 12. Carts saved in a browser before that can
// still hold a 14-flavor Box of 12; those are flagged so the customer
// re-picks instead of being charged for something they didn't expect.
export const BOX_OF_12_FLAVOR_COUNT = 12;

function flavorTotal(flavors?: Record<string, number>): number {
  if (!flavors) return 0;
  return Object.values(flavors).reduce((a, b) => a + b, 0);
}

export function boxOf12NeedsReselect(line: {
  name: string;
  flavors?: Record<string, number>;
}): boolean {
  return (
    isBoxOf12Name(line.name) &&
    flavorTotal(line.flavors) !== BOX_OF_12_FLAVOR_COUNT
  );
}

// ---- Cart math ------------------------------------------------------------

// The subset of a cart line the promos need. Both the browser cart
// (CartLineItem) and the checkout API request body fit this shape.
export type PromoLine = {
  id: string;
  name: string;
  unitPriceCents: number;
  quantity: number;
  flavors?: Record<string, number>;
};

export type PromoDiscount = { name: string; amountCents: number };

export type PromoResult = {
  active: boolean;
  // One entry per deal that applies; each becomes a discount on the Square order.
  discounts: PromoDiscount[];
  totalDiscountCents: number;
  // How much of the discount belongs to each cart line (by line id), for
  // showing "$5.00 -> Free" next to the line.
  lineDiscountCents: Record<string, number>;
};

// The holiday deals are priced into the bundles themselves (in Square), so
// there are no cart-level discounts right now. This stays as the hook for a
// future promotion that takes money off (it's what the cart, checkout page
// and checkout API all call); see git history for the Thanksgiving 2026
// version (10% off Box of 12, free alfajores).
export function applyPromotions(
  _lines: PromoLine[],
  now: Date = new Date(),
): PromoResult {
  return {
    active: isPromoActive(now),
    discounts: [],
    totalDiscountCents: 0,
    lineDiscountCents: {},
  };
}
