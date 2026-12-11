import Image from "next/image";
import Link from "next/link";
import { formatPrice, type CatalogItem } from "@/lib/square";
import { isGiftBoxName, isHolidayTableName } from "@/lib/promotions";

// The photo-card grid used by every product section (Empanadas, Alfajores).
// Product pages themselves stay at /shop/[id] regardless of section, so
// existing product links and search results keep working.
export default function ProductGrid({
  items,
  hasTax,
}: {
  items: CatalogItem[];
  hasTax: boolean;
}) {
  return (
    <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => {
        const price = formatPrice(item.variations[0]?.priceCents ?? null);
        // The holiday bundles only reach this grid while the promotion runs
        // (see getShopProducts), so their badges need no date check here.
        const badge = isHolidayTableName(item.name)
          ? "🎄 Free delivery"
          : isGiftBoxName(item.name)
            ? "🎁 Holiday special"
            : null;

        return (
          <Link
            key={item.id}
            href={`/shop/${item.id}`}
            className={`group relative block aspect-[16/11] overflow-hidden sm:aspect-[5/6] rounded-3xl bg-cream shadow-sm transition-shadow duration-300 hover:shadow-xl ${
              badge ? "ring-2 ring-inset ring-terracotta" : ""
            }`}
          >
            {/* The photo fills most of the card by default and grows to
                cover the whole thing on hover, so the caption below
                becomes an overlay sitting on top of it (see the scrim +
                caption below) instead of two separate zones. */}
            <div className="absolute inset-x-0 top-0 h-[calc(100%-4.5rem)] overflow-hidden sm:h-[72%] transition-[height] duration-500 ease-out group-hover:h-full sm:group-hover:h-full">
              {item.imageUrl && (
                <Image
                  src={item.imageUrl}
                  alt={item.name}
                  fill
                  className="object-cover"
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                />
              )}
              {badge && (
                <span className="absolute left-3 top-3 z-10 flex items-center gap-1 rounded-full bg-terracotta px-3 py-1.5 text-xs font-bold tracking-wide text-background shadow-lg">
                  {badge}
                </span>
              )}
            </div>

            {/* Dark scrim so the caption stays legible once it's sitting
                on top of the now-expanded photo instead of the cream
                card background. */}
            <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/80 via-black/25 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

            <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
              <h2 className="font-display text-base font-semibold text-maroon transition-colors sm:text-lg duration-300 group-hover:text-background">
                {item.name.trim()}
              </h2>
              <p className="mt-0.5 font-medium text-terracotta transition-colors duration-300 group-hover:text-cream">
                {price ?? "Ask for pricing"}
                {price && hasTax && (
                  <span className="ml-1 text-xs font-normal text-maroon/50 transition-colors duration-300 group-hover:text-cream/70">
                    + tax
                  </span>
                )}
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
