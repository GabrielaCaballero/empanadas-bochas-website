"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useCart } from "@/lib/cart-context";
import type { EventEntry } from "@/lib/events";
import {
  computeDeliveryFeeCents,
  findZoneByZip,
  readSavedZip,
  saveZip,
  type DeliveryZone,
} from "@/lib/delivery-pricing";
import { formatPrice } from "@/lib/square";
import {
  applyPromotions,
  cartHasHolidayFreeDelivery,
  lastFulfillmentDate,
  PROMO_THROUGH_LABEL,
} from "@/lib/promotions";
import {
  whatsAppUrl,
  PICKUP_AREA_FULL,
  PICKUP_ADDRESS_NOTE,
} from "@/lib/business-info";
import { formatWeekendDate, scheduleSummary } from "@/lib/weekend-dates";
import type { DayOption } from "@/lib/availability";
import FreeDeliveryProgress from "@/components/FreeDeliveryProgress";
import { trackCheckoutStarted, trackCheckoutSubmitted } from "@/lib/analytics";

type TopChoice = "pickup" | "delivery";
type PickupChoice = "event" | "kitchen";

// Checked client-side for instant feedback before the round-trip to
// /api/checkout (which independently re-checks this server-side too — see
// docs/checkout-edge-cases.md). Native <input type="email"> does NOT
// require a dot after the @ per the HTML spec, so "name@gmail" passes
// browser validation but Square's API rejects it — this is what used to
// surface as an opaque "Could not create payment link".
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatEventOptionLabel(event: EventEntry) {
  const date = new Date(`${event.date}T00:00:00`).toLocaleDateString(
    "en-US",
    { weekday: "short", month: "short", day: "numeric" },
  );
  return `${event.venue} — ${date}, ${event.time}`;
}

function normalizeZip(raw: string) {
  return raw.replace(/\D/g, "").slice(0, 5);
}

