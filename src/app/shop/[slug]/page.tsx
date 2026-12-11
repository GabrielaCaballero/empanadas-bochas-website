import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { getCatalogItems, getActiveSalesTax, formatPrice } from "@/lib/square";
import { getShopProducts } from "@/lib/shop-products";
import AddToCart from "@/components/AddToCart";
import Accordion from "@/components/Accordion";
import AllergenLegend from "@/components/AllergenLegend";
import { sectionOf } from "@/lib/catalog-sections";
import {
  isGiftBoxName,
  isHolidayTableName,
  PROMO_THROUGH_LABEL,
} from "@/lib/promotions";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const items = await getShopProducts();
  const item = items.find((i) => i.id === slug);
  if (!item) return {};

  const name = item.name.trim();
  const description =
    item.description ??
    `Order ${name} online from Empanadas Bochas — homemade Argentine empanadas in NYC, pickup or delivery.`;

  return {
    title: name,
    description,
    alternates: { canonical: `/shop/${item.id}` },
    openGraph: item.imageUrl
      ? { title: name, description, images: [item.imageUrl] }
      : { title: name, description },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const items = await getShopProducts();
  const item = items.find((i) => i.id === slug);

  if (!item) {
    // Alfajor flavors are split into their own pages (see shop-products.ts),
    // so the old single-alfajor URL no longer exists; send it to the shelf.
    const original = await getCatalogItems();
    if (original.some((i) => i.id === slug)) redirect("/shop?type=sweet");
    notFound();
  }

  const currentPriceCents = item.variations[0]?.priceCents ?? null;
  const price = formatPrice(currentPriceCents);
  // Holiday bundles only resolve here while the promotion runs (see
  // getShopProducts), so no date check is needed.
  const isGiftBox = isGiftBoxName(item.name);
  const isHolidayTable = isHolidayTableName(item.name);
  const salesTax = await getActiveSalesTax();
  // Cross-sell: lead with the other side of the menu (alfajores on an
  // empanada page, empanadas on an alfajor page), then top up with more from
  // the same side if the other side has fewer than 3 items.
  const others = items.filter((i) => i.id !== item.id);
  const crossSell = others.filter((i) => sectionOf(i) !== sectionOf(item));
  const sameSide = others.filter((i) => sectionOf(i) === sectionOf(item));
  const related = [...crossSell, ...sameSide].slice(0, 3);

  // Lets Google (and LLMs that crawl/retrieve product pages) see this as a
  // real, priced product rather than just a page of text — the same facts
  // already shown on the page, just in a structured form crawlers parse
  // directly instead of having to guess from the rendered layout.
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: item.name.trim(),
    description: item.description ?? undefined,
    image: item.imageUrl ?? undefined,
    offers: currentPriceCents
      ? {
          "@type": "Offer",
          price: (currentPriceCents / 100).toFixed(2),
          priceCurrency: "USD",
          availability: "https://schema.org/InStock",
        }
      : undefined,
  };

  return (
    <section className="mx-auto w-full max-w-6xl flex-1 px-6 py-8 sm:py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <div className="grid gap-10 sm:grid-cols-2">
        <div className="relative aspect-square overflow-hidden rounded-2xl bg-cream">
          {item.imageUrl && (
            <Image
              src={item.imageUrl}
              alt={item.name}
              fill
              className="object-cover"
              sizes="(min-width: 640px) 50vw, 100vw"
              priority
            />
          )}
        </div>

        <div>
          <h1 className="font-display text-4xl font-semibold text-maroon">
            {item.name.trim()}
          </h1>
          <p className="mt-2 flex items-center gap-2 text-xl font-medium text-terracotta">
            {price ?? "Ask for pricing"}
            {price && salesTax && (
              <span className="text-sm font-normal text-maroon/50">
                + tax
              </span>
            )}
          </p>
          {item.description && (
            <p className="mt-4 text-maroon/70">{item.description}</p>
          )}
          {(isGiftBox || isHolidayTable) && (
            <div className="mt-4 rounded-2xl border-2 border-terracotta/30 bg-terracotta/10 px-4 py-3 text-sm font-medium text-maroon">
              <p className="font-bold uppercase tracking-wide text-terracotta">
                ⏳ Holiday special · through {PROMO_THROUGH_LABEL}
              </p>
              <p className="mt-1">
                {isHolidayTable
                  ? "🎄 24 empanadas + 6 gift alfajores, and delivery is free. Choose your 24 empanada flavors below; we pick the alfajores."
                  : "🎁 12 empanadas + 3 gift alfajores. Choose your 12 empanada flavors below; we pick the alfajores."}
              </p>
            </div>
          )}

          <AddToCart item={item} />

          <div className="mt-10">
            {item.flavors && (
              <>
                <Accordion title="Allergens & Dietary Info">
                  <AllergenLegend />
                </Accordion>
                <Accordion title="Storage & Reheating">
                  <p>
                    Refrigerate and enjoy within 3 days, or freeze for up to 2
                    months. Reheat in the oven at 350°F for 10-12 minutes (or
                    straight from frozen at 375°F for about 20 minutes) until
                    warmed through and crisp. Microwaving works in a pinch,
                    but the crust won&rsquo;t stay as flaky.
                  </p>
                </Accordion>
              </>
            )}
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <div className="mt-12">
          <h2 className="font-display text-2xl font-semibold text-maroon">
            You might also like
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-3">
            {related.map((r) => {
              const rPrice = formatPrice(r.variations[0]?.priceCents ?? null);
              return (
                <Link key={r.id} href={`/shop/${r.id}`} className="group block">
                  <div className="relative aspect-square overflow-hidden rounded-2xl bg-cream">
                    {r.imageUrl && (
                      <Image
                        src={r.imageUrl}
                        alt={r.name}
                        fill
                        className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                        sizes="(min-width: 640px) 33vw, 100vw"
                      />
                    )}
                  </div>
                  <h3 className="mt-3 font-display text-lg font-semibold text-maroon">
                    {r.name.trim()}
                  </h3>
                  <p className="text-terracotta font-medium">
                    {rPrice ?? "Ask for pricing"}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
