# Analytics (PostHog)

The site sends visits, clicks and shop events to **PostHog** (free up to 1M
events a month). Vercel Analytics (already installed) still works alongside it
for simple page counts.

## Turning it on (one time)

1. Create a free account at posthog.com and pick the **US** region.
2. Create a project ("Empanadas Bochas"). Copy its **Project API key**
   (starts with `phc_`). It's a public key, meant to live in the website.
3. In Vercel: Project → Settings → Environment Variables → add
   `NEXT_PUBLIC_POSTHOG_KEY` = that key (Production). Redeploy.
4. Optional, to test on your computer: add the same line to `.env.local` and
   restart `npm run dev`.

Until the key is set, the tracking code does nothing.

## What's recorded

Automatically, for every visitor (anonymous; no names, emails or addresses):

- **Page views**, with the page people **landed on** first, where they came
  from (Instagram, Google, direct...), device (phone/desktop) and city.
- **Clicks** on links and buttons (autocapture).

Shop events (`src/lib/analytics.ts`):

| Event | When | Useful properties |
| --- | --- | --- |
| `shop_tab_viewed` | Savory / Sweet tab shown | `tab` |
| `product_viewed` | A product page opened | `product`, `price` |
| `product_added_to_cart` | "Add to Cart" pressed | `product`, `quantity`, `value` |
| `flavor_added_to_cart` | One per flavor in that box | `flavor`, `count`, `product` |
| `cart_viewed` | Cart page opened | `item_count`, `value`, `products` |
| `checkout_started` | Checkout page opened with items | same |
| `checkout_submitted` | "Pay" pressed, going to Square | same + `fulfillment` |
| `order_completed` | Paid, back on our confirmation page (once per order) | `revenue`, `order_id`, `fulfillment` |
| `product_purchased` | One per product in a paid order | `product`, `quantity`, `value` |
| `flavor_purchased` | One per flavor in a paid order | `flavor`, `count`, `product` |

Screen recordings are off on purpose (checkout shows addresses).

## The charts you asked for

In PostHog → **Product analytics → New insight**:

- **DAU / 7-day / 30-day (MAU)**: Trends, event `$pageview`, math
  **"Unique users"**, then add the same series with **"Weekly active users"**
  and **"Monthly active users"**. (PostHog also has these on its default
  "Web analytics" page.)
- **Where they land**: Web analytics → "Entry paths". Or Trends on
  `$pageview`, breakdown by "Entry pathname"/"Initial pathname".
- **Where they click**: Toolbar → Heatmap (open the site from PostHog), or
  Trends on `$autocapture` broken down by "Element text".
- **Which shop tab**: Trends on `shop_tab_viewed`, breakdown `tab`.
- **The funnel**: Funnels with these steps, in order: `$pageview` →
  `product_viewed` → `product_added_to_cart` → `checkout_started` →
  `checkout_submitted` → `order_completed`.
- **Most popular items**: Trends with breakdown by `product` on
  `product_viewed` (looked at), `product_added_to_cart` (in cart) and
  `product_purchased` (bought). For flavors: `flavor_added_to_cart` /
  `flavor_purchased`, breakdown `flavor`, math "Property value sum" of `count`.
- **How many people check out**: Trends on `checkout_started` and
  `order_completed`, "Unique users".

Save them all to one dashboard.

## Known limits

- A paid order counts once it comes back to our confirmation page. Someone who
  pays on Square and closes the tab before the redirect isn't counted (the
  order still exists in Square).
- Ad blockers are mostly bypassed (data goes through `/ingest` on our own
  domain, see `next.config.ts`), but some visitors will still be missed.
