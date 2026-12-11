"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CART_ADDED_EVENT, useCart } from "@/lib/cart-context";

const links = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/catering", label: "Catering" },
  { href: "/events", label: "Upcoming Events" },
  { href: "/contact", label: "Contact" },
];

function CartIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 shrink-0"
      aria-hidden="true"
    >
      <circle cx="9" cy="21" r="1" />
      <circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    </svg>
  );
}

function CartLink({ totalCount, bump, className, onClick, iconOnly = false }: { totalCount: number; bump: number; className: string; onClick?: () => void; iconOnly?: boolean }) {
  return (
    <Link
      href="/cart"
      onClick={onClick}
      aria-label={iconOnly ? `Cart, ${totalCount} item${totalCount === 1 ? "" : "s"}` : undefined}
      className={`relative ${className}`}
    >
      <CartIcon />
      {!iconOnly && "Cart"}
      {totalCount > 0 && (
        <span
          // A new key replays the bounce each time something is added.
          key={bump}
          className={`absolute -top-2 -right-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-maroon px-1 text-xs font-bold text-cream ${bump > 0 ? "cart-bump" : ""}`}
        >
          {totalCount}
        </span>
      )}
    </Link>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { totalCount } = useCart();
  // Counts "added to cart" moments (from AddToCart), to bounce the badge.
  const [bump, setBump] = useState(0);
  useEffect(() => {
    const onAdded = () => setBump((n) => n + 1);
    window.addEventListener(CART_ADDED_EVENT, onAdded);
    return () => window.removeEventListener(CART_ADDED_EVENT, onAdded);
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b border-maroon/10 bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
        <Link href="/" className="flex items-center gap-2" onClick={() => setOpen(false)}>
          <Image
            src="/brand/logo.png"
            alt="Empanadas Bochas"
            width={40}
            height={40}
            priority
          />
          <span className="font-display text-lg font-semibold text-maroon">
            Empanadas Bochas
          </span>
        </Link>

        <nav className="hidden items-center gap-6 sm:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-maroon transition-colors hover:text-terracotta"
            >
              {link.label}
            </Link>
          ))}
          <CartLink
            bump={bump}
            totalCount={totalCount}
            className="flex items-center gap-1.5 rounded-full bg-terracotta px-4 py-2 text-sm font-semibold text-background transition-colors hover:bg-rust"
          />
        </nav>

        {/* Phones: the cart stays visible next to the menu button, so shoppers
            see the count (and its bounce) right after adding something. */}
        <div className="flex items-center gap-3 sm:hidden">
          <CartLink
            bump={bump}
            totalCount={totalCount}
            onClick={() => setOpen(false)}
            iconOnly
            className="flex h-10 w-10 items-center justify-center rounded-full bg-terracotta text-background"
          />
        <button
          type="button"
          aria-label="Toggle menu"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="flex h-9 w-9 flex-col items-center justify-center gap-1.5 sm:hidden"
        >
          <span className="h-0.5 w-6 bg-maroon" />
          <span className="h-0.5 w-6 bg-maroon" />
        </button>
        </div>
      </div>

      {open && (
        <nav className="flex flex-col gap-1 border-t border-maroon/10 px-6 py-4 sm:hidden">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="py-2 text-sm font-medium text-maroon hover:text-terracotta"
            >
              {link.label}
            </Link>
          ))}
          <CartLink
            bump={bump}
            totalCount={totalCount}
            onClick={() => setOpen(false)}
            className="mt-2 flex items-center justify-center gap-1.5 rounded-full bg-terracotta px-4 py-2 text-sm font-semibold text-background"
          />
        </nav>
      )}
    </header>
  );
}