function PillGroup<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; sublabel?: string }[];
  value: T | null;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`rounded-full border px-5 py-2 text-left text-sm font-semibold transition-colors ${
            value === opt.value
              ? "border-terracotta bg-terracotta text-background"
              : "border-maroon/30 text-maroon hover:bg-maroon/5"
          }`}
        >
          {opt.label}
          {opt.sublabel && (
            <span
              className={
                value === opt.value ? "ml-1.5 opacity-80" : "ml-1.5 text-maroon/50"
              }
            >
              — {opt.sublabel}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

// When every open day has the same hours (e.g. "10AM-1PM"), they're shown
// once in the summary line instead of on every day. When they vary (holiday
// hours), each day shows its own and the summary line leaves them out.
function commonHours(options: DayOption[], mode: "delivery" | "kitchen") {
  const open = options.filter((o) => o[mode].available);
  const first = open[0]?.[mode].hours;
  return first && open.every((o) => o[mode].hours === first) ? first : undefined;
}

// A day can't be chosen if the sheet closes it, a pop-up is on (kitchen), or
// the cart has holiday bundles and the day is after the promotion.
function dayStatus(
  o: DayOption,
  mode: "delivery" | "kitchen",
  lastDate: string | null,
) {
  if (lastDate && o.date > lastDate) {
    return {
      available: false,
      reason: `Holiday bundles are through ${PROMO_THROUGH_LABEL}`,
    };
  }
  return { available: o[mode].available, reason: o[mode].reason };
}

// Kitchen pickup and delivery: weekends plus holiday days. Compact day buttons (one
// short row on a phone) instead of big cards; the shared hours are shown once
// above, and only a day with different hours shows its own.
function WeekendDatePicker({
  options,
  mode,
  value,
  onChange,
  lastDate,
}: {
  options: DayOption[];
  mode: "delivery" | "kitchen";
  value: string | null;
  onChange: (iso: string) => void;
  lastDate: string | null;
}) {
  const usual = commonHours(options, mode);
  const days = options.map((o) => ({ o, ...dayStatus(o, mode, lastDate) }));
  const anyOpen = days.some((d) => d.available);
  // Explain closed days that a shopper might wonder about (pop-ups, holiday
  // cutoff), once each, under the buttons.
  const byReason = new Map<string, string[]>();
  for (const d of days) {
    if (d.available || !d.reason || d.reason === "Not available") continue;
    byReason.set(d.reason, [
      ...(byReason.get(d.reason) ?? []),
      formatWeekendDate(d.o.date),
    ]);
  }
  const notes = [...byReason].map(
    ([reason, dates]) => `${dates.join(" and ")}: ${reason}`,
  );
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {days.map(({ o, available }) => {
          const selected = value === o.date;
          const hours = o[mode].hours;
          return (
            <button
              key={o.date}
              type="button"
              disabled={!available}
              onClick={() => onChange(o.date)}
              aria-pressed={selected}
              className={`rounded-xl border px-3 py-2 text-left text-sm transition-colors ${
                !available
                  ? "cursor-not-allowed border-maroon/10 text-maroon/35 line-through"
                  : selected
                    ? "border-maroon bg-maroon font-semibold text-cream"
                    : "border-maroon/25 text-maroon hover:bg-maroon/5"
              }`}
            >
              {formatWeekendDate(o.date)}
              {available && hours && !usual && (
                <span className="block text-xs opacity-75">{hours}</span>
              )}
            </button>
          );
        })}
      </div>
      {notes.length > 0 && (
        <ul className="mt-2 flex flex-col gap-0.5 text-xs text-maroon/60">
          {notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
      {!anyOpen && (
        <p className="mt-2 text-sm text-red-600">
          No days are open right now. Message us on WhatsApp and
          we&rsquo;ll sort something out.
        </p>
      )}
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="mt-6">
      <h2 className="flex items-center gap-2 font-semibold text-maroon">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-maroon text-xs text-cream">
          {n}
        </span>
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </div>
  );
}

// Text fields remembered for this browser tab (sessionStorage), so going
// back to the shop or switching pickup/delivery never loses what was typed.
function useTabState(key: string, initial: () => string = () => "") {
  const [value, setValue] = useState(() => {
    if (typeof window === "undefined") return initial();
    try {
      return sessionStorage.getItem(`checkout-${key}`) ?? initial();
    } catch {
      return initial();
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem(`checkout-${key}`, value);
    } catch {
      // Private browsing etc.
    }
  }, [key, value]);
  return [value, setValue] as const;
}

export default function CheckoutClient({
  events,
  deliveryZones,
  taxRate,
  taxName,
  weekendOptions,
}: {
  events: EventEntry[];
  deliveryZones: DeliveryZone[];
  weekendOptions: DayOption[];
  taxRate: number | null;
  taxName: string | null;
}) {
  const { items, totalCents, hydrated } = useCart();

  // Once per visit to checkout, after the saved cart has loaded.
  const checkoutTracked = useRef(false);
  useEffect(() => {
    if (!hydrated || checkoutTracked.current || items.length === 0) return;
    trackCheckoutStarted(items);
    checkoutTracked.current = true;
  }, [hydrated, items]);

  const [topChoice, setTopChoice] = useState<TopChoice | null>(null);
  const [pickupChoice, setPickupChoice] = useState<PickupChoice | null>(null);
  const [selectedEventIndex, setSelectedEventIndex] = useState<number | null>(
    null,
  );
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  // The cart's delivery box and this page share the ZIP (saved in the
  // browser), so it's typed only once.
  const [zipCode, setZipCodeState] = useState(() =>
    typeof window === "undefined" ? "" : readSavedZip(),
  );
  const setZipCode = (zip: string) => {
    setZipCodeState(zip);
    saveZip(zip);
  };
  const [address, setAddress] = useTabState("address");
  const [name, setName] = useTabState("name");
  const [email, setEmail] = useTabState("email");
  const [phone, setPhone] = useTabState("phone");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // If the browser restores this page from the back-forward cache (e.g.
    // the customer hits "back" from Square without paying), it resurrects
    // whatever state was frozen when we navigated away — including
    // "submitting", which would otherwise leave the button stuck reading
    // "Redirecting to payment…" forever even though nothing is happening.
    function handlePageShow(event: PageTransitionEvent) {
      if (event.persisted) {
        setSubmitting(false);
      }
    }
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  // A single event with no other events on the same date has a unique enough
  // date to key on, but two events can share a date (different venues), so
  // selection is tracked by array index rather than date.
  // Switching keeps the ZIP, address and contact details; only the
  // day/event (which differ between pickup and delivery) start over.
  function handleTopChoiceChange(choice: TopChoice) {
    setTopChoice(choice);
    setPickupChoice(null);
    setSelectedEventIndex(null);
    setSelectedDate(null);
    setError(null);
  }
  function handlePickupChoiceChange(choice: PickupChoice) {
    setPickupChoice(choice);
    setSelectedEventIndex(null);
    setSelectedDate(null);
  }

  // Sauces (free, per-box, and any extras bought directly from the cart)
  // are already folded into each cart item's own price — see
  // cart-context.tsx and CartClient — so there's no separate sauce math
  // here.
  const grandTotalCents = totalCents;
  // A Holiday Table in the cart means free delivery, whatever the total.
  const promoFreeDelivery = cartHasHolidayFreeDelivery(items);

  // Looked up live as the customer types their ZIP — a zone's postalCodes
  // list is the same data the price picker used to make them choose from
  // manually; matching against it directly means one address entry instead
  // of "pick your zone, then also type your address" as two separate steps.
  const matchedZone = useMemo(
    () => findZoneByZip(deliveryZones, zipCode),
    [zipCode, deliveryZones],
  );
  // Holiday bundles can't be scheduled after the promotion.
  const lastDate = lastFulfillmentDate(items);
  const eventOptions = events
    .map((event, index) => ({ event, index }))
    .filter(({ event }) => !lastDate || event.date <= lastDate);
  const matchedZoneFeeCents = matchedZone
    ? computeDeliveryFeeCents(matchedZone, grandTotalCents, promoFreeDelivery)
    : null;

  const selection = useMemo(() => {
    if (topChoice === "pickup" && pickupChoice === "kitchen" && selectedDate) {
      return { kind: "kitchen" as const, date: selectedDate };
    }
    if (
      topChoice === "pickup" &&
      pickupChoice === "event" &&
      selectedEventIndex !== null
    ) {
      const event = events[selectedEventIndex];
      return event ? { kind: "event" as const, event } : null;
    }
    if (topChoice === "delivery" && matchedZone && address.trim() && selectedDate) {
      return { kind: "delivery" as const, zone: matchedZone, date: selectedDate };
    }
    return null;
  }, [
    topChoice,
    pickupChoice,
    selectedEventIndex,
    selectedDate,
    matchedZone,
    address,
    events,
  ]);

  // Counted in the total as soon as the ZIP is recognized, so the total
  // always matches the delivery price shown above it.
  const showDeliveryFee = topChoice === "delivery" && matchedZoneFeeCents !== null;
  const deliveryFeeCents = showDeliveryFee ? (matchedZoneFeeCents ?? 0) : 0;

  // What's still missing before paying, said on the page instead of hiding
  // the button.
  const missing: string[] = [];
  if (topChoice === "delivery") {
    if (!matchedZone) missing.push("a ZIP code we deliver to");
    if (!address.trim()) missing.push("your street address");
    if (!selectedDate) missing.push("a delivery day");
  } else if (topChoice === "pickup") {
    if (!pickupChoice) missing.push("where to pick up");
    else if (pickupChoice === "event" && selectedEventIndex === null)
      missing.push("a pop-up");
    else if (pickupChoice === "kitchen" && !selectedDate)
      missing.push("a pickup day");
  }
  // Tax applies to the whole order Square actually builds — merchandise
  // plus the delivery line item, not just the merchandise subtotal — so
  // it's computed on top of both here, matching the scope: "ORDER" tax
  // Square itself applies (see createPaymentLink). This is an ESTIMATE for
  // the customer to see before paying; Square computes the real, final
  // amount when the order is actually created.
  //
  // Promotion discounts (lib/promotions.ts) come off the merchandise first,
  // so tax is charged on the discounted amount. The delivery fee, and the
  // free-delivery threshold above, are measured on the pre-discount total
  // (grandTotalCents) on purpose: a sale shouldn't cost anyone free delivery.
  const promo = applyPromotions(items);
  const preTaxTotalCents =
    grandTotalCents - promo.totalDiscountCents + deliveryFeeCents;
  const taxCents = taxRate ? Math.round(preTaxTotalCents * taxRate) : 0;
  const orderTotalCents = preTaxTotalCents + taxCents;

  if (items.length === 0) {
    return (
      <section className="mx-auto w-full max-w-3xl flex-1 px-6 py-8 sm:py-10">
        <h1 className="font-display text-4xl font-semibold text-maroon">
          Checkout
        </h1>
        <p className="mt-3 text-maroon/70">Your cart is empty.</p>
        <Link
          href="/shop"
          className="mt-6 inline-block rounded-full bg-terracotta px-6 py-3 font-semibold text-background transition-colors hover:bg-rust"
        >
          Shop the Menu
        </Link>
      </section>
    );
  }

  async function handlePaidSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selection) return;

    const trimmedEmail = email.trim();
    if (!EMAIL_RE.test(trimmedEmail)) {
      setError(
        "That email address looks incomplete — please include a domain, like name@example.com.",
      );
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items,
          totalCents: grandTotalCents,
          customerName: name.trim(),
          customerEmail: trimmedEmail,
          customerPhone: phone.trim(),
          fulfillment:
            selection.kind === "event"
              ? {
                  kind: "event",
                  eventDate: selection.event.date,
                  venue: selection.event.venue,
                }
              : selection.kind === "kitchen"
                ? { kind: "kitchen", date: selection.date }
                : {
                    kind: "delivery",
                    zoneId: selection.zone.id,
                    address: `${address}, ${zipCode}`,
                    date: selection.date,
                  },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong");
      trackCheckoutSubmitted(items, selection.kind);
      // Cart stays intact until payment is actually confirmed — cleared on
      // /checkout/success once Square redirects back after a real charge.
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setSubmitting(false);
    }
  }

  const deliveryHours = commonHours(weekendOptions, "delivery");
  const kitchenHours = commonHours(weekendOptions, "kitchen");
  const openDates = (mode: "delivery" | "kitchen") =>
    weekendOptions.filter((o) => o[mode].available).map((o) => o.date);
  const deliverySchedule = scheduleSummary(openDates("delivery"));
  const kitchenSchedule = scheduleSummary(openDates("kitchen"));
  const inputClass =
    "rounded-xl border border-maroon/20 bg-background px-4 py-3 text-maroon placeholder:text-maroon/35";

  return (
    <section className="mx-auto w-full max-w-3xl flex-1 px-6 py-8 sm:py-10">
      <h1 className="font-display text-4xl font-semibold text-maroon">
        Checkout
      </h1>

      <div className="mt-8">
        <p className="text-sm font-medium text-maroon/70">
          How would you like to get your order?
        </p>
        <div className="mt-2">
          <PillGroup
            options={[
              { value: "pickup", label: "Pickup" },
              ...(deliveryZones.length > 0
                ? [{ value: "delivery" as TopChoice, label: "Delivery" }]
                : []),
            ]}
            value={topChoice}
            onChange={handleTopChoiceChange}
          />
        </div>
        {topChoice === "delivery" && (
          <p className="mt-2 text-sm text-maroon/70">
            {deliverySchedule}
            {deliveryHours ? `, ${deliveryHours}` : ""} ·
            free from $120 ·{" "}
            <Link href="/delivery" className="font-semibold text-terracotta hover:text-rust">
              Where we deliver
            </Link>
          </p>
        )}
        {topChoice === "pickup" && (
          <p className="mt-2 text-sm text-maroon/70">
            Always free · at our kitchen in {PICKUP_AREA_FULL} or at a pop-up
          </p>
        )}
      </div>

      {topChoice === "delivery" && (
        <>
          <Step n={1} title="Where">
            <div className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                autoComplete="postal-code"
                aria-label="ZIP code"
                value={zipCode}
                onChange={(e) => setZipCode(normalizeZip(e.target.value))}
                placeholder="ZIP"
                className={`${inputClass} w-24 shrink-0`}
              />
              <input
                type="text"
                autoComplete="street-address"
                aria-label="Street address and apartment"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street address, apt #"
                className={`${inputClass} min-w-0 flex-1`}
              />
            </div>
            {zipCode.length === 5 &&
              (matchedZone ? (
                <div className="mt-3 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3 rounded-2xl bg-cream px-4 py-3 text-maroon">
                    <span className="text-sm">
                      Delivery to{" "}
                      <strong>
                        {matchedZone.neighborhood}, {matchedZone.borough}
                      </strong>
                    </span>
                    <span className="shrink-0 text-lg font-semibold">
                      {matchedZoneFeeCents === 0 ? (
                        <span className="font-bold text-green-600">Free</span>
                      ) : (
                        formatPrice(matchedZoneFeeCents)
                      )}
                    </span>
                  </div>
                  {promoFreeDelivery ? (
                    <p className="rounded-2xl border border-green-200 bg-green-100 px-4 py-3 text-sm font-semibold text-green-700">
                      🎄 Free delivery, included with your Holiday Table.
                    </p>
                  ) : (
                    matchedZone.priceCents > 0 && (
                      <FreeDeliveryProgress subtotalCents={grandTotalCents} />
                    )
                  )}
                </div>
              ) : (
                <div className="mt-3 flex flex-col gap-2 rounded-2xl bg-red-50 px-4 py-3">
                  <p className="text-sm text-red-700">
                    We don&rsquo;t deliver to {zipCode} yet. Pickup is free,
                    or message us and we&rsquo;ll see what we can do.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleTopChoiceChange("pickup")}
                      className="rounded-full border border-maroon/30 bg-background px-4 py-1.5 text-sm font-semibold text-maroon transition-colors hover:bg-maroon/5"
                    >
                      Switch to Pickup
                    </button>
                    <a
                      href={whatsAppUrl(
                        `Hi! I'd like to place a delivery order but I'm not sure you deliver to my ZIP code (${zipCode}). Can you help?`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full border border-maroon/30 bg-background px-4 py-1.5 text-sm font-semibold text-maroon transition-colors hover:bg-maroon/5"
                    >
                      Message on WhatsApp
                    </a>
                  </div>
                </div>
              ))}
          </Step>
          <Step n={2} title="When">
            <WeekendDatePicker
              options={weekendOptions}
              mode="delivery"
              value={selectedDate}
              onChange={setSelectedDate}
              lastDate={lastDate}
            />
          </Step>
        </>
      )}

      {topChoice === "pickup" && (
        <>
          <Step n={1} title="Where">
            <PillGroup
              options={[
                ...(eventOptions.length > 0
                  ? [{ value: "event" as PickupChoice, label: "At a pop-up" }]
                  : []),
                { value: "kitchen", label: "At our kitchen" },
              ]}
              value={pickupChoice}
              onChange={handlePickupChoiceChange}
            />
            {pickupChoice === "kitchen" && (
              <p className="mt-2 text-sm text-maroon/70">
                {PICKUP_AREA_FULL}. {PICKUP_ADDRESS_NOTE}
              </p>
            )}
          </Step>
          {pickupChoice && (
            <Step n={2} title="When">
              {pickupChoice === "event" ? (
                <select
                  aria-label="Pick a pop-up"
                  value={selectedEventIndex ?? ""}
                  onChange={(e) => setSelectedEventIndex(Number(e.target.value))}
                  className={`${inputClass} w-full`}
                >
                  <option value="" disabled>
                    Choose a pop-up…
                  </option>
                  {eventOptions.map(({ event, index }) => (
                    <option key={index} value={index}>
                      {formatEventOptionLabel(event)}
                    </option>
                  ))}
                </select>
              ) : (
                <>
                  <p className="mb-2 text-sm text-maroon/70">
                    {kitchenSchedule}
                    {kitchenHours ? `, ${kitchenHours}` : ""}, except pop-up
                    days.
                  </p>
                  <WeekendDatePicker
                    options={weekendOptions}
                    mode="kitchen"
                    value={selectedDate}
                    onChange={setSelectedDate}
                    lastDate={lastDate}
                  />
                </>
              )}
            </Step>
          )}
        </>
      )}

      {topChoice && (
        <form onSubmit={handlePaidSubmit}>
          <Step n={topChoice === "pickup" && !pickupChoice ? 2 : 3} title="Your details">
            <div className="flex flex-col gap-3">
              <ContactFields
                name={name}
                setName={setName}
                email={email}
                setEmail={setEmail}
                phone={phone}
                setPhone={setPhone}
                inputClass={inputClass}
              />
            </div>
          </Step>

          <div className="mt-8 rounded-3xl bg-cream p-6">
            <div className="flex flex-col gap-1 text-sm text-maroon/70">
              <div className="flex items-center justify-between">
                <span>Items</span>
                <span>{formatPrice(grandTotalCents)}</span>
              </div>
              {promo.discounts.map((d) => (
                <div
                  key={d.name}
                  className="flex items-start justify-between gap-3 font-medium text-green-700"
                >
                  <span>{d.name}</span>
                  <span className="shrink-0">−{formatPrice(d.amountCents)}</span>
                </div>
              ))}
              {showDeliveryFee && matchedZone && (
                <div className="flex items-center justify-between">
                  <span>Delivery · {matchedZone.neighborhood}</span>
                  <span>
                    {deliveryFeeCents === 0 ? (
                      <span className="font-bold text-green-600">Free</span>
                    ) : (
                      formatPrice(deliveryFeeCents)
                    )}
                  </span>
                </div>
              )}
              {taxRate != null && (
                <div className="flex items-center justify-between">
                  <span>
                    {taxName ?? "Tax"} ({(Math.round(taxRate * 10000) / 100).toFixed(3).replace(/0+$/, "")}%)
                  </span>
                  <span>{formatPrice(taxCents)}</span>
                </div>
              )}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-maroon/10 pt-3 text-lg font-semibold text-maroon">
              <span>Total</span>
              <span>{formatPrice(orderTotalCents)}</span>
            </div>
          </div>

          {error && (
            <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4">
              <p className="text-sm font-medium text-red-700">{error}</p>
              <p className="mt-1 text-sm text-red-700/80">
                Running into this more than once? We can take your order
                directly instead.
              </p>
              <a
                href={whatsAppUrl(
                  `Hi! I ran into an error trying to check out on the website: "${error}"`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-block rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700"
              >
                Message us on WhatsApp
              </a>
            </div>
          )}

          {missing.length > 0 && (
            <p className="mt-4 text-center text-sm text-maroon/70">
              Add {missing.join(", ").replace(/, ([^,]*)$/, " and $1")} to continue.
            </p>
          )}
          <button
            type="submit"
            disabled={submitting || !selection}
            className="mt-3 w-full rounded-full bg-terracotta px-6 py-3.5 font-semibold text-background transition-colors hover:bg-rust disabled:cursor-not-allowed disabled:bg-terracotta/45"
          >
            {submitting
              ? "Redirecting to payment…"
              : `Pay ${formatPrice(orderTotalCents)}`}
          </button>
        </form>
      )}
    </section>
  );
}

function ContactFields({
  name,
  setName,
  email,
  setEmail,
  phone,
  setPhone,
  inputClass,
}: {
  name: string;
  setName: (v: string) => void;
  email: string;
  setEmail: (v: string) => void;
  phone: string;
  setPhone: (v: string) => void;
  inputClass: string;
}) {
  return (
    <>
      <label className="block text-sm font-medium text-maroon/70">
        Name
        <input
          type="text"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={100}
          className={`${inputClass} mt-1 w-full`}
        />
      </label>
      <label className="block text-sm font-medium text-maroon/70">
        Email
        <input
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          // type="email" alone accepts "name@gmail" (no TLD required per the
          // HTML spec) — this pattern is a second, stricter native check,
          // on top of the JS check in handlePaidSubmit.
          pattern="[^\s@]+@[^\s@]+\.[^\s@]+"
          title="Include a domain, like name@example.com"
          className={`${inputClass} mt-1 w-full`}
        />
      </label>
      <label className="block text-sm font-medium text-maroon/70">
        Phone <span className="font-normal text-maroon/50">(we confirm on WhatsApp)</span>
        <input
          type="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          required
          minLength={10}
          className={`${inputClass} mt-1 w-full`}
        />
      </label>
    </>
  );
}
