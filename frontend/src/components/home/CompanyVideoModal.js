"use client";

import { useEffect, useRef } from "react";
import { CloseIcon } from "@/components/layout/Icons";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])';

export function CompanyVideoModal({ open, onClose, triggerRef, video }) {
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    const triggerElement = triggerRef.current;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === "Tab" && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll(FOCUSABLE_SELECTOR)
        );
        if (focusable.length === 0) {
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      triggerElement?.focus();
    };
  }, [open, onClose, triggerRef]);

  if (!open || !video) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8">
      <div
        className="fixed inset-0 bg-brand-navy/85"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={dialogRef}
        id="company-video-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="company-video-modal-title"
        data-testid="company-video-modal"
        className="relative z-10 w-full max-w-5xl rounded-lg bg-brand-navy p-4 text-brand-white shadow-2xl sm:p-5"
      >
        <div className="mb-3 flex items-center justify-between gap-4">
          <h2
            id="company-video-modal-title"
            className="truncate text-sm font-semibold text-brand-white sm:text-base"
          >
            {video.title}
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close video dialog"
            data-testid="company-video-close"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-brand-white/10 text-brand-white transition-colors hover:bg-brand-red focus-on-dark"
          >
            <CloseIcon className="h-6 w-6" />
          </button>
        </div>

        <div className="relative aspect-video w-full overflow-hidden rounded-md bg-black">
          <iframe
            src={video.embedUrl}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="h-full w-full border-0"
          />
        </div>

        <div className="mt-3 flex justify-end">
          <a
            href={video.watchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-brand-blush underline-offset-4 hover:underline focus-on-dark"
          >
            Watch on YouTube
          </a>
        </div>
      </div>
    </div>
  );
}
