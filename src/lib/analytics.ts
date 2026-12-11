// The business events the site sends to PostHog, in one place, so the names
// stay consistent (dashboards and funnels in PostHog are built on these exact
// names). Page views and clicks are recorded automatically; these are the
// moments that matter for sales. See docs/analytics.md for what each one
// answers.
//
// Never put customer details (name, email, phone, address) in an event.
// Browser-only: call these from client components.
import posthog from "posthog-js";

type Props = Record<string, string | number | boolean | null | undefined | object>;

function capture(event: string, props: Props) {
  // posthog.__loaded is false when there's no key (local dev, previews):
  // then this does nothing.
  if (typeof window === "undefined" || !posthog.__loaded) return;
  try {
    posthog.capture(event, props);
  } catch {
    // Analytics must never break the shop.
  }
}

const dollars = (cents: number) => Math.round(cents) / 100;

type CartLike = {
  name: string;
  unitPriceCents: number;
  quantity: number;
  flavors?: Record<string, number>;
};

function cartSummary(items: CartLike[]) {
  return {
    item_count: items.reduce((n, i) => n + i.quantity, 0),
    value: dollars(items.reduce((n, i) => n + i.unitPriceCents * i.quantity, 0)),
    products: items.map((i) => i.name),
  };
}

// One event per flavor, so "most popular flavors" is a simple breakdown
// in PostHog instead of digging inside a list.
function captureFlavors(
  event: string,
  product: string,
  flavors: Record<string, number> | undefined,
  extra: Props = {},
) {
  for (const [flavor, count] of Object.entries(flavors ?? {})) {
    if (count > 0) capture(event, { flavor, count, product, ...extra });
  }
}

// Savory / Sweet tab on /shop.
export function trackShopTab(tab: string) {
  capture("shop_tab_viewed", { tab });
}

// A product page was opened ("selected" in the funnel).
export function trackProductViewed(product: string, priceCents: number | null) {
  capture("product_viewed", {
    product,
    price: priceCents == null ? null : dollars(priceCents),
  });
}

export function trackAddedToCart(item: CartLike) {
  capture("product_added_to_cart", {
    product: item.name,
    quantity: item.quantity,
    price: dollars(item.unitPriceCents),
    value: dollars(item.unitPriceCents * item.quantity),
  });
  captureFlavors("flavor_added_to_cart", item.name, item.flavors);
}

export function trackCartViewed(items: CartLike[]) {
  capture("cart_viewed", cartSummary(items));
}

export function trackCheckoutStarted(items: CartLike[]) {
  capture("checkout_started", cartSummary(items));
}

// Pressed "pay" with everything filled in; next stop is Square's page.
export function trackCheckoutSubmitted(items: CartLike[], fulfillment: string) {
  capture("checkout_submitted", { ...cartSummary(items), fulfillment });
}

// Paid: Square sent the customer back to /checkout/success. Recorded once
// per order even if the page is reloaded.
export function trackOrderCompleted(
  orderId: string,
  totalCents: number,
  fulfillment: string,
  items: CartLike[],
) {
  const key = `tracked-order-${orderId}`;
  try {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
  } catch {
    // Private mode etc.: track anyway.
  }
  capture("order_completed", {
    order_id: orderId,
    revenue: dollars(totalCents),
    fulfillment,
    ...cartSummary(items),
  });
  for (const item of items) {
    capture("product_purchased", {
      product: item.name,
      quantity: item.quantity,
      value: dollars(item.unitPriceCents * item.quantity),
      order_id: orderId,
    });
    captureFlavors("flavor_purchased", item.name, item.flavors, {
      order_id: orderId,
    });
  }
}
