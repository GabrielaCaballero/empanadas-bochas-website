"use client";

import { useEffect, useId, useRef, useState } from "react";

export type DropdownOption = {
  value: string;
  label: string; // "Thu, Dec 24"
  detail?: string; // shown on the right, e.g. "10AM-8PM"
  note?: string; // shown under a disabled option, e.g. why it's closed
  disabled?: boolean;
};

// A dropdown in the site's own style, used at checkout for days and pop-ups.
// (The browser's built-in <select> opens a grey system list that can't be
// styled.) Works with mouse, touch and keyboard: Enter/Space/arrows open it,
// arrows move, Enter picks, Escape closes.
export default function ChoiceDropdown({
  options,
  value,
  onChange,
  placeholder,
  ariaLabel,
}: {
  options: DropdownOption[];
  value: string | null;
  onChange: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const selected = options.find((o) => o.value === value);
  const enabled = options
    .map((o, i) => (o.disabled ? -1 : i))
    .filter((i) => i >= 0);

  // Close when tapping or clicking anywhere else.
  useEffect(() => {
    if (!open) return;
    function onDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // Keep the highlighted option in view while using the arrow keys.
  useEffect(() => {
    if (!open || active < 0) return;
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function openList() {
    const current = options.findIndex((o) => o.value === value);
    setActive(current >= 0 ? current : (enabled[0] ?? -1));
    setOpen(true);
  }

  function pick(i: number) {
    const o = options[i];
    if (!o || o.disabled) return;
    onChange(o.value);
    setOpen(false);
  }

  function move(step: 1 | -1) {
    if (enabled.length === 0) return;
    const pos = enabled.indexOf(active);
    const next =
      pos < 0
        ? enabled[0]
        : enabled[Math.min(enabled.length - 1, Math.max(0, pos + step))];
    setActive(next);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (!open) {
      if (["Enter", " ", "ArrowDown", "ArrowUp"].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      move(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      move(-1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pick(active);
    } else if (e.key === "Escape" || e.key === "Tab") {
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        className={`flex w-full items-center justify-between gap-3 rounded-xl border bg-background px-4 py-3 text-left transition-colors ${
          open
            ? "border-terracotta ring-2 ring-terracotta/20"
            : "border-maroon/20 hover:border-maroon/40"
        }`}
      >
        {selected ? (
          <span className="flex min-w-0 flex-1 items-baseline justify-between gap-3">
            <span className="truncate font-medium text-maroon">{selected.label}</span>
            {selected.detail && (
              <span className="shrink-0 text-sm text-maroon/60">{selected.detail}</span>
            )}
          </span>
        ) : (
          <span className="text-maroon/45">{placeholder}</span>
        )}
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className={`h-4 w-4 shrink-0 text-maroon/50 transition-transform ${open ? "rotate-180" : ""}`}
        >
          <path
            d="M5 7.5 10 12.5 15 7.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          className="absolute z-30 mt-2 max-h-72 w-full overflow-y-auto rounded-2xl border border-maroon/10 bg-background p-1.5 shadow-xl"
        >
          {options.map((o, i) => {
            const isSelected = o.value === value;
            const isActive = i === active;
            return (
              <li
                key={o.value}
                id={`${listId}-${i}`}
                data-index={i}
                role="option"
                aria-selected={isSelected}
                aria-disabled={o.disabled || undefined}
                onPointerEnter={() => !o.disabled && setActive(i)}
                onClick={() => pick(i)}
                className={`rounded-xl px-3 py-2.5 ${
                  o.disabled
                    ? "cursor-not-allowed"
                    : `cursor-pointer ${isSelected ? "bg-terracotta/15" : isActive ? "bg-cream" : ""}`
                }`}
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span
                    className={`flex items-center gap-2 ${
                      o.disabled
                        ? "text-maroon/35 line-through"
                        : `text-maroon ${isSelected ? "font-semibold" : ""}`
                    }`}
                  >
                    {o.label}
                    {isSelected && (
                      <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4 text-terracotta">
                        <path
                          d="M4.5 10.5 8.5 14.5 15.5 6"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </span>
                  {o.detail && !o.disabled && (
                    <span className="shrink-0 text-sm text-maroon/60">{o.detail}</span>
                  )}
                </span>
                {o.disabled && o.note && (
                  <span className="mt-0.5 block text-xs text-maroon/50">{o.note}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
