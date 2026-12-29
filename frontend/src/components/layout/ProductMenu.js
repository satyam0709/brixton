"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDownIcon } from "./Icons";

export function ProductMenu({ categories = [], isActive = false }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const itemRefs = useRef([]);

  const menuItems = [
    { slug: "all", name: "All Products", href: "/products/" },
    ...categories.map((category) => ({
      slug: category.slug,
      name: category.name,
      href: category.legacyPath,
    })),
  ];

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
    const clamped = (index + menuItems.length) % menuItems.length;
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
      requestAnimationFrame(() => focusItem(menuItems.length - 1));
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
      focusItem(menuItems.length - 1);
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
      className="relative"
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
        <ul
          id="desktop-products-menu"
          role="menu"
          aria-label="Products categories"
          className="absolute right-0 top-full z-50 mt-2 w-64 rounded-md border border-border-subtle bg-brand-white py-2 shadow-xl"
        >
          {menuItems.map((item, index) => (
            <li key={item.slug} role="none">
              <Link
                ref={(node) => {
                  itemRefs.current[index] = node;
                }}
                role="menuitem"
                href={item.href}
                onClick={() => setOpen(false)}
                onKeyDown={(event) => handleItemKeyDown(event, index)}
                className={`block px-4 py-2.5 text-sm font-medium transition-colors hover:bg-brand-blush hover:text-brand-red ${
                  index === 0
                    ? "border-b border-border-subtle font-semibold text-brand-navy"
                    : "text-brand-navy"
                }`}
              >
                {item.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
