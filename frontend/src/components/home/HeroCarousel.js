"use client";

import Image from "@/components/ui/CmsImage";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowUpRightIcon, ChevronRightIcon } from "@/components/layout/Icons";

const AUTOPLAY_INTERVAL_MS = 5000;
const SWIPE_THRESHOLD_PX = 40;

const SLIDE_IMAGE_POSITION = {
  "hero-01": "object-center",
  "hero-02": "object-[55%_50%]",
  "hero-03": "object-[65%_50%] md:object-center",
};

function ChevronLeftIcon({ className = "h-5 w-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

function PauseIcon({ className = "h-3.5 w-3.5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <rect x="6" y="4" width="4" height="16" rx="1" />
      <rect x="14" y="4" width="4" height="16" rx="1" />
    </svg>
  );
}

function PlayIcon({ className = "h-3.5 w-3.5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M7 4.5v15a1 1 0 0 0 1.52.85l12-7.5a1 1 0 0 0 0-1.7l-12-7.5A1 1 0 0 0 7 4.5Z" />
    </svg>
  );
}

function subscribeReducedMotion(callback) {
  const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  mediaQuery.addEventListener("change", callback);
  return () => mediaQuery.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

function getSecondaryAction(slide) {
  if (slide.secondaryHref === "/aboutus/") {
    return { label: "ABOUT US", showIcon: true };
  }
  if (slide.id === "hero-01") {
    return { label: "CONTACT US", showIcon: false };
  }
  return { label: "CONTACT US", showIcon: true };
}

export function HeroCarousel({ slides = [] }) {
  const orderedSlides = slides.slice(0, 3);
  const slideCount = orderedSlides.length;

  const [activeIndex, setActiveIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const touchStartRef = useRef(null);

  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  const effectivelyPaused =
    slideCount <= 1 ||
    userPaused ||
    isHovered ||
    isFocused ||
    prefersReducedMotion;

  const goToSlide = useCallback(
    (index) => {
      if (slideCount === 0) {
        return;
      }
      setActiveIndex(((index % slideCount) + slideCount) % slideCount);
    },
    [slideCount]
  );

  const goToPrevious = useCallback(() => {
    goToSlide(activeIndex - 1);
  }, [activeIndex, goToSlide]);

  const goToNext = useCallback(() => {
    goToSlide(activeIndex + 1);
  }, [activeIndex, goToSlide]);

  useEffect(() => {
    if (effectivelyPaused) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((previous) => (previous + 1) % slideCount);
    }, AUTOPLAY_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [effectivelyPaused, slideCount]);

  function handleKeyDown(event) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goToPrevious();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goToNext();
    }
  }

  function handleFocus() {
    setIsFocused(true);
  }

  function handleBlur(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setIsFocused(false);
    }
  }

  function handleTouchStart(event) {
    const touch = event.touches[0];
    if (!touch) {
      return;
    }
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  }

  function handleTouchEnd(event) {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) {
      return;
    }
    const touch = event.changedTouches[0];
    if (!touch) {
      return;
    }
    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;
    if (Math.abs(deltaX) >= SWIPE_THRESHOLD_PX && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX < 0) {
        goToNext();
      } else {
        goToPrevious();
      }
    }
  }

  if (slideCount === 0) {
    return null;
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured manufacturing highlights"
      data-active-slide={activeIndex}
      data-autoplay-paused={String(effectivelyPaused)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative h-[540px] w-full overflow-hidden bg-brand-navy text-brand-white sm:h-[580px] lg:h-[620px]"
    >
      {orderedSlides.map((slide, index) => {
        const isActive = index === activeIndex;
        const secondaryAction = getSecondaryAction(slide);
        const slideTitle = slide.title || slide.heading || "";
        const primaryHref = slide.primaryHref || slide.ctaHref || "/products/";
        const primaryLabel = slide.ctaLabel || "OUR PRODUCTS";
        const secondaryHref = slide.secondaryHref || "/contactus/";
        const objectPositionClass =
          SLIDE_IMAGE_POSITION[slide.id] || "object-center";
        const HeadingTag = index === 0 ? "h1" : "h2";

        return (
          <div
            key={slide.id || index}
            role="group"
            aria-roledescription="slide"
            aria-label={`Slide ${index + 1} of ${slideCount}`}
            aria-hidden={!isActive}
            data-testid={`hero-slide-${index + 1}`}
            className={`absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none ${
              isActive
                ? "z-10 opacity-100"
                : "pointer-events-none z-0 opacity-0"
            }`}
          >
            {slide.image?.src && (
              <Image
                src={slide.image.src}
                alt={slide.image.alt || slideTitle}
                width={slide.image.width}
                height={slide.image.height}
                sizes="100vw"
                priority={index === 0}
                fetchPriority={index === 0 ? "high" : undefined}
                loading={index === 0 ? "eager" : "lazy"}
                className={`absolute inset-0 h-full w-full object-cover ${objectPositionClass}`}
              />
            )}

            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(90deg, rgba(33, 30, 59, 0.90) 0%, rgba(33, 30, 59, 0.72) 48%, rgba(22, 20, 42, 0.45) 100%)",
              }}
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{ backgroundColor: "rgba(16, 14, 34, 0.25)" }}
              aria-hidden="true"
            />

            <div className="site-container relative z-10 flex h-full flex-col items-center justify-center px-6 pb-20 pt-10 text-center sm:px-20 sm:pb-16">
              <HeadingTag className="max-w-[1160px] text-[30px] font-bold leading-[1.18] tracking-tight text-brand-white sm:text-4xl lg:text-[42px] xl:text-[46px]">
                {slideTitle}
              </HeadingTag>

              <p className="mt-5 max-w-[740px] text-sm leading-[1.75] text-brand-white/95 sm:text-base">
                {slide.description}
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                <Link
                  href={primaryHref}
                  tabIndex={isActive ? undefined : -1}
                  data-testid={`hero-slide-${index + 1}-primary`}
                  className="inline-flex items-center gap-2.5 rounded-[4px] bg-brand-red px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:bg-brand-red-hover focus-on-dark sm:px-7 sm:text-[13px]"
                >
                  <span>{primaryLabel}</span>
                  <ArrowUpRightIcon className="h-4 w-4 shrink-0" />
                </Link>

                <Link
                  href={secondaryHref}
                  tabIndex={isActive ? undefined : -1}
                  data-testid={`hero-slide-${index + 1}-secondary`}
                  className="inline-flex items-center gap-2.5 rounded-[4px] border border-brand-white/80 bg-brand-navy/25 px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:bg-brand-white hover:text-brand-navy focus-on-dark sm:px-7 sm:text-[13px]"
                >
                  <span>{secondaryAction.label}</span>
                  {secondaryAction.showIcon && (
                    <ArrowUpRightIcon className="h-4 w-4 shrink-0" />
                  )}
                </Link>
              </div>
            </div>
          </div>
        );
      })}

      <button
        type="button"
        onClick={goToPrevious}
        aria-label="Previous slide"
        className="absolute left-4 top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-brand-white/70 bg-brand-navy/25 text-brand-white transition-colors hover:border-brand-red hover:bg-brand-red focus-on-dark sm:flex lg:left-10"
      >
        <ChevronLeftIcon className="h-5 w-5" />
      </button>

      <button
        type="button"
        onClick={goToNext}
        aria-label="Next slide"
        className="absolute right-4 top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-brand-white/70 bg-brand-navy/25 text-brand-white transition-colors hover:border-brand-red hover:bg-brand-red focus-on-dark sm:flex lg:right-10"
      >
        <ChevronRightIcon className="h-5 w-5" />
      </button>

      <div className="absolute inset-x-0 bottom-6 z-20 flex items-center justify-center gap-3 sm:bottom-8">
        <button
          type="button"
          onClick={goToPrevious}
          aria-label="Previous slide"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-brand-white/60 bg-brand-navy/40 text-brand-white transition-colors hover:border-brand-red hover:bg-brand-red focus-on-dark sm:hidden"
        >
          <ChevronLeftIcon className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3">
          {orderedSlides.map((slide, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => goToSlide(index)}
                aria-label={`Go to slide ${index + 1}`}
                aria-current={isActive ? "true" : undefined}
                data-testid={`hero-indicator-${index + 1}`}
                className="flex h-7 w-7 items-center justify-center rounded-full focus-on-dark"
              >
                {isActive ? (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full border border-brand-white">
                    <span className="h-2.5 w-2.5 rounded-full bg-brand-red" />
                  </span>
                ) : (
                  <span className="h-2.5 w-2.5 rounded-full bg-brand-white/85 transition-opacity hover:opacity-100" />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setUserPaused((previous) => !previous)}
          aria-pressed={userPaused}
          aria-label={userPaused ? "Play slideshow" : "Pause slideshow"}
          data-testid="hero-pause-toggle"
          className="ml-1 flex h-8 w-8 items-center justify-center rounded-full border border-brand-white/55 bg-brand-navy/40 text-brand-white transition-colors hover:border-brand-white hover:bg-brand-white/20 focus-on-dark"
        >
          {userPaused ? (
            <PlayIcon className="h-3.5 w-3.5" />
          ) : (
            <PauseIcon className="h-3.5 w-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={goToNext}
          aria-label="Next slide"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-brand-white/60 bg-brand-navy/40 text-brand-white transition-colors hover:border-brand-red hover:bg-brand-red focus-on-dark sm:hidden"
        >
          <ChevronRightIcon className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}
