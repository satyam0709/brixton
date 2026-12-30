"use client";

import { MotionProvider } from "@/components/motion/MotionProvider";
import { ContactStrip } from "./ContactStrip";
import { FloatingActions } from "./FloatingActions";
import { Footer } from "./Footer";
import { MainHeader } from "./MainHeader";
import { TopBar } from "./TopBar";

export function SiteShell({ settings, categories, products = [], children }) {
  return (
    <div className="flex min-h-screen flex-col bg-brand-white text-brand-navy">
      <MotionProvider />
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <TopBar contact={settings.contact} socials={settings.socials} />
      <MainHeader settings={settings} categories={categories} products={products} />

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
