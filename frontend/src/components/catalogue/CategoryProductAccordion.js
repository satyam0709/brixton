"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ChevronDownIcon } from "@/components/layout/Icons";
import { formatProductName } from "./display-name";

function SmallArrowRightIcon({ className = "h-3.5 w-3.5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export function CategoryProductAccordion({
  categories = [],
  allProducts = [],
  activeCategorySlug,
  activeLegacyPath,
}) {
  const [openSlugs, setOpenSlugs] = useState(() =>
    activeCategorySlug ? [activeCategorySlug] : []
  );
  const triggerRefs = useRef([]);

  const productsByCategory = new Map();
  for (const product of allProducts) {
    const bucket = productsByCategory.get(product.categorySlug) || [];
    bucket.push(product);
    productsByCategory.set(product.categorySlug, bucket);
  }

  function toggleCategory(slug) {
    setOpenSlugs((previous) =>
      previous.includes(slug)
        ? previous.filter((item) => item !== slug)
        : [...previous, slug]
    );
  }

  function handleTriggerKeyDown(event, index) {
    const total = categories.length;
    if (total === 0) {
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      triggerRefs.current[(index + 1) % total]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      triggerRefs.current[(index - 1 + total) % total]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      triggerRefs.current[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      triggerRefs.current[total - 1]?.focus();
    }
  }

  return (
    <section
      aria-labelledby="sidebar-categories-heading"
      className="rounded-[8px] border border-border-subtle bg-brand-white p-5 shadow-[0_6px_22px_rgba(33,30,59,0.05)]"
    >
      <h2
        id="sidebar-categories-heading"
        className="border-b border-brand-red/70 pb-3 text-[15px] font-bold uppercase tracking-wide text-brand-red"
      >
        Category &amp; Its Products
      </h2>

      <div className="mt-4 max-h-[520px] space-y-2.5 overflow-y-auto pr-1">
        {categories.map((category, index) => {
          const isOpen = openSlugs.includes(category.slug);
          const items = productsByCategory.get(category.slug) || [];
          const triggerId = `accordion-trigger-${category.slug}`;
          const panelId = `accordion-panel-${category.slug}`;

          return (
            <div key={category.slug}>
              <button
                ref={(node) => {
                  triggerRefs.current[index] = node;
                }}
                id={triggerId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                data-testid={`accordion-trigger-${category.slug}`}
                onClick={() => toggleCategory(category.slug)}
                onKeyDown={(event) => handleTriggerKeyDown(event, index)}
                className="flex w-full items-center justify-between gap-2 rounded-[5px] bg-brand-red px-4 py-3 text-left text-sm font-semibold text-brand-white transition-colors hover:bg-brand-red-hover focus-on-dark"
              >
                <span className="truncate">{category.name}</span>
                <ChevronDownIcon
                  className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isOpen && (
                <ul
                  id={panelId}
                  role="region"
                  aria-labelledby={triggerId}
                  className="mt-2 space-y-1.5 border-l-2 border-brand-blush pl-2"
                >
                  {items.map((item) => {
                    const isCurrent = item.legacyPath === activeLegacyPath;
                    const displayName = formatProductName(item.name);

                    return (
                      <li key={item.id}>
                        <Link
                          href={item.legacyPath}
                          aria-current={isCurrent ? "page" : undefined}
                          className={`flex items-center gap-2.5 rounded-[5px] border px-3 py-2.5 text-sm font-medium transition-colors ${
                            isCurrent
                              ? "border-brand-red bg-brand-blush font-semibold text-brand-navy"
                              : "border-border-subtle bg-brand-white text-brand-navy hover:border-brand-red/50 hover:bg-brand-blush hover:text-brand-red"
                          }`}
                        >
                          <SmallArrowRightIcon className="h-3.5 w-3.5 shrink-0 text-brand-red" />
                          <span className="leading-snug">{displayName}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
