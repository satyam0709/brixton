"use client";

import Image from "@/components/ui/CmsImage";
import Link from "next/link";
import gsap from "gsap";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { A11y, Autoplay, EffectFade, Keyboard } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/effect-fade";
import { ArrowUpRightIcon, ChevronRightIcon } from "@/components/layout/Icons";

const AUTOPLAY_INTERVAL_MS = 5000;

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

function renderSplitHeading(title) {
  const words = String(title || "").trim().split(/\s+/).filter(Boolean);
  return words.map((word, wordIndex) => (
    <span
      key={`${word}-${wordIndex}`}
      className="inline-block overflow-hidden align-bottom"
    >
      <span data-hero-word className="inline-block">
        {word}
        {wordIndex < words.length - 1 ? "\u00A0" : ""}
      </span>
    </span>
  ));
}

export function HeroCarousel({ slides = [] }) {
  const orderedSlides = slides.slice(0, 3);
  const slideCount = orderedSlides.length;

  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const swiperRef = useRef(null);
  const sectionRef = useRef(null);
  const zoomTweenRef = useRef(null);
  const textTimelineRef = useRef(null);

  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  const effectivelyPaused =
    slideCount <= 1 || isHovered || isFocused || prefersReducedMotion;

  const animateSlide = useCallback(
    (index) => {
      if (prefersReducedMotion || !sectionRef.current) {
        return;
      }

      const activeSlide = sectionRef.current.querySelector(
        `[data-hero-slide-index="${index}"]`
      );
      if (!activeSlide) {
        return;
      }

      zoomTweenRef.current?.kill();
      textTimelineRef.current?.kill();

      const bgNode = activeSlide.querySelector("[data-hero-bg]");
      if (bgNode) {
        zoomTweenRef.current = gsap.fromTo(
          bgNode,
          { scale: 1 },
          { scale: 1.1, duration: 6, ease: "none" }
        );
      }

      const words = activeSlide.querySelectorAll("[data-hero-word]");
      const description = activeSlide.querySelector("[data-hero-description]");
      const actions = activeSlide.querySelector("[data-hero-actions]");

      const timeline = gsap.timeline();
      if (words.length > 0) {
        timeline.fromTo(
          words,
          { yPercent: 110, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.6,
            stagger: 0.045,
            ease: "power3.out",
            clearProps: "transform,opacity",
          }
        );
      }
      if (description) {
        timeline.fromTo(
          description,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.5,
            ease: "power2.out",
            clearProps: "transform,opacity",
          },
          "+=0.15"
        );
      }
      if (actions) {
        timeline.fromTo(
          actions,
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.45,
            ease: "power2.out",
            clearProps: "transform,opacity",
          },
          "+=0.15"
        );
      }
      textTimelineRef.current = timeline;
    },
    [prefersReducedMotion]
  );

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      animateSlide(activeIndex);
    });
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [activeIndex, animateSlide]);

  useEffect(() => {
    return () => {
      zoomTweenRef.current?.kill();
      textTimelineRef.current?.kill();
    };
  }, []);

  useEffect(() => {
    const swiper = swiperRef.current;
    if (!swiper || !swiper.autoplay) {
      return;
    }
    if (effectivelyPaused) {
      swiper.autoplay.stop();
    } else {
      swiper.autoplay.start();
    }
  }, [effectivelyPaused]);

  const goToSlide = useCallback(
    (index) => {
      const swiper = swiperRef.current;
      if (!swiper || slideCount === 0) {
        return;
      }
      const target = ((index % slideCount) + slideCount) % slideCount;
      if (typeof swiper.slideToLoop === "function" && slideCount > 1) {
        swiper.slideToLoop(target);
      } else {
        swiper.slideTo(target);
      }
    },
    [slideCount]
  );

  const goToPrevious = useCallback(() => {
    swiperRef.current?.slidePrev();
  }, []);

  const goToNext = useCallback(() => {
    swiperRef.current?.slideNext();
  }, []);

  function handleFocus() {
    setIsFocused(true);
  }

  function handleBlur(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setIsFocused(false);
    }
  }

  if (slideCount === 0) {
    return null;
  }

  return (
    <section
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-label="Featured manufacturing highlights"
      data-active-slide={activeIndex}
      data-autoplay-paused={String(effectivelyPaused)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={handleFocus}
      onBlur={handleBlur}
      className="relative h-[calc(100svh-116px)] min-h-[480px] w-full overflow-hidden bg-brand-navy text-brand-white sm:min-h-[520px] lg:h-[calc(100svh-128px)] lg:min-h-[560px]"
    >
      <Swiper
        modules={[A11y, Autoplay, EffectFade, Keyboard]}
        effect="fade"
        fadeEffect={{ crossFade: true }}
        speed={prefersReducedMotion ? 0 : 1000}
        loop={slideCount > 1}
        autoplay={
          prefersReducedMotion || slideCount <= 1
            ? false
            : {
                delay: AUTOPLAY_INTERVAL_MS,
                disableOnInteraction: false,
                pauseOnMouseEnter: true,
              }
        }
        keyboard={{ enabled: true }}
        onSwiper={(swiper) => {
          swiperRef.current = swiper;
        }}
        onSlideChange={(swiper) => {
          setActiveIndex(swiper.realIndex);
        }}
        className="hero-swiper"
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
            <SwiperSlide key={slide.id || index}>
              <div
                role="group"
                aria-roledescription="slide"
                aria-label={`Slide ${index + 1} of ${slideCount}`}
                aria-hidden={!isActive}
                data-hero-slide-index={index}
                data-testid={`hero-slide-${index + 1}`}
                className="relative h-full w-full overflow-hidden"
              >
                {slide.image?.src && (
                  <div
                    data-hero-bg
                    className="absolute inset-0 h-full w-full will-change-transform"
                  >
                    <Image
                      src={slide.image.src}
                      alt={slide.image.alt || slideTitle}
                      width={slide.image.width}
                      height={slide.image.height}
                      sizes="100vw"
                      priority={index === 0}
                      fetchPriority={index === 0 ? "high" : undefined}
                      loading={index === 0 ? "eager" : "lazy"}
                      className={`h-full w-full object-cover ${objectPositionClass}`}
                    />
                  </div>
                )}

                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(90deg, rgba(33, 30, 59, 0.85) 0%, rgba(33, 30, 59, 0.45) 50%, rgba(16, 14, 34, 0.12) 100%)",
                  }}
                  aria-hidden="true"
                />

                <div className="site-container relative z-10 flex h-full flex-col items-center justify-center px-6 pb-20 pt-10 text-center sm:px-24 sm:pb-16">
                  <HeadingTag className="max-w-[1160px] text-[30px] font-bold leading-[1.18] tracking-tight text-brand-white sm:text-4xl lg:text-[42px] xl:text-[46px]">
                    {renderSplitHeading(slideTitle)}
                  </HeadingTag>

                  <p
                    data-hero-description
                    className="mt-5 max-w-[740px] text-sm leading-[1.75] text-brand-white/95 sm:text-base"
                  >
                    {slide.description}
                  </p>

                  <div
                    data-hero-actions
                    className="mt-8 flex flex-wrap items-center justify-center gap-4"
                  >
                    <Link
                      href={primaryHref}
                      tabIndex={isActive ? undefined : -1}
                      data-testid={`hero-slide-${index + 1}-primary`}
                      className="group/btn inline-flex items-center gap-2.5 rounded-[4px] bg-brand-red px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-brand-white transition-[transform,background-color] duration-300 hover:-translate-y-0.5 hover:bg-brand-red-hover focus-on-dark motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:px-7 sm:text-[13px]"
                    >
                      <span>{primaryLabel}</span>
                      <ArrowUpRightIcon className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover/btn:translate-x-1 motion-reduce:transition-none" />
                    </Link>

                    <Link
                      href={secondaryHref}
                      tabIndex={isActive ? undefined : -1}
                      data-testid={`hero-slide-${index + 1}-secondary`}
                      className="group/btn inline-flex items-center gap-2.5 rounded-[4px] border border-brand-white/80 bg-brand-navy/25 px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-brand-white transition-[transform,background-color,color] duration-300 hover:-translate-y-0.5 hover:bg-brand-white hover:text-brand-navy focus-on-dark motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:px-7 sm:text-[13px]"
                    >
                      <span>{secondaryAction.label}</span>
                      {secondaryAction.showIcon && (
                        <ArrowUpRightIcon className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover/btn:translate-x-1 motion-reduce:transition-none" />
                      )}
                    </Link>
                  </div>
                </div>
              </div>
            </SwiperSlide>
          );
        })}
      </Swiper>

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
                key={slide.id || index}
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
