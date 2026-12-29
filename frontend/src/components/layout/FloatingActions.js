"use client";

import { useEffect, useState } from "react";
import { ArrowUpIcon, WhatsAppIcon } from "./Icons";

export function FloatingActions({ whatsappHref, brandName }) {
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    function handleScroll() {
      setShowTop(window.scrollY > 240);
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  function scrollToTop() {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }

  return (
    <div className="fixed bottom-5 right-5 z-30 flex flex-col items-center gap-3">
      {showTop && (
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Back to top"
          data-testid="back-to-top-button"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-navy text-brand-white shadow-lg transition-transform hover:-translate-y-0.5 focus-on-dark"
        >
          <ArrowUpIcon className="h-5 w-5" />
        </button>
      )}
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Chat with ${brandName} on WhatsApp`}
        data-testid="whatsapp-button"
        className="flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-brand-white shadow-lg transition-transform hover:-translate-y-0.5"
      >
        <WhatsAppIcon className="h-6 w-6" />
      </a>
    </div>
  );
}
