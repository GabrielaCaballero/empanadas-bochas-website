import { describe, expect, it } from "vitest";
import {
  findZoneByZip,
  zonesByBorough,
  type DeliveryZone,
} from "@/lib/delivery-pricing";
import { lastFulfillmentDate, PROMO_LAST_DAY } from "@/lib/promotions";

const zone = (id: string, borough: string, zips: string[]): DeliveryZone => ({
  id,
  borough,
  postalCodes: zips,
  neighborhood: id,
  priceCents: 500,
});
const zones = [
  zone("Astoria", "Queens", ["11102", "11103"]),
  zone("Greenpoint", "Brooklyn", ["11222"]),
  zone("Sunnyside", "Queens", ["11104"]),
];

describe("ZIP lookup", () => {
  it("finds the zone for a known ZIP", () => {
    expect(findZoneByZip(zones, "11103")?.id).toBe("Astoria");
  });
  it("finds nothing for unknown or incomplete ZIPs", () => {
    expect(findZoneByZip(zones, "10001")).toBeUndefined();
    expect(findZoneByZip(zones, "1110")).toBeUndefined();
    expect(findZoneByZip(zones, "abcde")).toBeUndefined();
  });
});

describe("Where we deliver list", () => {
  it("groups zones by borough, keeping the sheet's order", () => {
    const groups = zonesByBorough(zones);
    expect(groups.map((g) => g.borough)).toEqual(["Queens", "Brooklyn"]);
    expect(groups[0].zones.map((z) => z.id)).toEqual(["Astoria", "Sunnyside"]);
  });
});

describe("holiday bundle date limit", () => {
  it("limits carts with a holiday bundle to the promotion's last day", () => {
    expect(lastFulfillmentDate([{ name: "Holiday Table" }])).toBe(PROMO_LAST_DAY);
    expect(lastFulfillmentDate([{ name: "Box of 6" }, { name: "Gift Box" }])).toBe(
      PROMO_LAST_DAY,
    );
  });
  it("has no limit otherwise", () => {
    expect(lastFulfillmentDate([{ name: "Box of 6" }])).toBeNull();
  });
});
