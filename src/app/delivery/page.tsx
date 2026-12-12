import type { Metadata } from "next";
import Link from "next/link";
import {
  FREE_DELIVERY_THRESHOLD_CENTS,
  getDeliveryZones,
  zonesByBorough,
} from "@/lib/delivery-pricing";
import { getWeekendOptions } from "@/lib/availability";
import { scheduleSummary } from "@/lib/weekend-dates";
import { formatPrice } from "@/lib/square";
import { PICKUP_AREA, whatsAppUrl } from "@/lib/business-info";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Where we deliver",
  description:
    "Empanadas Bochas delivers on weekends and holidays across Queens, Brooklyn and Manhattan. See delivery prices by neighborhood; free from $120.",
  alternates: { canonical: "/delivery" },
};

// Delivery areas and prices, straight from the business's delivery sheet
// (the same data checkout uses), so this page is never out of date.
export default async function DeliveryPage() {
  const [zones, days] = await Promise.all([
    getDeliveryZones(),
    getWeekendOptions(),
  ]);
  const groups = zonesByBorough(zones);
  // Hours only when every open day shares them; holiday hours vary by day
  // and are shown on each day at checkout instead.
  const open = days.filter((d) => d.delivery.available);
  const first = open[0]?.delivery.hours;
  const hours =
    first && open.every((d) => d.delivery.hours === first) ? first : undefined;
  const schedule = scheduleSummary(open.map((d) => d.date));
  const freeFrom = formatPrice(FREE_DELIVERY_THRESHOLD_CENTS)?.replace(".00", "");

  return (
    <section className="mx-auto w-full max-w-3xl flex-1 px-6 py-8 sm:py-10">
      <h1 className="font-display text-4xl font-semibold text-maroon">
        Where we deliver
      </h1>
      <p className="mt-3 text-maroon/75">
        {schedule}
        {hours ? `, ${hours}` : " (you'll see each day's hours at checkout)"}.
        Delivery is{" "}
        <strong className="text-maroon">free on orders of {freeFrom} or more</strong>
        ; otherwise it depends on your neighborhood. You&rsquo;ll see your exact
        price as soon as you type your ZIP code in the cart or at checkout.
      </p>

      {groups.length === 0 ? (
        <p className="mt-8 rounded-2xl bg-cream p-5 text-maroon">
          Our delivery list isn&rsquo;t loading right now.{" "}
          <a
            href={whatsAppUrl("Hi! Do you deliver to my area?")}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-terracotta underline"
          >
            Message us on WhatsApp
          </a>{" "}
          and we&rsquo;ll tell you.
        </p>
      ) : (
        <div className="mt-8 flex flex-col gap-6">
          {groups.map((g) => (
            <div key={g.borough}>
              <h2 className="font-display text-xl font-semibold text-maroon">
                {g.borough}
              </h2>
              <ul className="mt-2 divide-y divide-maroon/10 rounded-2xl bg-cream px-4">
                {g.zones.map((z) => (
                  <li
                    key={z.id}
                    className="flex items-baseline justify-between gap-4 py-3"
                  >
                    <span className="min-w-0">
                      <span className="block font-medium text-maroon">
                        {z.neighborhood}
                      </span>
                      <span className="block text-xs text-maroon/60">
                        ZIP {z.postalCodes.join(", ")}
                      </span>
                    </span>
                    <span className="shrink-0 font-semibold text-maroon">
                      {z.priceCents === 0 ? (
                        <span className="text-green-700">Free</span>
                      ) : (
                        formatPrice(z.priceCents)
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      <div className="mt-8 rounded-2xl border border-maroon/15 p-5 text-maroon/80">
        <p>
          <strong className="text-maroon">Not on the list?</strong> Pick up for
          free at our kitchen in {PICKUP_AREA} or at one of our{" "}
          <Link href="/events" className="font-semibold text-terracotta underline">
            pop-ups
          </Link>
          , or{" "}
          <a
            href={whatsAppUrl("Hi! Do you deliver to my area?")}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-terracotta underline"
          >
            ask us on WhatsApp
          </a>
          .
        </p>
      </div>

      <Link
        href="/shop"
        className="mt-8 inline-block rounded-full bg-terracotta px-6 py-3 font-semibold text-background transition-colors hover:bg-rust"
      >
        Shop the Menu
      </Link>
    </section>
  );
}
