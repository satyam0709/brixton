"use client";

import Image from "@/components/ui/CmsImage";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  orderCategoriesBySlugs,
  PRODUCTS_MENU_CATEGORY_ORDER,
  withEngineeringCategory,
} from "@/lib/content/engineering-parts";
import { ChevronDownIcon, CloseIcon, MailIcon, PhoneIcon } from "./Icons";
import { SocialLinks } from "./SocialLinks";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function MobileDrawer({
  open,
  onClose,
  triggerRef,
  pathname,
  settings,
  categories,
}) {
  const [productsExpanded, setProductsExpanded] = useState(false);
  const drawerRef = useRef(null);
  const closeButtonRef = useRef(null);
  const orderedCategories = useMemo(
    () =>
      orderCategoriesBySlugs(
        withEngineeringCategory(categories),
        PRODUCTS_MENU_CATEGORY_ORDER
      ),
    [categories]
  );

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    const triggerElement = triggerRef.current;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === "Tab" && drawerRef.current) {
        const focusable = Array.from(
          drawerRef.current.querySelectorAll(FOCUSABLE_SELECTOR)
        );
        if (focusable.length === 0) {
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    function handleResize() {
      if (window.innerWidth >= 1024) {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
      triggerElement?.focus();
    };
  }, [open, onClose, triggerRef]);

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div
        className="fixed inset-0 bg-brand-navy/60"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={drawerRef}
        id="mobile-nav-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
        className="fixed inset-y-0 right-0 flex w-full max-w-xs flex-col bg-brand-white shadow-2xl"
      >
        <div className="flex h-[72px] items-center justify-between border-b border-border-subtle px-5">
          <Link
            href="/"
            onClick={onClose}
            className="inline-flex items-center"
            aria-label={settings.brandName}
          >
            <Image
              src={settings.logos.light.src}
              alt={settings.logos.light.alt}
              width={136}
              height={41}
              className="h-9 w-auto"
            />
          </Link>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="flex h-11 w-11 items-center justify-center rounded-md text-brand-navy transition-colors hover:bg-brand-blush hover:text-brand-red"
          >
            <CloseIcon className="h-6 w-6" />
          </button>
        </div>

        <nav
          aria-label="Mobile primary navigation"
          className="flex-1 overflow-y-auto px-5 py-4"
        >
          <ul className="space-y-1">
            {settings.navigation.map((item) => {
              const isProducts = Boolean(item.hasMenu);
              const isCurrent =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href.replace(/\/$/, ""));

              if (isProducts) {
                return (
                  <li key={item.href}>
                    <button
                      type="button"
                      aria-expanded={productsExpanded}
                      aria-controls="mobile-products-accordion"
                      onClick={() =>
                        setProductsExpanded((previous) => !previous)
                      }
                      className={`flex w-full items-center justify-between rounded-md px-3 py-3 text-left text-base font-semibold transition-colors hover:bg-brand-blush ${
                        isCurrent ? "text-brand-navy" : "text-brand-red"
                      }`}
                    >
                      <span>{item.label}</span>
                      <ChevronDownIcon
                        className={`h-4 w-4 transition-transform duration-150 ${
                          productsExpanded ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {productsExpanded && (
                      <ul
                        id="mobile-products-accordion"
                        className="mt-1 space-y-1 border-l-2 border-brand-blush pl-4"
                      >
                        <li>
                          <Link
                            href="/products/"
                            onClick={onClose}
                            className="block rounded-md px-3 py-2 text-sm font-semibold text-brand-navy transition-colors hover:bg-brand-blush hover:text-brand-red"
                          >
                            All Products
                          </Link>
                        </li>
                        {orderedCategories.map((category) => (
                          <li key={category.slug}>
                            <Link
                              href={category.legacyPath}
                              onClick={onClose}
                              className="block rounded-md px-3 py-2 text-sm font-medium text-brand-gray transition-colors hover:bg-brand-blush hover:text-brand-red"
                            >
                              {category.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              }

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    aria-current={isCurrent ? "page" : undefined}
                    className={`block rounded-md px-3 py-3 text-base font-semibold transition-colors hover:bg-brand-blush ${
                      isCurrent ? "text-brand-navy" : "text-brand-red"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
            <li className="pt-3">
              <Link
                href="/admin/login/"
                onClick={onClose}
                data-testid="mobile-login-button"
                className="flex w-full items-center justify-center rounded-[4px] border border-brand-red px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-brand-red transition-colors hover:bg-brand-red hover:text-brand-white"
              >
                Login
              </Link>
            </li>
          </ul>
        </nav>

        <div className="border-t border-border-subtle bg-brand-blush px-5 py-4 text-sm text-brand-navy">
          <div className="space-y-2.5">
            <a
              href={settings.contact.emailHref}
              className="flex items-center gap-2.5 font-medium text-brand-navy hover:text-brand-red"
            >
              <MailIcon className="h-4 w-4 shrink-0 text-brand-red" />
              <span className="truncate">{settings.contact.email}</span>
            </a>
            <a
              href={settings.contact.phoneHref}
              className="flex items-center gap-2.5 font-medium text-brand-navy hover:text-brand-red"
            >
              <PhoneIcon className="h-4 w-4 shrink-0 text-brand-red" />
              <span>{settings.contact.phone}</span>
            </a>
          </div>
          <div className="mt-4">
            <SocialLinks socials={settings.socials} variant="topbar" />
          </div>
        </div>
      </div>
    </div>
  );
}
