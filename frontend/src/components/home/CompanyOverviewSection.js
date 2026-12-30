"use client";

import Image from "@/components/ui/CmsImage";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { ArrowUpRightIcon } from "@/components/layout/Icons";
import { CompanyCounters } from "./CompanyCounters";
import { CompanyVideoModal } from "./CompanyVideoModal";

function PlayTriangleIcon({ className = "h-6 w-6" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M8 5.2v13.6a1 1 0 0 0 1.52.85l10.6-6.8a1 1 0 0 0 0-1.7L9.52 4.35A1 1 0 0 0 8 5.2Z" />
    </svg>
  );
}

export function CompanyOverviewSection({ companyOverview }) {
  const [modalOpen, setModalOpen] = useState(false);
  const playButtonRef = useRef(null);

  const handleClose = useCallback(() => {
    setModalOpen(false);
  }, []);

  if (
    !companyOverview ||
    (!companyOverview.heading &&
      !companyOverview.body &&
      (!Array.isArray(companyOverview.bodySegments) ||
        companyOverview.bodySegments.length === 0))
  ) {
    return null;
  }

  const { eyebrow, heading, body, bodySegments, ctaLabel, ctaHref, video, counters, images } =
    companyOverview;
  const hasCollage = Boolean(
    images?.main?.src && images?.accent?.src && images?.secondary?.src
  );

  return (
    <section
      id="company-overview"
      aria-labelledby="company-overview-heading"
      className="bg-brand-white py-16 lg:py-24"
    >
      <div className="site-container">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
          {hasCollage && (
            <div className="lg:col-span-6">
              <div
                data-testid="company-collage"
                className="relative mx-auto aspect-[540/500] w-full max-w-[540px]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[10%] top-[2%] z-0 h-[34%] w-[26%]"
                  style={{
                    backgroundImage:
                      "radial-gradient(rgba(211, 80, 70, 0.55) 1.7px, transparent 1.7px)",
                    backgroundSize: "14px 14px",
                  }}
                />

                <div
                  data-animate="image-wipe"
                  className="absolute right-[2%] top-[4%] z-0 aspect-[245/240] w-[40%] overflow-hidden bg-brand-blush"
                >
                  <Image
                    data-animate="parallax"
                    src={images.accent.src}
                    alt={images.accent.alt}
                    width={images.accent.width}
                    height={images.accent.height}
                    sizes="(min-width: 1024px) 216px, (min-width: 640px) 40vw, 40vw"
                    className="h-full w-full object-cover will-change-transform"
                  />
                </div>

                <div
                  data-animate="image-wipe"
                  className="absolute left-[18%] top-[10%] z-10 aspect-[370/451] w-[56%] overflow-hidden bg-brand-blush shadow-md"
                >
                  <Image
                    data-animate="parallax"
                    src={images.main.src}
                    alt={images.main.alt}
                    width={images.main.width}
                    height={images.main.height}
                    sizes="(min-width: 1024px) 302px, (min-width: 640px) 56vw, 56vw"
                    className="h-full w-full object-cover will-change-transform"
                  />
                </div>

                <div
                  data-animate="image-wipe"
                  className="absolute bottom-[2%] left-0 z-20 aspect-[250/258] w-[38%] overflow-hidden bg-brand-blush shadow-lg"
                >
                  <Image
                    data-animate="parallax"
                    src={images.secondary.src}
                    alt={images.secondary.alt}
                    width={images.secondary.width}
                    height={images.secondary.height}
                    sizes="(min-width: 1024px) 205px, (min-width: 640px) 38vw, 38vw"
                    className="h-full w-full object-cover will-change-transform"
                  />
                </div>

                {Boolean(video) && (
                  <button
                    ref={playButtonRef}
                    type="button"
                    onClick={() => setModalOpen(true)}
                    aria-label="Play Brixton Power manufacturing video"
                    aria-haspopup="dialog"
                    aria-expanded={modalOpen}
                    aria-controls="company-video-modal"
                    data-testid="company-video-trigger"
                    className="absolute left-[74%] top-[68%] z-30 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-brand-red text-brand-white shadow-xl transition-transform hover:scale-105 hover:bg-brand-red-hover sm:h-16 sm:w-16"
                  >
                    <PlayTriangleIcon className="h-6 w-6 translate-x-0.5 sm:h-7 sm:w-7" />
                  </button>
                )}
              </div>
            </div>
          )}

          <div className={hasCollage ? "lg:col-span-6 lg:pl-4" : "lg:col-span-12"}>
            <div data-animate="fade-up">
              {eyebrow && (
                <p className="inline-block rounded-full bg-brand-red px-5 py-2 text-xs font-semibold uppercase tracking-wider text-brand-white">
                  {eyebrow}
                </p>
              )}
              <h2
                id="company-overview-heading"
                className="mt-5 text-3xl font-bold leading-[1.18] tracking-tight text-brand-navy sm:text-4xl lg:text-[42px]"
              >
                {heading}
              </h2>

              <p className="mt-5 text-[15px] leading-[1.85] text-brand-gray sm:text-base">
                {Array.isArray(bodySegments) && bodySegments.length > 0
                  ? bodySegments.map((segment, index) =>
                      segment.bold ? (
                        <strong key={index} className="font-bold text-brand-navy">
                          {segment.text}
                        </strong>
                      ) : (
                        <span key={index}>{segment.text}</span>
                      )
                    )
                  : body}
              </p>
            </div>

            <CompanyCounters counters={counters || []} />

            <div className="mt-9">
              <Link
                href={ctaHref || "/aboutus/"}
                className="group/btn inline-flex items-center gap-3 rounded-[4px] bg-brand-red px-7 py-3.5 text-xs font-semibold uppercase tracking-wider text-brand-white transition-[transform,background-color] duration-300 hover:-translate-y-0.5 hover:bg-brand-red-hover motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:text-[13px]"
              >
                <span>{ctaLabel || "Know Us More"}</span>
                <ArrowUpRightIcon className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover/btn:translate-x-1 motion-reduce:transition-none" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {Boolean(video) && (
        <CompanyVideoModal
          open={modalOpen}
          onClose={handleClose}
          triggerRef={playButtonRef}
          video={video}
        />
      )}
    </section>
  );
}
