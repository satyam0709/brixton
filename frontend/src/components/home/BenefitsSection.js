import Image from "@/components/ui/CmsImage";
import Link from "next/link";
import { ArrowUpRightIcon } from "@/components/layout/Icons";

function LightbulbHandsIcon({ className = "h-12 w-12" }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M32 10a12 12 0 0 0-7.5 21.4c1.3 1 2.1 2.6 2.1 4.2V37h10.8v-1.4c0-1.6.8-3.2 2.1-4.2A12 12 0 0 0 32 10Z" />
      <path d="M27.5 41h9" />
      <path d="M32 17v9" />
      <path d="M28.5 22.5 32 19l3.5 3.5" />
      <path d="M12 34c2 6 5 11 11 15l2 7h-9l-4-9V34Z" />
      <path d="M52 34c-2 6-5 11-11 15l-2 7h9l4-9V34Z" />
    </svg>
  );
}

function QualityBadgeIcon({ className = "h-12 w-12" }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="32" cy="26" r="13" />
      <path d="m26 26 4 4 8-8" />
      <path d="M32 8l4 3 5-1 2 5 5 2-1 5 3 4-3 4 1 5-5 2-2 5-5-1-4 3-4-3-5 1-2-5-5-2 1-5-3-4 3-4-1-5 5-2 2-5 5 1 4-3Z" />
      <path d="m24 41-5 15 10-5 3 5" />
      <path d="m40 41 5 15-10-5-3 5" />
    </svg>
  );
}

function GlobalReachIcon({ className = "h-12 w-12" }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="32" cy="26" r="15" />
      <ellipse cx="32" cy="26" rx="7" ry="15" />
      <path d="M17 26h30" />
      <path d="M19.5 18h25" />
      <path d="M19.5 34h25" />
      <path d="M14 48c4 4 9 6 16 6 8 0 15-2 20-7 2-2 1-5-2-5H35l-4-3h-8" />
      <path d="M14 44v11" />
    </svg>
  );
}

function CustomerCentricIcon({ className = "h-12 w-12" }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="36" cy="20" r="11" />
      <circle cx="32" cy="18" r="1.2" fill="currentColor" />
      <circle cx="40" cy="18" r="1.2" fill="currentColor" />
      <path d="M31.5 23.5c2.2 2.5 6.8 2.5 9 0" />
      <path d="M16 41h7v14h-7z" />
      <path d="M23 42h9l4-10c1-2.2 4-1.8 4 1v6h6c2.2 0 3.7 2 3.2 4.1l-2.2 8.2C46.5 53.5 44.6 55 42.3 55H23" />
    </svg>
  );
}

const ICON_COMPONENTS = {
  legacy: LightbulbHandsIcon,
  quality: QualityBadgeIcon,
  global: GlobalReachIcon,
  customer: CustomerCentricIcon,
};

export function BenefitsSection({ benefits }) {
  const items = benefits?.items || [];
  if (!benefits || items.length === 0) {
    return null;
  }

  return (
    <section
      id="why-brixton-power"
      aria-labelledby="benefits-heading"
      className="bg-brand-blush py-16 lg:py-24"
    >
      <div className="site-container">
        <div data-animate="fade-up" className="text-center">
          <p className="inline-block rounded-full bg-brand-red px-5 py-2 text-xs font-semibold uppercase tracking-wider text-brand-white">
            {benefits.eyebrow}
          </p>
          <h2
            id="benefits-heading"
            className="mx-auto mt-5 max-w-[680px] text-3xl font-bold leading-[1.2] tracking-tight text-brand-navy sm:text-4xl lg:text-[42px]"
          >
            {benefits.heading}
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 items-start gap-10 lg:mt-14 lg:grid-cols-12 lg:gap-12">
          <ul
            data-animate-group="stagger"
            className="space-y-9 lg:col-span-6"
          >
            {items.map((item) => {
              const Icon = ICON_COMPONENTS[item.icon] || LightbulbHandsIcon;
              return (
                <li
                  key={item.id}
                  data-animate="stagger-item"
                  className="flex items-start gap-5 sm:gap-6"
                >
                  <div className="shrink-0 pt-1 text-brand-red">
                    <Icon className="h-12 w-12 sm:h-14 sm:w-14" />
                  </div>
                  <div>
                    <h3 className="text-[20px] font-bold leading-snug text-brand-navy sm:text-[22px]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-[15px] leading-[1.75] text-brand-gray">
                      {item.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="lg:col-span-6">
            {benefits.image?.src && (
              <div
                data-animate="image-wipe"
                className="overflow-hidden rounded-[8px] bg-brand-white shadow-[0_8px_28px_rgba(33,30,59,0.08)]"
              >
                <Image
                  data-animate="parallax"
                  src={benefits.image.src}
                  alt={benefits.image.alt || benefits.heading || "Benefits"}
                  width={benefits.image.width}
                  height={benefits.image.height}
                  sizes="(min-width: 1024px) 560px, 100vw"
                  className="aspect-[640/540] h-full w-full object-cover will-change-transform"
                />
              </div>
            )}

            <div className="mt-7">
              <Link
                href={benefits.ctaHref || "/aboutus/"}
                className="group/btn inline-flex items-center gap-3 rounded-[4px] bg-brand-red px-7 py-3.5 text-xs font-semibold uppercase tracking-wider text-brand-white transition-[transform,background-color] duration-300 hover:-translate-y-0.5 hover:bg-brand-red-hover motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:text-[13px]"
              >
                <span>{benefits.ctaLabel || "Learn More"}</span>
                <ArrowUpRightIcon className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover/btn:translate-x-1 motion-reduce:transition-none" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
