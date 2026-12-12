"use client";

import { useState } from "react";
import Link from "next/link";
import {
  computeDeliveryFeeCents,
  FREE_DELIVERY_THRESHOLD_CENTS,
  findZoneByZip,
  readSavedZip,
  saveZip,
  type DeliveryZone,
} from "@/lib/delivery-pricing";
import { formatPrice } from "@/lib/square";
import FreeDeliveryProgress from "@/components/FreeDeliveryProgress";

// In the cart: "how much is delivery to me?" answered before checkout. The
// ZIP is remembered, so checkout starts with it filled in.
export default function DeliveryEstimate({
  zones,
  subtotalCents,
  promoFreeDelivery,
  schedule,
}: {
  // One-line delivery schedule, e.g. "Weekends, plus Dec 24 and 25".
  schedule: string;
  zones: DeliveryZone[];
  subtotalCents: number;
  promoFreeDelivery: boolean;
}) {
  // Only rendered once the saved cart has loaded in the browser, so reading
  // the saved ZIP here can't disagree with the server's HTML.
  const [zip, setZip] = useState(() =>
    typeof window === "undefined" ? "" : readSavedZip(),
  );
  if (zones.length === 0) return null;

  const zone = findZoneByZip(zones, zip);
  const feeCents = zone
    ? computeDeliveryFeeCents(zone, subtotalCents, promoFreeDelivery)
    : null;

  // Already free whatever the ZIP: say so, no need to type anything.
  const alreadyFree =
    promoFreeDelivery || subtotalCents >= FREE_DELIVERY_THRESHOLD_CENTS;
  if (alreadyFree) {
    return (
      <div className="mt-5 rounded-2xl border border-green-200 bg-green-50 p-4">
        <p className="text-sm font-semibold text-green-800">
          🚚 Free delivery on this order
        </p>
        <p className="mt-0.5 text-xs text-green-800/80">
          {promoFreeDelivery ? "Included with your Holiday Table. " : ""}
          {schedule}, anywhere{" "}
          <Link href="/delivery" className="font-semibold underline underline-offset-2">
            we deliver
          </Link>
          . Or pick up for free.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-5 rounded-2xl border border-maroon/10 bg-background/70 p-4">
      <p className="text-sm font-semibold text-maroon">Delivery or pickup?</p>
      <p className="mt-0.5 text-xs text-maroon/60">
        Pickup is free. Delivery: {schedule}.
      </p>
      <label className="mt-3 flex items-center gap-2 text-sm text-maroon/70">
        <span className="shrink-0">Your ZIP</span>
        <input
          type="text"
          inputMode="numeric"
          autoComplete="postal-code"
          value={zip}
          onChange={(e) => {
            const next = e.target.value.replace(/\D/g, "").slice(0, 5);
            setZip(next);
            saveZip(next);
          }}
          placeholder="e.g. 11103"
          className="w-28 rounded-xl border border-maroon/20 bg-background px-3 py-2 text-maroon placeholder:text-maroon/35"
        />
      </label>

      {zip.length === 5 &&
        (zone ? (
          <div className="mt-3 flex flex-col gap-2">
            <p className="flex items-baseline justify-between gap-3 text-sm text-maroon">
              <span>
                Delivery to <strong>{zone.neighborhood}</strong>
              </span>
              <strong className="shrink-0">
                {feeCents === 0 ? (
                  <span className="text-green-700">Free</span>
                ) : (
                  formatPrice(feeCents)
                )}
              </strong>
            </p>
            {promoFreeDelivery ? (
              <p className="text-xs font-semibold text-green-700">
                🎄 Free with your Holiday Table.
              </p>
            ) : (
              zone.priceCents > 0 && (
                <FreeDeliveryProgress subtotalCents={subtotalCents} compact />
              )
            )}
          </div>
        ) : (
          <p className="mt-3 text-sm text-maroon/80">
            We don&rsquo;t deliver to {zip} yet, but pickup is free.
          </p>
        ))}

      <Link
        href="/delivery"
        className="mt-3 inline-block text-xs font-semibold text-terracotta hover:text-rust"
      >
        See where we deliver →
      </Link>
    </div>
  );
}
