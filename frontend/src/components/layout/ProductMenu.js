"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  orderCategoriesBySlugs,
  PRODUCTS_MENU_CATEGORY_ORDER,
  withEngineeringCategory,
} from "@/lib/content/engineering-parts";
import { ChevronDownIcon } from "./Icons";

const CLOSE_DELAY_MS = 120;
const MAX_PRODUCTS_PER_CATEGORY = 3;

function buildMenuStructure(categories, products) {
  const orderedCategories = orderCategoriesBySlugs(
    withEngineeringCategory(categories),
    PRODUCTS_MENU_CATEGORY_ORDER
  );
  const byCategory = new Map();
  for (const product of products) {
    if (!product?.categorySlug || !product?.legacyPath) {
      continue;
    }
    const list = byCategory.get(product.categorySlug) || [];
    if (list.length < MAX_PRODUCTS_PER_CATEGORY) {
      list.push(product);
      byCategory.set(product.categorySlug, list);
    }
  }

  let cursor = 0;
  const groups = orderedCategories.map((category) => {
    const headingIndex = cursor;
    cursor += 1;
    const rawItems = byCategory.get(category.slug) || [];
    const items = rawItems.map((product) => {
      const itemIndex = cursor;
      cursor += 1;
      return {
        key: product.id || product.legacyPath,
        name: product.name,
        href: product.legacyPath,
        itemIndex,
      };
    });

    return {
      slug: category.slug,
      name: category.name,
      href: category.legacyPath,
      headingIndex,
      items,
    };
  });

  return {
    groupedCategories: groups,
    flatItemCount: cursor + 1,
    allProductsIndex: cursor,
  };
}

export function ProductMenu({ categories = [], products = [], isActive = false }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const closeTimerRef = useRef(null);
  const itemRefs = useRef([]);

  const { groupedCategories, flatItemCount, allProductsIndex } = useMemo(
    () => buildMenuStructure(categories, products),
    [categories, products]
  );

  function clearCloseTimer() {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }

  function handleMouseEnter() {
    clearCloseTimer();
    setOpen(true);
  }

  function handleMouseLeave() {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
    }, CLOSE_DELAY_MS);
  }

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    function handlePointerDown(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function focusItem(index) {
    if (flatItemCount === 0) {
      return;
    }
    const clamped = (index + flatItemCount) % flatItemCount;
    itemRefs.current[clamped]?.focus();
  }

  function handleTriggerKeyDown(event) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      requestAnimationFrame(() => focusItem(0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      requestAnimationFrame(() => focusItem(flatItemCount - 1));
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
    }
  }

  function handleItemKeyDown(event, index) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      focusItem(index + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      focusItem(index - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusItem(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusItem(flatItemCount - 1);
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  }

  function handleBlur(event) {
    if (
      containerRef.current &&
      !containerRef.current.contains(event.relatedTarget)
    ) {
      setOpen(false);
    }
  }

  return (
    <div
      ref={containerRef}
      className="static"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onBlur={handleBlur}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls="desktop-products-menu"
        onClick={() => setOpen((previous) => !previous)}
        onKeyDown={handleTriggerKeyDown}
        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm px-1 py-2 text-[15px] font-semibold transition-colors ${
          isActive
            ? "text-brand-navy"
            : "text-brand-red hover:text-brand-navy"
        }`}
      >
        <ChevronDownIcon
          className={`h-3.5 w-3.5 transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
        <span>Products</span>
      </button>

      {open && (
        <div
          id="desktop-products-menu"
          role="menu"
          aria-label="Products categories"
          className="absolute inset-x-0 top-full z-50 px-4 lg:px-8"
        >
          <div className="site-container rounded-b-md border border-t-0 border-border-subtle bg-brand-white px-8 py-8 shadow-2xl">
            <div className="grid grid-cols-2 gap-x-7 gap-y-8 md:grid-cols-3 lg:grid-cols-5">
              {groupedCategories.map((category) => (
                <div key={category.slug} role="none" className="min-w-0">
                  <Link
                    ref={(node) => {
                      itemRefs.current[category.headingIndex] = node;
                    }}
                    role="menuitem"
                    href={category.href}
                    onClick={() => setOpen(false)}
                    onKeyDown={(event) => handleItemKeyDown(event, category.headingIndex)}
                    className="block text-[13px] font-bold uppercase tracking-wide text-brand-red transition-colors hover:text-brand-navy"
                  >
                    {category.name}
                  </Link>

                  {category.items.length > 0 && (
                    <ul role="none" className="mt-3 space-y-2">
                      {category.items.map((product) => (
                        <li key={product.key} role="none">
                          <Link
                            ref={(node) => {
                              itemRefs.current[product.itemIndex] = node;
                            }}
                            role="menuitem"
                            href={product.href}
                            onClick={() => setOpen(false)}
                            onKeyDown={(event) => handleItemKeyDown(event, product.itemIndex)}
                            className="block text-[13.5px] leading-snug text-brand-gray transition-colors hover:text-brand-red"
                          >
                            {product.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-7 flex items-center justify-end border-t border-border-subtle pt-4">
              <Link
                ref={(node) => {
                  itemRefs.current[allProductsIndex] = node;
                }}
                role="menuitem"
                href="/products/"
                onClick={() => setOpen(false)}
                onKeyDown={(event) => handleItemKeyDown(event, allProductsIndex)}
                className="inline-flex items-center text-[13px] font-semibold uppercase tracking-wider text-brand-navy transition-colors hover:text-brand-red"
              >
                All Products
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
