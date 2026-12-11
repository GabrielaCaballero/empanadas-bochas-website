"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/lib/cart-context";
import type { CatalogItem } from "@/lib/square";
import { findFlavorInfo } from "@/lib/flavor-info";
import { VegBadge } from "@/components/AllergenLegend";
import { trackAddedToCart, trackProductViewed } from "@/lib/analytics";
import { CART_ADDED_EVENT } from "@/lib/cart-context";
import { MAX_LINE_QUANTITY } from "@/lib/cart-rules";
import { isPromoActive } from "@/lib/promotions";

// Where each sparkle flies when something is added: x, y (px), spin. The
// glyphs are Christmas-themed while the holiday promotion runs.
const SPARKLE_PATHS = [
  [-80, -44, -30], [-46, -70, 20], [0, -80, 0], [46, -68, -20],
  [82, -40, 30], [-90, 6, -10], [92, 4, 12], [-64, 38, 15],
  [66, 40, -15], [0, 52, 10],
] as const;
const HOLIDAY_GLYPHS = ["🎄", "🎁", "❄️", "⭐", "🔔", "🎅", "❄️", "🎄", "⭐", "🎁"];
const REGULAR_GLYPHS = ["✨", "⭐", "✨", "⭐", "✨", "✨", "⭐", "✨", "⭐", "✨"];

