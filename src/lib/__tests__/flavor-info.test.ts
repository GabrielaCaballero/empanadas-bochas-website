import { describe, expect, it } from "vitest";
import { findFlavorInfo, flavorInfo } from "@/lib/flavor-info";

describe("matching Square flavor names to our flavor info", () => {
  it("finds White Spinach even though we call it Spinach White", () => {
    const info = findFlavorInfo("White Spinach");
    expect(info?.name).toBe("Spinach White");
    expect(info?.image).toBe("/menu/spinach-white-2.webp");
  });
  it("ignores capitals and extra spaces", () => {
    expect(findFlavorInfo("  beef   MALBEC ")?.name).toBe("Beef Malbec");
  });
  it("treats & and 'and' the same", () => {
    expect(findFlavorInfo("Ham and Cheese")?.name).toBe("Ham & Cheese");
  });
  it("knows Humita is vegetarian, with its new photo", () => {
    const humita = findFlavorInfo("Humita");
    expect(humita?.image).toBe("/menu/humita-2.webp");
    expect(humita?.vegetarian).toBe(true);
  });
  it("returns nothing for an unknown flavor", () => {
    expect(findFlavorInfo("Dulce de leche pizza")).toBeUndefined();
  });
  it("gives every flavor a photo and a description", () => {
    for (const f of flavorInfo) {
      expect(f.image, f.name).toMatch(/^\/menu\/.+\.webp$/);
      expect(f.description.length, f.name).toBeGreaterThan(10);
    }
  });
});
