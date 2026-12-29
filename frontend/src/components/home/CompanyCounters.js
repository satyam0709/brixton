"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const ANIMATION_DURATION_MS = 900;
const numberFormatter = new Intl.NumberFormat("en-US");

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

export function CompanyCounters({ counters = [] }) {
  const containerRef = useRef(null);
  const hasAnimatedRef = useRef(false);
  const [displayValues, setDisplayValues] = useState(() =>
    counters.map((counter) => counter.target)
  );

  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  useEffect(() => {
    if (
      counters.length === 0 ||
      prefersReducedMotion ||
      hasAnimatedRef.current ||
      typeof IntersectionObserver === "undefined"
    ) {
      return undefined;
    }

    const node = containerRef.current;
    if (!node) {
      return undefined;
    }

    let frameId = null;

    const observer = new IntersectionObserver(
      (entries) => {
        const isVisible = entries.some((entry) => entry.isIntersecting);
        if (!isVisible || hasAnimatedRef.current) {
          return;
        }
        hasAnimatedRef.current = true;
        observer.disconnect();

        const startTime = performance.now();

        function tick(now) {
          const progress = Math.min((now - startTime) / ANIMATION_DURATION_MS, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          setDisplayValues(
            counters.map((counter) => Math.round(counter.target * eased))
          );
          if (progress < 1) {
            frameId = window.requestAnimationFrame(tick);
          } else {
            setDisplayValues(counters.map((counter) => counter.target));
          }
        }

        frameId = window.requestAnimationFrame(tick);
      },
      { threshold: 0.25 }
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, [counters, prefersReducedMotion]);

  if (counters.length === 0) {
    return null;
  }

  return (
    <dl
      ref={containerRef}
      data-testid="company-counters"
      className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3 sm:gap-4"
    >
      {counters.map((counter, index) => {
        const value = displayValues[index] ?? counter.target;
        const formatted = `${numberFormatter.format(value)}${counter.suffix || ""}`;
        return (
          <div key={counter.id} className="flex flex-col">
            <dt className="order-2 mt-1.5 text-sm font-medium text-brand-gray">
              {counter.label}
            </dt>
            <dd
              data-testid={`counter-value-${counter.id}`}
              className="order-1 text-[32px] font-extrabold leading-none tracking-tight text-brand-navy tabular-nums"
            >
              {formatted}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
