# Limited-time promotions

The dates and the rules live in **`src/lib/promotions.ts`**. The bundles'
prices and "how many flavors to pick" live in **Square**.

## Current promotion: Holiday (Dec 11, 2026 through Jan 1, 2027)

| Bundle | Price | What's in it |
| --- | --- | --- |
| Gift Box | $60 | 12 empanadas (customer picks) + 3 gift alfajores (bakery picks) |
| Holiday Table | $110 | 24 empanadas (customer picks) + 6 gift alfajores (bakery picks) + **free delivery** |

- Both are real items in Square ("Gift Box", "Holiday Table"), linked to the
  same "Choose your flavors" list as the boxes, with 12 and 24 as the number
  of flavors to pick. Change their price or photo in Square as usual.
- While the promotion runs they lead the shop's Savory tab, and the home
  page's first screen (`src/components/HomeHero.tsx`) features them, with
  falling snow and twinkling lights. The shop gets lights across the top and
  snow on its banner, and "Add to Cart" bursts Christmas sparkles
  (`src/components/HolidayDecor.tsx`, styles in `globals.css`).
- Any cart with a Holiday Table gets free delivery, even though $110 is under
  the usual $120 threshold.

## When it ends

`PROMO_END` is **exclusive** and in New York time: `2027-01-02T00:00:00-05:00`
means that on Jan 2 the site goes back to normal (last day of the bundles is
Jan 1). From then on, with no code change:

- the bundles disappear from the shop (their pages return "not found")
- the home page goes back to its regular hero, and the snow, lights and
  Christmas sparkles disappear
- a cart that still holds a bundle is refused at checkout, with a message
- free delivery goes back to "$120 or more"

You can also archive the two items in Square afterwards to keep the catalog tidy.

## Box of 12

Since Dec 11, 2026 the Box of 12 is a plain 12 empanadas for $60 (the old
"buy 12, get 2 free" is gone). A cart saved before that with a 14-flavor Box of
12 is flagged ("re-add your Box of 12") and refused at checkout.

## Starting a new promotion

1. Change `PROMO_NAME`, `PROMO_START`, `PROMO_END`, and `PROMO_THROUGH_LABEL`.
2. Put the wording in `src/components/HomeHero.tsx` (the `BUNDLES` list).
3. For discounts taken off at checkout (like Thanksgiving 2026's 10% off and
   free alfajores, see git history), add them in `applyPromotions()`: the
   cart, checkout page and checkout API already show and charge whatever it
   returns, as named Square discounts.

## Known limits

- Items are recognized **by name** ("gift box", "holiday table", "box of 12",
  "alfajor"), because the Square catalog has no categories. Renaming those
  items in Square could stop a rule from applying.
- The checkout API trusts the prices the cart sends (same as before promotions).
