import { describe, expect, it } from "vitest";
import {
  applyPromotions,
  boxOf12NeedsReselect,
  cartHasHolidayFreeDelivery,
  isAlfajorName,
  isBoxOf12Name,
  isGiftBoxName,
  isHolidayBundleName,
  isHolidayTableName,
  isPromoActive,
  PROMO_END,
  PROMO_START,
} from "@/lib/promotions";

// New York times, written with their offset so the tests don't depend on the
// computer's own timezone.
const ny = (local: string) => new Date(`${local}-05:00`);

describe("holiday promotion dates", () => {
  it("is off the day before it starts", () => {
    expect(isPromoActive(ny("2026-12-10T23:59:59"))).toBe(false);
  });
  it("starts at midnight Dec 11 New York time", () => {
    expect(isPromoActive(PROMO_START)).toBe(true);
  });
  it("is still on during the last minute of Jan 1", () => {
    expect(isPromoActive(ny("2026-12-31T23:59:59"))).toBe(true);
    expect(isPromoActive(ny("2027-01-01T23:59:59"))).toBe(true);
  });
  it("ends exactly at midnight Jan 1 New York time", () => {
    expect(isPromoActive(PROMO_END)).toBe(false);
    expect(isPromoActive(ny("2027-01-02T00:00:00"))).toBe(false);
  });
  it("is off later in January", () => {
    expect(isPromoActive(ny("2027-01-15T12:00:00"))).toBe(false);
  });
});

describe("recognizing items by their Square name", () => {
  it("finds the bundles, ignoring capitals", () => {
    expect(isGiftBoxName("Gift Box")).toBe(true);
    expect(isGiftBoxName("GIFT BOX")).toBe(true);
    expect(isHolidayTableName("Holiday Table")).toBe(true);
    expect(isHolidayBundleName("Gift Box")).toBe(true);
    expect(isHolidayBundleName("Holiday Table")).toBe(true);
  });
  it("doesn't mistake regular items for bundles", () => {
    expect(isHolidayBundleName("Empanadas - Box of 12")).toBe(false);
    expect(isHolidayBundleName("Alfajor de Maicena")).toBe(false);
  });
  it("tells alfajores apart from empanada boxes", () => {
    expect(isAlfajorName("Alfajor de Chocolate")).toBe(true);
    expect(isBoxOf12Name("Empanadas - Box of 12")).toBe(true);
    expect(isBoxOf12Name("Alfajores - Box of 12")).toBe(false);
    expect(isBoxOf12Name("Empanadas - Box of 6")).toBe(false);
  });
});

describe("Holiday Table free delivery", () => {
  const during = ny("2026-12-20T12:00:00");
  const after = ny("2027-01-02T12:00:00");

  it("applies when the cart has a Holiday Table", () => {
    expect(
      cartHasHolidayFreeDelivery([{ name: "Holiday Table" }], during),
    ).toBe(true);
  });
  it("applies alongside other items", () => {
    expect(
      cartHasHolidayFreeDelivery(
        [{ name: "Empanadas - Box of 3" }, { name: "Holiday Table" }],
        during,
      ),
    ).toBe(true);
  });
  it("doesn't apply to the Gift Box", () => {
    expect(cartHasHolidayFreeDelivery([{ name: "Gift Box" }], during)).toBe(
      false,
    );
  });
  it("doesn't apply to an empty cart", () => {
    expect(cartHasHolidayFreeDelivery([], during)).toBe(false);
  });
  it("stops after the promotion ends", () => {
    expect(cartHasHolidayFreeDelivery([{ name: "Holiday Table" }], after)).toBe(
      false,
    );
  });
});

describe("Box of 12 (the old '2 free' version is gone)", () => {
  const box = (flavors: Record<string, number>) => ({
    name: "Empanadas - Box of 12",
    flavors,
  });

  it("accepts exactly 12 flavors", () => {
    expect(boxOf12NeedsReselect(box({ "Beef Malbec": 6, Humita: 6 }))).toBe(
      false,
    );
  });
  it("flags an old saved cart with 14 flavors", () => {
    expect(boxOf12NeedsReselect(box({ "Beef Malbec": 7, Humita: 7 }))).toBe(
      true,
    );
  });
  it("flags a box with no flavors", () => {
    expect(boxOf12NeedsReselect({ name: "Empanadas - Box of 12" })).toBe(true);
  });
  it("never flags other items", () => {
    expect(
      boxOf12NeedsReselect({ name: "Empanadas - Box of 6", flavors: { a: 1 } }),
    ).toBe(false);
    expect(boxOf12NeedsReselect({ name: "Gift Box", flavors: { a: 12 } })).toBe(
      false,
    );
  });
});

describe("cart discounts", () => {
  it("takes no money off: the holiday deals are priced into the bundles", () => {
    const result = applyPromotions(
      [
        { id: "1", name: "Empanadas - Box of 12", unitPriceCents: 6000, quantity: 2 },
        { id: "2", name: "Alfajor de Maicena", unitPriceCents: 400, quantity: 3 },
      ],
      ny("2026-12-20T12:00:00"),
    );
    expect(result.active).toBe(true);
    expect(result.discounts).toEqual([]);
    expect(result.totalDiscountCents).toBe(0);
  });
});
