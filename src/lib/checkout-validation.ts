import type { CatalogItem } from "./square";
import type { CartLineItem } from "./cart-context";
import { MAX_LINE_QUANTITY, sauceAllotmentForCount } from "./cart-rules";

// The checkout API never trusts the prices, names or bundle rules the browser
// sends: the cart lives in the shopper's own browser and can be edited. Every
// line is looked up in the real Square catalog and rebuilt from it; anything
// that doesn't match a real product, or breaks a product's rules, is refused.

export type PricedCart =
  | { ok: true; items: CartLineItem[]; subtotalCents: number }
  | { ok: false; error: string };

const isCount = (n: unknown): n is number =>
  typeof n === "number" && Number.isInteger(n) && n >= 0;

function countMap(
  raw: unknown,
  allowed: Set<string>,
): Record<string, number> | null {
  if (raw == null) return {};
  if (typeof raw !== "object" || Array.isArray(raw)) return null;
  const out: Record<string, number> = {};
  for (const [name, count] of Object.entries(raw as Record<string, unknown>)) {
    if (!isCount(count)) return null;
    if (count === 0) continue;
    if (!allowed.has(name)) return null;
    out[name] = count;
  }
  return out;
}

const sum = (m: Record<string, number>) =>
  Object.values(m).reduce((a, b) => a + b, 0);

export function priceCart(raw: unknown, catalog: CatalogItem[]): PricedCart {
  const changed = (what: string): PricedCart => ({
    ok: false,
    error: `${what} Please remove it from your cart and add it again.`,
  });

  if (!Array.isArray(raw) || raw.length === 0) {
    return { ok: false, error: "Cart is empty" };
  }

  const sauceItem = catalog.find(
    (i) => i.name.trim().toLowerCase() === "sauce",
  );
  const sauceNames = new Set((sauceItem?.variations ?? []).map((v) => v.name));

  const items: CartLineItem[] = [];
  for (const line of raw as Partial<CartLineItem>[]) {
    const item = catalog.find((i) => i.id === line?.itemId);
    if (!item) {
      return changed("Something in your cart is no longer on our menu.");
    }
    const variation =
      item.variations.find((v) => v.id === line.variationId) ??
      (item.variations.length === 1 ? item.variations[0] : undefined);
    if (!variation || variation.priceCents == null) {
      return changed(`The price of ${item.name.trim()} changed.`);
    }
    if (
      !isCount(line.quantity) ||
      line.quantity < 1 ||
      line.quantity > MAX_LINE_QUANTITY
    ) {
      return {
        ok: false,
        error: `Please choose between 1 and ${MAX_LINE_QUANTITY} of ${item.name.trim()}.`,
      };
    }

    let flavors: Record<string, number> | undefined;
    if (item.flavors && item.requiredFlavorCount) {
      const picked = countMap(line.flavors, new Set(item.flavors));
      if (!picked || sum(picked) !== item.requiredFlavorCount) {
        return changed(
          `Your ${item.name.trim()} needs exactly ${item.requiredFlavorCount} flavors.`,
        );
      }
      flavors = picked;
    }

    const sauces = countMap(line.sauces, sauceNames);
    if (!sauces || sum(sauces) > sauceAllotmentForCount(flavors ? sum(flavors) : 0)) {
      return changed(`The free sauces on your ${item.name.trim()} don't add up.`);
    }

    // Same naming as the product page (AddToCart.tsx).
    const name =
      !flavors && item.variations.length > 1
        ? `${item.name.trim()} - ${variation.name}`
        : item.name.trim();

    items.push({
      id: typeof line.id === "string" ? line.id : `${item.id}-${items.length}`,
      itemId: item.id,
      variationId: variation.id,
      name,
      unitPriceCents: variation.priceCents,
      quantity: line.quantity,
      ...(flavors ? { flavors } : {}),
      ...(Object.keys(sauces).length ? { sauces } : {}),
    });
  }

  const subtotalCents = items.reduce(
    (t, i) => t + i.unitPriceCents * i.quantity,
    0,
  );
  return { ok: true, items, subtotalCents };
}
