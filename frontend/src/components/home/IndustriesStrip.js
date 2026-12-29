"use client";

import Image from "@/components/ui/CmsImage";
import { useCallback, useState } from "react";
import { ChevronRightIcon } from "@/components/layout/Icons";

function ChevronLeftIcon({ className = "h-5 w-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

export function IndustriesStrip({ industries }) {
  const items = industries?.items || [];
  const count = items.length;
  const [startIndex, setStartIndex] = useState(0);

  const handlePrevious = useCallback(() => {
    if (count === 0) {
      return;
    }
    setStartIndex((previous) => (previous - 1 + count) % count);
  }, [count]);

  const handleNext = useCallback(() => {
    if (count === 0) {
      return;
    }
    setStartIndex((previous) => (previous + 1) % count);
  }, [count]);

  function handleKeyDown(event) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      handlePrevious();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      handleNext();
    }
  }

  if (!industries || count === 0) {
    return null;
  }

  const orderedItems = items.map(
    (_, offset) => items[(startIndex + offset) % count]
  );

  return (
    <section
      id="industries-we-serve"
      aria-labelledby="industries-heading"
      data-active-index={startIndex}
      onKeyDown={handleKeyDown}
      className="relative overflow-hidden bg-brand-white py-16 lg:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.38]"
        style={{
          backgroundImage:
            "radial-gradient(#d8d3d1 1.25px, transparent 1.25px)",
          backgroundSize: "18px 18px",
        }}
      />

      <div className="site-container relative">
        <div className="text-center">
          <p className="inline-block rounded-full bg-brand-red px-5 py-2 text-xs font-semibold uppercase tracking-wider text-brand-white">
            {industries.eyebrow}
          </p>
          <h2
            id="industries-heading"
            className="mx-auto mt-5 max-w-[640px] text-3xl font-bold leading-[1.2] tracking-tight text-brand-navy sm:text-4xl lg:text-[42px]"
          >
            {industries.heading}
          </h2>
        </div>

        <div className="relative mt-12 flex items-center gap-2 sm:gap-4 lg:mt-14">
          <button
            type="button"
            onClick={handlePrevious}
            aria-label="Previous industry"
            data-testid="industries-prev"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-brand-red transition-colors hover:bg-brand-blush hover:text-brand-navy sm:h-11 sm:w-11"
          >
            <ChevronLeftIcon className="h-5 w-5" />
          </button>

          <div
            className="grid flex-1 grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3 lg:gap-10"
            aria-live="polite"
          >
            {orderedItems.map((item, offset) => {
              const visibilityClass =
                offset === 0
                  ? "block"
                  : offset === 1
                    ? "hidden sm:block"
                    : offset === 2
                      ? "hidden lg:block"
                      : "hidden";

              return (
                <article
                  key={item.id}
                  data-testid={`industry-card-${item.id}`}
                  className={`${visibilityClass} text-center`}
                >
                  <div className="mx-auto aspect-square w-full max-w-[300px] overflow-hidden rounded-[12px] bg-brand-blush shadow-[0_6px_22px_rgba(33,30,59,0.06)]">
                    <Image
                      src={item.image.src}
                      alt={item.image.alt}
                      width={item.image.width}
                      height={item.image.height}
                      loading="eager"
                      sizes="(min-width: 1024px) 300px, (min-width: 640px) 42vw, 76vw"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <h3 className="mt-5 text-[18px] font-bold leading-snug text-brand-navy sm:text-[19px]">
                    {item.name}
                  </h3>
                </article>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Next industry"
            data-testid="industries-next"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-brand-red transition-colors hover:bg-brand-blush hover:text-brand-navy sm:h-11 sm:w-11"
          >
            <ChevronRightIcon className="h-5 w-5" />
          </button>
        </div>

        <p className="sr-only">
          Showing {orderedItems[0]?.name} through {orderedItems[2]?.name}
        </p>
      </div>
    </section>
  );
}
