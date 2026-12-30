import Link from "next/link";
import { ArrowUpRightIcon } from "./Icons";

export function ContactStrip({ contactStrip }) {
  return (
    <section
      aria-labelledby="contact-strip-heading"
      className="relative overflow-hidden bg-brand-white"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.45]"
        style={{
          backgroundImage:
            "radial-gradient(#d8d3d1 1.25px, transparent 1.25px)",
          backgroundSize: "18px 18px",
        }}
        aria-hidden="true"
      />
      <div className="site-container relative flex flex-col items-start justify-between gap-8 py-14 sm:py-16 md:flex-row md:items-center lg:py-24">
        <h2
          id="contact-strip-heading"
          data-animate="fade-up"
          className="max-w-2xl text-2xl font-bold leading-snug tracking-tight text-brand-navy sm:text-3xl lg:text-[38px] lg:leading-[1.2]"
        >
          {contactStrip.heading}
        </h2>
        <Link
          href={contactStrip.ctaHref}
          className="group/btn inline-flex shrink-0 items-center gap-4 rounded-sm border border-brand-red/70 bg-brand-white px-6 py-3.5 text-sm font-semibold text-brand-red transition-[transform,background-color,color] duration-300 hover:-translate-y-0.5 hover:bg-brand-red hover:text-brand-white motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:px-7 sm:py-4"
        >
          <span>{contactStrip.ctaLabel}</span>
          <ArrowUpRightIcon className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover/btn:translate-x-1 motion-reduce:transition-none" />
        </Link>
      </div>
    </section>
  );
}
