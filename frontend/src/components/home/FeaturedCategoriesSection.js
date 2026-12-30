import Image from "@/components/ui/CmsImage";
import Link from "next/link";
import { ArrowUpRightIcon } from "@/components/layout/Icons";

export function FeaturedCategoriesSection({ featuredCategories }) {
  const items = featuredCategories?.items || [];
  if (items.length === 0) {
    return null;
  }

  return (
    <section
      id="featured-categories"
      aria-labelledby="featured-categories-heading"
      className="bg-brand-blush py-16 lg:py-24"
    >
      <div className="site-container">
        <div data-animate="fade-up" className="text-center">
          <p className="inline-block rounded-full bg-brand-red px-5 py-2 text-xs font-semibold uppercase tracking-wider text-brand-white">
            {featuredCategories.eyebrow}
          </p>
          <h2
            id="featured-categories-heading"
            className="mx-auto mt-5 max-w-[740px] text-3xl font-bold leading-[1.2] tracking-tight text-brand-navy sm:text-4xl lg:text-[42px]"
          >
            {featuredCategories.heading}
          </h2>
        </div>

        <div
          data-animate-group="stagger"
          className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:mt-14 lg:grid-cols-5"
        >
          {items.map((item) => (
            <article
              key={item.id}
              data-animate="stagger-item"
              data-testid={`featured-category-${item.slug}`}
              className="group relative flex h-full flex-col items-center rounded-[10px] bg-brand-white p-4 pb-6 text-center shadow-[0_6px_24px_rgba(33,30,59,0.06)] transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-2 hover:shadow-[0_14px_32px_rgba(33,30,59,0.12)] focus-within:ring-2 focus-within:ring-brand-navy focus-within:ring-offset-2 focus-within:ring-offset-brand-blush motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <div className="aspect-square w-full overflow-hidden rounded-[8px] bg-brand-blush">
                <Image
                  src={item.image.src}
                  alt={item.image.alt}
                  width={item.image.width}
                  height={item.image.height}
                  sizes="(min-width: 1024px) 208px, (min-width: 768px) 30vw, (min-width: 640px) 45vw, 90vw"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none"
                />
              </div>

              <h3 className="mt-5 flex w-full flex-1 items-center justify-center break-words text-[18px] font-bold leading-[1.35] text-brand-navy">
                {item.name}
              </h3>

              <Link
                href={item.href}
                aria-label={`Learn more about ${item.name}`}
                className="mt-4 inline-flex items-center gap-2 rounded-sm px-2 py-1 text-xs font-semibold uppercase tracking-wider text-brand-red transition-colors hover:text-brand-navy focus-visible:outline-none after:absolute after:inset-0 after:content-['']"
              >
                <span>LEARN MORE</span>
                <ArrowUpRightIcon className="h-3.5 w-3.5 shrink-0 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none" />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
