"use client";

import Image from "@/components/ui/CmsImage";
import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { A11y, Autoplay, Keyboard } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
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

export function IndustriesStrip({ industries }) {
  const items = industries?.items || [];
  const count = items.length;
  const swiperRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  const handlePrevious = useCallback(() => {
    swiperRef.current?.slidePrev();
  }, []);

  const handleNext = useCallback(() => {
    swiperRef.current?.slideNext();
  }, []);

  if (!industries || count === 0) {
    return null;
  }

  return (
    <section
      id="industries-we-serve"
      aria-labelledby="industries-heading"
      data-active-index={activeIndex}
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
        <div data-animate="fade-up" className="text-center">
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

          <div className="min-w-0 flex-1 py-2">
            <Swiper
              modules={[A11y, Autoplay, Keyboard]}
              loop={count > 3}
              speed={prefersReducedMotion ? 0 : 700}
              slidesPerView={1}
              spaceBetween={28}
              breakpoints={{
                640: {
                  slidesPerView: 2,
                  spaceBetween: 28,
                },
                1024: {
                  slidesPerView: 3,
                  spaceBetween: 40,
                },
              }}
              autoplay={
                prefersReducedMotion || count <= 1
                  ? false
                  : {
                      delay: 2800,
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
              className="industries-swiper"
            >
              {items.map((item) => (
                <SwiperSlide key={item.id}>
                  <article
                    data-testid={`industry-card-${item.id}`}
                    className="group text-center transition-transform duration-300 ease-out hover:-translate-y-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                  >
                    <div className="mx-auto aspect-square w-full max-w-[300px] overflow-hidden rounded-[12px] bg-brand-blush shadow-[0_6px_22px_rgba(33,30,59,0.06)] transition-shadow duration-300 group-hover:shadow-[0_14px_32px_rgba(33,30,59,0.12)]">
                      <Image
                        src={item.image.src}
                        alt={item.image.alt}
                        width={item.image.width}
                        height={item.image.height}
                        sizes="(min-width: 1024px) 300px, (min-width: 640px) 42vw, 76vw"
                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none"
                      />
                    </div>
                    <h3 className="mt-5 text-[18px] font-bold leading-snug text-brand-navy sm:text-[19px]">
                      {item.name}
                    </h3>
                  </article>
                </SwiperSlide>
              ))}
            </Swiper>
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
      </div>
    </section>
  );
}
