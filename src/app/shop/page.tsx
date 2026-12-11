import { Suspense } from "react";
import type { Metadata } from "next";
import { getActiveSalesTax } from "@/lib/square";
import { getShopProducts } from "@/lib/shop-products";
import ShopTabs from "@/components/ShopTabs";
import { Lights } from "@/components/HolidayDecor";
import { isPromoActive } from "@/lib/promotions";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Shop",
  description:
    "Order homemade Argentine empanadas and alfajores online in NYC. Boxes of 3, 6, or 12, singles, sweets, and sauces. Pickup or delivery.",
  alternates: { canonical: "/shop" },
};

export default async function ShopPage() {
  const [items, salesTax] = await Promise.all([
    getShopProducts(),
    getActiveSalesTax(),
  ]);

  // Christmas touch while the holiday promotion runs: lights across the top
  // of the page and snow on the banner (see ShopTabs). The bundles
  // themselves lead the product list (see getShopProducts).
  const festive = isPromoActive();

  return (
    <>
      {festive && (
        <div className="relative h-7 w-full overflow-hidden">
          <Lights />
        </div>
      )}
      <section className="mx-auto w-full max-w-6xl flex-1 px-6 py-8 sm:py-10">
        <h1 className="font-display text-4xl font-semibold text-maroon">
          Shop
        </h1>
        {/* useSearchParams inside ShopTabs needs a Suspense boundary so the
          rest of the page can stay statically cached. */}
        <Suspense>
          <ShopTabs
            items={items}
            hasTax={Boolean(salesTax)}
            festive={festive}
          />
        </Suspense>
      </section>
    </>
  );
}
