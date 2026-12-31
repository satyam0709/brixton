"use client";

import { useRef, useState } from "react";
import Image from "@/components/ui/CmsImage";
import { CompanyVideoModal } from "@/components/home/CompanyVideoModal";

const DEFAULT_VIDEO = {
  videoId: "vVoMe8oYPsw",
  title: "Brixton Power Pvt Ltd — Company Overview",
  embedUrl: "https://www.youtube-nocookie.com/embed/vVoMe8oYPsw?autoplay=1&rel=0",
  watchUrl: "https://www.youtube.com/watch?v=vVoMe8oYPsw",
};

export function AboutVideoImage({ image, alt, video = DEFAULT_VIDEO }) {
  const [modalOpen, setModalOpen] = useState(false);
  const triggerRef = useRef(null);

  if (!image?.src) {
    return null;
  }

  return (
    <div className="relative mx-auto w-full max-w-[540px] py-4 pl-6 pr-3 sm:pl-10">
      <svg
        aria-hidden="true"
        viewBox="0 0 180 180"
        className="pointer-events-none absolute -left-2 -top-4 h-36 w-36 text-brand-navy/35 sm:h-44 sm:w-44"
        fill="currentColor"
      >
        {[0, 1, 2, 3, 4, 5].map((ring) => {
          const radius = 16 + ring * 13;
          const count = 12 + ring * 6;
          return Array.from({ length: count }).map((_, idx) => {
            const angle = (idx / count) * Math.PI * 2;
            const cx = 90 + Math.cos(angle) * radius;
            const cy = 90 + Math.sin(angle) * radius;
            const dotR = ring < 2 ? 1.15 : ring < 4 ? 1.45 : 1.7;
            return <circle key={`${ring}-${idx}`} cx={cx.toFixed(1)} cy={cy.toFixed(1)} r={dotR} />;
          });
        })}
      </svg>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2 right-1 h-28 w-28 rounded-br-[12px] bg-brand-red sm:h-32 sm:w-32"
      />

      <div className="relative overflow-hidden rounded-[12px] bg-brand-blush shadow-[0_18px_40px_rgba(33,30,59,0.14)]">
        <Image
          src={image.src}
          alt={alt}
          width={image.width || 838}
          height={image.height || 560}
          priority
          sizes="(min-width: 1024px) 540px, 100vw"
          className="aspect-[4/3.6] h-auto w-full object-cover"
        />
      </div>

      {video?.embedUrl && (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setModalOpen(true)}
          aria-label="Play company overview video"
          data-testid="about-video-play"
          className="group absolute -bottom-1 right-16 z-10 flex h-16 w-16 items-center justify-center rounded-full bg-brand-red text-brand-white shadow-[0_10px_28px_rgba(211,80,70,0.45)] ring-4 ring-brand-white/80 transition-transform duration-200 hover:scale-105 hover:bg-brand-red-hover focus-on-dark sm:right-24 sm:h-[72px] sm:w-[72px]"
        >
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            className="ml-1 h-6 w-6 transition-transform duration-200 group-hover:scale-110"
            aria-hidden="true"
          >
            <path d="M8 5.14v13.72a1 1 0 0 0 1.53.85l10.67-6.86a1 1 0 0 0 0-1.7L9.53 4.29A1 1 0 0 0 8 5.14Z" />
          </svg>
        </button>
      )}

      <CompanyVideoModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        triggerRef={triggerRef}
        video={video}
      />
    </div>
  );
}
