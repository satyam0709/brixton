"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { ContactStrip } from "./ContactStrip";
import { FloatingActions } from "./FloatingActions";
import { Footer } from "./Footer";
import { MainHeader } from "./MainHeader";
import { TopBar } from "./TopBar";

function AccessibleHomeFallbackNav({ navigation }) {
  return (
    <nav
      aria-label="Primary navigation"
      className="sr-only focus-within:not-sr-only focus-within:fixed focus-within:left-4 focus-within:top-16 focus-within:z-50 focus-within:flex focus-within:flex-wrap focus-within:gap-3 focus-within:rounded-md focus-within:border focus-within:border-border-subtle focus-within:bg-brand-white focus-within:px-4 focus-within:py-3 focus-within:shadow-xl"
    >
      {navigation.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="rounded-sm px-2 py-1 text-sm font-semibold text-brand-red hover:text-brand-navy"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

function HeaderSlot({ settings, categories }) {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const isHome = pathname === "/";

  const envDefault =
    process.env.NEXT_PUBLIC_HOME_HEADER_MODE === "full" ? "full" : null;
  const queryOverride = searchParams.get("header");
  const resolvedHomeMode =
    queryOverride === "full" || queryOverride === "minimal"
      ? queryOverride
      : envDefault || settings.homeHeaderMode || "minimal";

  const showFullHeader = !isHome || resolvedHomeMode === "full";

  if (!showFullHeader) {
    return <AccessibleHomeFallbackNav navigation={settings.navigation} />;
  }

  return (
    <>
      <TopBar contact={settings.contact} socials={settings.socials} />
      <MainHeader settings={settings} categories={categories} />
    </>
  );
}

export function SiteShell({ settings, categories, children }) {
  return (
    <div className="flex min-h-screen flex-col bg-brand-white text-brand-navy">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Suspense
        fallback={
          <>
            <TopBar contact={settings.contact} socials={settings.socials} />
            <MainHeader settings={settings} categories={categories} />
          </>
        }
      >
        <HeaderSlot settings={settings} categories={categories} />
      </Suspense>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <ContactStrip contactStrip={settings.footer.contactStrip} />
      <Footer settings={settings} categories={categories} />
      <FloatingActions
        whatsappHref={settings.contact.whatsappHref}
        brandName={settings.brandName}
      />
    </div>
  );
}