export default function AddToCart({ item }: { item: CatalogItem }) {
  const { addItem } = useCart();

  // This picker sits on every product page, so it reports the page view.
  useEffect(() => {
    trackProductViewed(item.name.trim(), item.variations[0]?.priceCents ?? null);
  }, [item]);
  // How many flavors to pick comes straight from Square (the item's
  // "Choose your flavors" limit): 12 for a Box of 12, 24 for the Holiday
  // Table, and so on.
  const required = item.requiredFlavorCount ?? 0;
  const hasFlavors = Boolean(item.flavors?.length && required > 0);
  const hasVariantChoice = !hasFlavors && item.variations.length > 1;

  const [selectedVariationId, setSelectedVariationId] = useState(
    item.variations[0]?.id ?? "",
  );
  const selectedVariation =
    item.variations.find((v) => v.id === selectedVariationId) ??
    item.variations[0];
  const price = selectedVariation?.priceCents ?? 0;

  const [flavorCounts, setFlavorCounts] = useState<Record<string, number>>({});
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const [lastAddedCount, setLastAddedCount] = useState(0);
  // Bumped on every add, to replay the button's pop + sparkle animation.
  const [burst, setBurst] = useState(0);
  // Christmas version of that animation while the holiday promotion runs.
  // Only used after a click, so server and browser never disagree on it.
  const holiday = isPromoActive();

  const totalFlavorsSelected = Object.values(flavorCounts).reduce(
    (a, b) => a + b,
    0,
  );
  const canAdd = hasFlavors ? totalFlavorsSelected === required : true;
  const selectedEntries = Object.entries(flavorCounts).filter(
    ([, count]) => count > 0,
  );

  function changeFlavor(flavor: string, delta: number) {
    setFlavorCounts((prev) => {
      const current = prev[flavor] ?? 0;
      if (delta > 0 && totalFlavorsSelected >= required) return prev;
      return { ...prev, [flavor]: Math.max(0, current + delta) };
    });
    setJustAdded(false);
  }

  function handleAdd() {
    const name = hasVariantChoice
      ? `${item.name.trim()} - ${selectedVariation?.name}`
      : item.name.trim();

    const added = {
      itemId: item.id,
      variationId: selectedVariation?.id ?? "",
      name,
      unitPriceCents: price,
      quantity: hasFlavors ? 1 : quantity,
      flavors: hasFlavors ? flavorCounts : undefined,
    };
    addItem(added);
    trackAddedToCart(added);
    setBurst((n) => n + 1);
    // Tells the navbar to bounce the cart count (see Navbar.tsx).
    window.dispatchEvent(new Event(CART_ADDED_EVENT));
    setLastAddedCount(hasFlavors ? required : quantity);
    setJustAdded(true);
    setFlavorCounts({});
    setQuantity(1);
  }

  return (
    <div>
      {hasFlavors ? (
        <div className="mt-8">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-medium text-maroon/60">
              Choose your flavors
            </h2>
            <span className="text-sm font-semibold text-maroon">
              {totalFlavorsSelected}/{required}
            </span>
          </div>

          <div className="mt-3 flex flex-col gap-2">
            {item.flavors!.map((flavor) => {
              const info = findFlavorInfo(flavor);
              const count = flavorCounts[flavor] ?? 0;
              return (
                <div
                  key={flavor}
                  className={`flex items-center gap-3 rounded-2xl border p-2 transition-colors ${
                    count > 0
                      ? "border-terracotta bg-terracotta/5"
                      : "border-maroon/10"
                  }`}
                >
                  <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-cream">
                    {info?.image && (
                      <Image
                        src={info.image}
                        alt={flavor}
                        fill
                        className="object-cover"
                        sizes="44px"
                      />
                    )}
                  </div>
                  <span className="flex flex-1 items-center gap-1.5 text-sm font-medium text-maroon">
                    {flavor}
                    {info?.vegetarian && <VegBadge />}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => changeFlavor(flavor, -1)}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-maroon/30 text-maroon"
                    >
                      −
                    </button>
                    <span className="w-4 text-center text-maroon">
                      {count}
                    </span>
                    <button
                      type="button"
                      onClick={() => changeFlavor(flavor, 1)}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-maroon/30 text-maroon"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {selectedEntries.length > 0 && (
            <div className="mt-3 rounded-xl bg-cream px-4 py-2 text-sm text-maroon/80">
              <span className="font-medium text-maroon">
                Selected flavors:{" "}
              </span>
              {selectedEntries
                .map(([flavor, count]) => `${count}x ${flavor}`)
                .join(", ")}
            </div>
          )}

          {/* One link instead of a detailed breakdown under every flavor —
              per the business: customers don't read per-item detail, the
              general allergen info already covers what people actually
              ask about, and more detail just invites more questions. */}
          <Link
            href="/#flavors"
            className="mt-3 inline-block text-sm font-medium text-terracotta hover:text-rust"
          >
            See full flavor descriptions →
          </Link>
        </div>
      ) : (
        <div className="mt-8 flex flex-col gap-4">
          {hasVariantChoice && (
            <div>
              <h2 className="text-sm font-medium text-maroon/60">
                Choose an option
              </h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {item.variations.map((variation) => (
                  <button
                    key={variation.id}
                    type="button"
                    onClick={() => setSelectedVariationId(variation.id)}
                    className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                      variation.id === selectedVariationId
                        ? "border-terracotta bg-terracotta text-background"
                        : "border-maroon/30 text-maroon hover:bg-maroon/5"
                    }`}
                  >
                    {variation.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-maroon/30 text-maroon"
            >
              −
            </button>
            <span className="w-6 text-center text-maroon">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(MAX_LINE_QUANTITY, q + 1))}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-maroon/30 text-maroon"
            >
              +
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        disabled={!canAdd}
        onClick={handleAdd}
        className={`relative mt-6 w-full overflow-visible rounded-full px-6 py-3.5 font-semibold text-background transition-colors disabled:cursor-not-allowed sm:w-auto ${
          justAdded
            ? "bg-green-700 hover:bg-green-800"
            : "bg-terracotta hover:bg-rust disabled:opacity-40"
        }`}
      >
        {holiday && burst > 0 && (
          <span
            key={`shine-${burst}`}
            aria-hidden="true"
            className="candy-shine pointer-events-none absolute inset-0 overflow-hidden rounded-full"
          />
        )}
        {/* A new key replays the pop + sparkles on every add, without
            re-creating the button itself (which would drop keyboard focus). */}
        <span key={burst} className={`relative inline-block ${burst > 0 ? "add-pop" : ""}`}>
        {justAdded
          ? `${holiday ? "🎄" : "✓"} Added!`
          : "Add to Cart"}
        {burst > 0 &&
          SPARKLE_PATHS.map(([dx, dy, rot], i) => (
            <span
              key={i}
              aria-hidden="true"
              className="sparkle"
              style={
                {
                  "--dx": `${dx}px`,
                  "--dy": `${dy}px`,
                  "--rot": `${rot}deg`,
                } as React.CSSProperties
              }
            >
              {(holiday ? HOLIDAY_GLYPHS : REGULAR_GLYPHS)[i]}
            </span>
          ))}
        </span>
      </button>

      {justAdded && (
        <div className="mt-4 flex flex-col gap-3 rounded-2xl bg-cream px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <span className="flex items-center gap-2 text-sm font-medium text-maroon">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-terracotta text-background">
              ✓
            </span>
            Added {lastAddedCount} to cart
          </span>
          <div className="flex shrink-0 items-center justify-between gap-4">
            <Link
              href="/shop"
              className="text-sm font-medium text-maroon/60 hover:text-maroon"
            >
              Keep shopping
            </Link>
            <Link
              href="/cart"
              className="rounded-full bg-terracotta px-4 py-2 text-sm font-semibold text-background transition-colors hover:bg-rust"
            >
              View Cart
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
