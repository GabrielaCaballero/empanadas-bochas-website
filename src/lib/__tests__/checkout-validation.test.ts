import { describe, expect, it } from "vitest";
import { priceCart } from "@/lib/checkout-validation";
import type { CatalogItem } from "@/lib/square";

const FLAVORS = ["Beef Malbec", "Humita", "White Spinach"];
const catalog: CatalogItem[] = [
  {
    id: "BOX6", name: "Empanadas - Box of 6 ", description: null, imageUrl: null,
    variations: [{ id: "BOX6-V", name: "Regular", priceCents: 3300 }],
    flavors: FLAVORS, requiredFlavorCount: 6,
  },
  {
    id: "GIFT", name: "Gift Box", description: null, imageUrl: null,
    variations: [{ id: "GIFT-V", name: "Regular", priceCents: 6000 }],
    flavors: FLAVORS, requiredFlavorCount: 12,
  },
  {
    id: "ALF", name: "Alfajor de Maicena", description: null, imageUrl: null,
    variations: [{ id: "ALF-V", name: "Regular", priceCents: 500 }],
    flavors: null, requiredFlavorCount: null,
  },
  {
    id: "SAUCE", name: "Sauce", description: null, imageUrl: null,
    variations: [
      { id: "S1", name: "Chimichurri", priceCents: 35 },
      { id: "S2", name: "Salsa Criolla", priceCents: 35 },
    ],
    flavors: null, requiredFlavorCount: null,
  },
];

const box6 = (over: Record<string, unknown> = {}) => ({
  id: "line1", itemId: "BOX6", variationId: "BOX6-V", name: "Empanadas - Box of 6",
  unitPriceCents: 3300, quantity: 1, flavors: { "Beef Malbec": 3, Humita: 3 },
  ...over,
});

describe("checkout re-prices the cart from Square", () => {
  it("accepts a normal cart and computes the subtotal itself", () => {
    const r = priceCart(
      [box6({ sauces: { Chimichurri: 2 } }), { id: "a", itemId: "ALF", variationId: "ALF-V", name: "x", unitPriceCents: 500, quantity: 2 }],
      catalog,
    );
    expect(r.ok && r.subtotalCents).toBe(3300 + 1000);
  });
  it("ignores a price edited in the browser (1 cent box)", () => {
    const r = priceCart([box6({ unitPriceCents: 1 })], catalog);
    expect(r.ok && r.items[0].unitPriceCents).toBe(3300);
    expect(r.ok && r.subtotalCents).toBe(3300);
  });
  it("uses the catalog name, not the browser's", () => {
    const r = priceCart([box6({ name: "Free Lunch" })], catalog);
    expect(r.ok && r.items[0].name).toBe("Empanadas - Box of 6");
  });
  it("refuses a product that isn't on the menu", () => {
    const r = priceCart([{ itemId: "NOPE", variationId: "x", name: "Free Lunch", unitPriceCents: 9999, quantity: 1 }], catalog);
    expect(r.ok).toBe(false);
  });
  it("refuses zero, negative, fractional or huge quantities", () => {
    for (const quantity of [0, -3, 1.5, 51, "2"]) {
      expect(priceCart([box6({ quantity })], catalog).ok, String(quantity)).toBe(false);
    }
  });
  it("refuses the wrong number of flavors (Gift Box with 5)", () => {
    const r = priceCart([{ itemId: "GIFT", variationId: "GIFT-V", name: "Gift Box", unitPriceCents: 6000, quantity: 1, flavors: { Humita: 5 } }], catalog);
    expect(r.ok).toBe(false);
  });
  it("refuses made-up or negative flavors", () => {
    expect(priceCart([box6({ flavors: { Caviar: 6 } })], catalog).ok).toBe(false);
    expect(priceCart([box6({ flavors: { Humita: 8, "Beef Malbec": -2 } })], catalog).ok).toBe(false);
  });
  it("refuses more free sauces than the box includes", () => {
    expect(priceCart([box6({ sauces: { Chimichurri: 5 } })], catalog).ok).toBe(false);
    expect(priceCart([box6({ sauces: { Ketchup: 1 } })], catalog).ok).toBe(false);
  });
  it("gives no free sauces to items without empanadas", () => {
    const r = priceCart([{ itemId: "ALF", variationId: "ALF-V", name: "x", unitPriceCents: 500, quantity: 1, sauces: { Chimichurri: 1 } }], catalog);
    expect(r.ok).toBe(false);
  });
  it("prices an extra sauce by its own variation", () => {
    const r = priceCart([{ itemId: "SAUCE", variationId: "S2", name: "x", unitPriceCents: 0, quantity: 3 }], catalog);
    expect(r.ok && r.items[0]).toMatchObject({ name: "Sauce - Salsa Criolla", unitPriceCents: 35 });
  });
  it("refuses an empty or malformed cart", () => {
    expect(priceCart([], catalog).ok).toBe(false);
    expect(priceCart("nope", catalog).ok).toBe(false);
  });
});
