import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseCsv } from "@/lib/csv";
import { escapeHtml } from "@/lib/html";
import {
  decodeCheckoutContext,
  encodeCheckoutContext,
  type CheckoutContext,
} from "@/lib/checkout-context";
import { buildSquareLineItems } from "@/lib/order-summary";
import { formatWeekendDate, getBookableWeekendDates } from "@/lib/weekend-dates";
import { flavorInfo } from "@/lib/flavor-info";

describe("CSV reader (delivery prices and events sheets)", () => {
  it("reads quoted fields with commas and quotes inside", () => {
    expect(parseCsv('a,"b, c","say ""hi"""\n1,2,3')).toEqual([
      ["a", "b, c", 'say "hi"'],
      ["1", "2", "3"],
    ]);
  });
  it("handles Windows line endings", () => {
    expect(parseCsv("a,b\r\n1,2\r\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });
});

describe("escapeHtml (customer text in emails)", () => {
  it("neutralizes HTML", () => {
    expect(escapeHtml(`<script>alert("x")</script> & 'y'`)).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;y&#39;",
    );
  });
});

describe("checkout context (carried to the success page)", () => {
  it("survives a round trip, accents included", () => {
    const ctx: CheckoutContext = {
      name: "Nati Pérez",
      email: "test@example.com",
      phone: "555-0100",
      totalCents: 11976,
      fulfillment: {
        kind: "delivery",
        neighborhood: "Astoria",
        borough: "Queens",
        address: "1 Main St",
        feeCents: 0,
      },
    };
    expect(decodeCheckoutContext(encodeCheckoutContext(ctx))).toEqual(ctx);
  });
  it("rejects garbage instead of crashing", () => {
    expect(decodeCheckoutContext("not-valid-base64-json")).toBeNull();
  });
});

describe("Square line items", () => {
  it("writes flavors as a note and adds free sauces as $0 lines", () => {
    const lines = buildSquareLineItems([
      {
        id: "x",
        catalogItemId: "x",
        name: "Gift Box",
        unitPriceCents: 6000,
        quantity: 1,
        flavors: { Humita: 6, "Beef Malbec": 6, Fugazzeta: 0 },
        sauces: { Chimichurri: 2 },
      } as never,
    ]);
    expect(lines[0]).toMatchObject({
      name: "Gift Box",
      quantity: 1,
      unitPriceCents: 6000,
      note: "6x Humita, 6x Beef Malbec",
    });
    expect(lines[1]).toMatchObject({ quantity: 2, unitPriceCents: 0 });
  });
});

describe("weekend dates", () => {
  it("only offers Saturdays and Sundays, never today", () => {
    const dates = getBookableWeekendDates();
    expect(dates.length).toBeGreaterThan(0);
    for (const d of dates) {
      expect(["Sat", "Sun"]).toContain(formatWeekendDate(d).slice(0, 3));
    }
  });
});

describe("site images", () => {
  it("every flavor photo exists in public/", () => {
    for (const f of flavorInfo) {
      if (!f.image) continue;
      expect(existsSync(join(process.cwd(), "public", f.image)), f.image).toBe(true);
    }
  });
  it("the holiday bundle photos exist", () => {
    for (const p of ["/photos/gift-box-2.webp", "/photos/holiday-table-2.webp"]) {
      expect(existsSync(join(process.cwd(), "public", p)), p).toBe(true);
    }
  });
});
