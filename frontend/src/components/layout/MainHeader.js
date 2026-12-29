"use client";

import Image from "@/components/ui/CmsImage";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { MenuIcon } from "./Icons";
import { MobileDrawer } from "./MobileDrawer";
import { ProductMenu } from "./ProductMenu";

export function MainHeader({ settings, categories, products = [] }) {
  const pathname = usePathname() || "/";
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuButtonRef = useRef(null);

  const handleCloseDrawer = useCallback(() => {
    setDrawerOpen(false);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle bg-brand-white shadow-[0_2px_10px_rgba(33,30,59,0.06)]">
      <div className="site-container flex h-[72px] items-center justify-between gap-4 lg:h-[84px]">
        <Link
          href="/"
          aria-label={settings.brandName}
          className="inline-flex shrink-0 items-center"
        >
          <Image
            src={settings.logos.light.src}
            alt={settings.logos.light.alt}
            width={175}
            height={52}
            priority
            className="h-[42px] w-auto lg:h-[52px]"
          />
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 lg:flex"
        >
          {settings.navigation.map((item) => {
            const isProducts = Boolean(item.hasMenu);
            const isCurrent =
              item.href === "/"
                ? pathname === "/"
                : isProducts
                  ? pathname.startsWith("/products") ||
                    pathname.startsWith("/product-category") ||
                    pathname.startsWith("/service")
                  : pathname.startsWith(item.href.replace(/\/$/, ""));

            if (isProducts) {
              return (
                <ProductMenu
                  key={item.href}
                  categories={categories}
                  products={products}
                  isActive={isCurrent}
                />
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isCurrent ? "page" : undefined}
                className={`whitespace-nowrap rounded-sm px-1 py-2 text-[15px] font-semibold transition-colors ${
                  isCurrent
                    ? "text-brand-navy"
                    : "text-brand-red hover:text-brand-navy"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={drawerOpen}
          aria-controls="mobile-nav-drawer"
          className="flex h-11 w-11 items-center justify-center rounded-md text-brand-navy transition-colors hover:bg-brand-blush hover:text-brand-red lg:hidden"
        >
          <MenuIcon className="h-6 w-6" />
        </button>
      </div>

      <MobileDrawer
        open={drawerOpen}
        onClose={handleCloseDrawer}
        triggerRef={menuButtonRef}
        pathname={pathname}
        settings={settings}
        categories={categories}
      />
    </header>
  );
}
