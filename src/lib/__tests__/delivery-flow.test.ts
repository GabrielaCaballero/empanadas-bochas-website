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

import { getBookableDates, scheduleSummary } from "@/lib/weekend-dates";

describe("holiday weekdays", () => {
  // Today: Sat Dec 12, 2026.
  const today = "2026-12-12";
  it("offers weekends plus listed weekdays, in date order", () => {
    const dates = getBookableDates(["2026-12-24", "2026-12-25", "2027-03-01"], today);
    expect(dates.slice(0, 6)).toEqual([
      "2026-12-13",
      "2026-12-19",
      "2026-12-20",
      "2026-12-24",
      "2026-12-25",
      "2026-12-26",
    ]);
    // Listed weekdays outside the 4-week window are ignored.
    expect(dates).not.toContain("2027-03-01");
  });
  it("only weekends when nothing extra is listed", () => {
    expect(getBookableDates([], today).every((d) => {
      const day = new Date(`${d}T00:00:00Z`).getUTCDay();
      return day === 0 || day === 6;
    })).toBe(true);
  });
  it("sums up the schedule in one line", () => {
    expect(scheduleSummary(["2026-12-13", "2026-12-19"])).toBe("Saturdays & Sundays");
    expect(
      scheduleSummary(["2026-12-19", "2026-12-24", "2026-12-25", "2026-12-31", "2027-01-01"]),
    ).toBe("Weekends, plus Dec 24, 25, 31 and Jan 1");
  });
});
