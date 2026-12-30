"use client";

import { CountUp } from "countup.js";
import { useEffect, useRef, useSyncExternalStore } from "react";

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
  const valueRefs = useRef([]);
  const hasAnimatedRef = useRef(false);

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

    const observer = new IntersectionObserver(
      (entries) => {
        const isVisible = entries.some((entry) => entry.isIntersecting);
        if (!isVisible || hasAnimatedRef.current) {
          return;
        }
        hasAnimatedRef.current = true;
        observer.disconnect();

        counters.forEach((counter, index) => {
          const targetEl = valueRefs.current[index];
          if (!targetEl) {
            return;
          }
          const instance = new CountUp(targetEl, counter.target, {
            startVal: 0,
            duration: 2,
            separator: ",",
            suffix: counter.suffix || "",
            useEasing: true,
          });
          if (!instance.error) {
            instance.start();
          }
        });
      },
      { threshold: 0.25 }
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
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
        const formatted = `${numberFormatter.format(counter.target)}${counter.suffix || ""}`;
        return (
          <div key={counter.id} className="flex flex-col">
            <dt className="order-2 mt-1.5 text-sm font-medium text-brand-gray">
              {counter.label}
            </dt>
            <dd
              ref={(el) => {
                valueRefs.current[index] = el;
              }}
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
