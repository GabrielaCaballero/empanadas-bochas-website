import { describe, expect, it } from "vitest";
import {
  computeDeliveryFeeCents,
  FREE_DELIVERY_THRESHOLD_CENTS,
  type DeliveryZone,
} from "@/lib/delivery-pricing";

const astoria: DeliveryZone = {
  id: "astoria",
  borough: "Queens",
  postalCodes: ["11103"],
  neighborhood: "Astoria",
  priceCents: 800,
};

describe("delivery fee", () => {
  it("charges the zone price under $120", () => {
    expect(computeDeliveryFeeCents(astoria, 6000)).toBe(800);
    expect(computeDeliveryFeeCents(astoria, 11999)).toBe(800);
  });
  it("is free from exactly $120", () => {
    expect(FREE_DELIVERY_THRESHOLD_CENTS).toBe(12000);
    expect(computeDeliveryFeeCents(astoria, 12000)).toBe(0);
    expect(computeDeliveryFeeCents(astoria, 20000)).toBe(0);
  });
  it("is free with the Holiday Table even though $110 is under $120", () => {
    expect(computeDeliveryFeeCents(astoria, 11000, true)).toBe(0);
  });
  it("stays free for zones that are always free", () => {
    expect(computeDeliveryFeeCents({ ...astoria, priceCents: 0 }, 500)).toBe(0);
  });
});
