"use client";

import Image from "@/components/ui/CmsImage";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { MenuIcon } from "./Icons";
import { MobileDrawer } from "./MobileDrawer";
import { ProductMenu } from "./ProductMenu";

export function MainHeader({ settings, categories, products = [] }) {
  const pathname = usePathname() || "/";
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const menuButtonRef = useRef(null);

  const handleCloseDrawer = useCallback(() => {
    setDrawerOpen(false);
  }, []);

  useEffect(() => {
    function updateScrolled() {
      setIsScrolled(window.scrollY > 24);
    }

    updateScrolled();
    window.addEventListener("scroll", updateScrolled, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateScrolled);
    };
  }, []);

  return (
    <header
      data-scrolled={String(isScrolled)}
      className={`sticky top-0 z-40 border-b border-border-subtle bg-brand-white transition-shadow duration-300 motion-reduce:transition-none ${
        isScrolled
          ? "shadow-[0_10px_30px_rgba(33,30,59,0.12)]"
          : "shadow-[0_2px_10px_rgba(33,30,59,0.06)]"
      }`}
    >
      <div
        className={`site-container flex items-center justify-between gap-4 transition-[height] duration-300 motion-reduce:transition-none ${
          isScrolled ? "h-[60px] lg:h-[68px]" : "h-[72px] lg:h-[84px]"
        }`}
      >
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
            className={`w-auto transition-[height] duration-300 motion-reduce:transition-none ${
              isScrolled ? "h-[34px] lg:h-[42px]" : "h-[42px] lg:h-[52px]"
            }`}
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
          <Link
            href="/admin/login/"
            data-testid="header-login-button"
            className="ml-1 inline-flex items-center whitespace-nowrap rounded-[4px] border border-brand-red px-4 py-2 text-[13px] font-semibold uppercase tracking-wider text-brand-red transition-colors hover:bg-brand-red hover:text-brand-white"
          >
            Login
          </Link>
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
