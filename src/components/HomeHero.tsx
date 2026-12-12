import Image from "next/image";
import Link from "next/link";
import {
  GIFT_BOX_ID,
  HOLIDAY_TABLE_ID,
  isPromoActive,
  PROMO_THROUGH_LABEL,
} from "@/lib/promotions";
import { Lights, Snow } from "@/components/HolidayDecor";

// The home page's first screen. While a promotion runs (lib/promotions.ts) it
// leads with the holiday bundles, with falling snow and twinkling lights;
// when the promotion ends it goes back to the regular hero by itself.
//
// Built phone-first: on a phone the whole offer (headline, both bundles, the
// main button) fits on the first screen without scrolling.

const BUNDLES = [
  {
    id: GIFT_BOX_ID,
    name: "Gift Box",
    price: "$60",
    detail: "12 empanadas + 3 gift alfajores",
  },
  {
    id: HOLIDAY_TABLE_ID,
    name: "Holiday Table",
    price: "$110",
    detail: "24 empanadas + 6 alfajores + free delivery",
  },
];

function HolidayHero() {
  return (
    // No fixed height: the section is at least one screen tall and grows with its
    // content, so nothing is ever cut off on short laptop screens.
    <section className="relative flex min-h-[calc(100svh-4rem)] w-full items-center justify-center overflow-hidden sm:min-h-[600px]">
      <Image
        src="/photos/empanada-2.webp"
        alt="Box of Empanadas Bochas empanadas"
        fill
        priority
        className="object-cover"
        sizes="100vw"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-maroon/70 via-maroon/75 to-maroon/85" />
      <Lights />
      <Snow />

      <div className="relative z-10 flex w-full max-w-3xl flex-col items-center gap-4 px-5 py-10 text-center text-cream sm:gap-5 sm:px-6 sm:py-14">
        <span className="rounded-full bg-terracotta px-3 py-1 text-[10px] font-bold whitespace-nowrap uppercase text-background shadow-lg min-[360px]:px-4 min-[360px]:text-xs min-[360px]:tracking-wide sm:text-sm">
          ⏳ Holiday specials · through {PROMO_THROUGH_LABEL}
        </span>
        <h1 className="font-display text-[2.1rem] leading-tight font-semibold sm:text-6xl [@media(max-height:820px)]:sm:text-5xl">
          Empanadas for the holiday table
        </h1>
        <p className="hidden max-w-xl text-lg text-cream/85 sm:block">
          Homemade the way abuela taught us. Pick your flavors, we bring the
          alfajores.
        </p>

        {/* The two bundles as slim see-through rows: name, what's inside,
            price. No photos here: the hero's background already shows the
            empanadas, and each bundle's own page has its photo. Hover or tap
            brightens the row. Stacked on phones, side by side from tablets. */}
        <div className="mt-1 grid w-full max-w-2xl grid-cols-1 gap-2.5 sm:mt-2 sm:grid-cols-2 sm:gap-4">
          {BUNDLES.map((b, i) => (
            <Link
              key={b.id}
              href={`/shop/${b.id}`}
              className="bundle-pop group flex items-center justify-between gap-3 rounded-2xl bg-cream/10 px-4 py-3 text-left ring-1 ring-cream/30 backdrop-blur-md transition duration-300 hover:bg-cream/15 hover:ring-cream/70 focus-visible:ring-2 focus-visible:ring-cream/80 focus-visible:outline-none active:scale-[0.98] active:ring-cream/70 sm:px-5 sm:py-4"
              style={{ animationDelay: `${0.15 + i * 0.15}s` }}
            >
              <span className="min-w-0">
                <span className="block font-display text-lg leading-tight font-semibold text-cream sm:text-xl">
                  {b.name}
                </span>
                <span className="mt-0.5 block text-xs leading-snug text-cream/75 sm:text-sm">
                  {b.detail}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1.5 font-display text-lg font-bold text-cream sm:text-xl">
                {b.price}
                <span
                  aria-hidden="true"
                  className="text-cream/60 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-cream"
                >
                  ›
                </span>
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-1 flex w-full flex-col gap-2 sm:mt-2 sm:w-auto sm:flex-row">
          <Link
            href="/shop"
            className="rounded-full bg-terracotta px-6 py-3.5 font-semibold text-background shadow-lg transition-colors hover:bg-rust"
          >
            Shop the Menu
          </Link>
          <Link
            href="/events"
            className="rounded-full border border-cream/50 px-6 py-3 font-semibold text-cream transition-colors hover:bg-cream/10"
          >
            Find Us This Month
          </Link>
        </div>
      </div>
    </section>
  );
}

function RegularHero() {
  return (
    <section className="relative flex h-[85vh] min-h-[560px] w-full items-center justify-center overflow-hidden">
      <Image
        src="/photos/empanada-2.webp"
        alt="Box of Empanadas Bochas empanadas"
        fill
        priority
        className="object-cover"
        sizes="100vw"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-maroon/45 via-maroon/70 to-maroon/45" />

      <div className="relative z-10 flex flex-col items-center gap-6 px-6 text-center text-cream">
        <span className="rounded-full bg-cream/15 px-4 py-1 text-sm font-medium ring-1 ring-cream/40 backdrop-blur-sm">
          Homemade · Argentina to NYC
        </span>
        <h1 className="max-w-2xl font-display text-4xl font-semibold sm:text-6xl">
          Empanadas made the way abuela taught us
        </h1>
        <p className="max-w-xl text-lg text-cream/85">
          Find us pouring beers and slinging empanadas at breweries around
          NYC, or order ahead for pickup and delivery.
        </p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <Link
            href="/shop"
            className="rounded-full bg-terracotta px-6 py-3 font-semibold text-background transition-colors hover:bg-rust"
          >
            Shop the Menu
          </Link>
          <Link
            href="/events"
            className="rounded-full border border-cream/50 px-6 py-3 font-semibold text-cream transition-colors hover:bg-cream/10"
          >
            Find Us This Month
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function HomeHero() {
  return isPromoActive() ? <HolidayHero /> : <RegularHero />;
}
