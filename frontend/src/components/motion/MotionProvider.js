"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

gsap.registerPlugin(ScrollTrigger);

export function MotionProvider() {
  const pathname = usePathname();

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return undefined;
    }

    const ctx = gsap.context(() => {
      const fadeElements = gsap.utils.toArray('[data-animate="fade-up"]');
      fadeElements.forEach((element) => {
        gsap.from(element, {
          y: 40,
          opacity: 0,
          duration: 0.75,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: element,
            start: "top 88%",
            once: true,
          },
        });
      });

      const staggerGroups = gsap.utils.toArray('[data-animate-group="stagger"]');
      staggerGroups.forEach((group) => {
        const items = group.querySelectorAll('[data-animate="stagger-item"]');
        if (items.length === 0) {
          return;
        }
        gsap.from(items, {
          y: 40,
          opacity: 0,
          duration: 0.65,
          stagger: 0.1,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: group,
            start: "top 86%",
            once: true,
          },
        });
      });

      const wipeElements = gsap.utils.toArray('[data-animate="image-wipe"]');
      wipeElements.forEach((element) => {
        gsap.from(element, {
          clipPath: "inset(0 100% 0 0)",
          duration: 0.9,
          ease: "power3.inOut",
          clearProps: "clipPath",
          scrollTrigger: {
            trigger: element,
            start: "top 86%",
            once: true,
          },
        });
      });

      const mm = gsap.matchMedia();
      mm.add("(min-width: 768px)", () => {
        const parallaxElements = gsap.utils.toArray('[data-animate="parallax"]');
        parallaxElements.forEach((element) => {
          gsap.fromTo(
            element,
            { yPercent: -5, scale: 1.08 },
            {
              yPercent: 5,
              scale: 1.08,
              ease: "none",
              scrollTrigger: {
                trigger: element.parentElement || element,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.6,
              },
            }
          );
        });
      });
    });

    ScrollTrigger.refresh();

    return () => {
      ctx.revert();
    };
  }, [pathname]);

  return null;
}
