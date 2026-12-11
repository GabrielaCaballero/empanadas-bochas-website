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
    image: "/photos/gift-box-2.webp",
    name: "Gift Box",
    price: "$60",
    detail: "12 empanadas + 3 gift alfajores",
  },
  {
    id: HOLIDAY_TABLE_ID,
    image: "/photos/holiday-table-2.webp",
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
        <p className="hidden max-w-xl text-lg text-cream/85 sm:block [@media(max-height:820px)]:sm:hidden">
          Homemade the way abuela taught us. Pick your flavors, we bring the
          alfajores.
        </p>

        {/* Photo-first bundle tiles that sit ON the hero: see-through frosted
            glass, the photo slightly faded and the text right on the glass.
            Hovering (desktop) or tapping (phone) "selects" a tile: gold ring,
            photo to full color, a small lift. Two across on phones, so both
            bundles are visible at once; on very narrow screens (under 360px)
            they stack, photo on the left, instead of getting squeezed. */}
        <div className="mt-1 grid w-full grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:mt-2 sm:gap-5">
          {BUNDLES.map((b, i) => (
            <Link
              key={b.id}
              href={`/shop/${b.id}`}
              className="bundle-pop group flex flex-row overflow-hidden min-[360px]:flex-col rounded-2xl bg-cream/10 text-left ring-1 ring-cream/30 backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:bg-cream/15 hover:ring-cream/70 focus-visible:-translate-y-1 focus-visible:ring-2 focus-visible:ring-cream/80 focus-visible:outline-none active:scale-[0.98] active:ring-cream/70"
              style={{ animationDelay: `${0.15 + i * 0.15}s` }}
            >
              <span className="relative block w-28 shrink-0 overflow-hidden min-[360px]:aspect-[4/3] min-[360px]:w-full sm:aspect-[16/10] [@media(max-height:820px)]:sm:aspect-[2/1]">
                <Image
                  src={b.image}
                  alt=""
                  fill
                  className="object-cover opacity-80 transition duration-500 group-hover:scale-105 group-hover:opacity-100 group-focus-visible:opacity-100 group-active:opacity-100"
                  sizes="(min-width: 640px) 380px, (min-width: 360px) 50vw, 112px"
                />
              </span>
              <span className="flex flex-1 flex-col gap-0.5 p-3 sm:p-4">
                <span className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between sm:gap-x-2">
                  <span className="font-display text-base leading-tight font-semibold text-cream transition-colors sm:text-2xl">
                    {b.name}
                  </span>
                  <span className="font-display text-base font-bold text-cream sm:text-2xl">
                    {b.price}
                  </span>
                </span>
                <span className="text-xs leading-snug text-cream/80 sm:text-sm">
                  {b.detail}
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
