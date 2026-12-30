import Image from "@/components/ui/CmsImage";
import Link from "next/link";
import { ArrowUpRightIcon } from "@/components/layout/Icons";
import { formatProductName } from "./display-name";

export function ProductCard({ product }) {
  const displayName = formatProductName(product.name);
  const image = product.featuredImage || product.thumbnail || null;

  return (
    <article
      data-animate="stagger-item"
      data-testid={`product-card-${product.id}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-[8px] border border-border-subtle bg-brand-white shadow-[0_4px_16px_rgba(33,30,59,0.05)] transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-2 hover:shadow-[0_14px_32px_rgba(33,30,59,0.12)] focus-within:ring-2 focus-within:ring-brand-navy focus-within:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <div className="relative aspect-[300/141] w-full overflow-hidden bg-brand-blush">
        {image ? (
          <Image
            src={image.src}
            alt={displayName}
            width={image.width}
            height={image.height}
            sizes="(min-width: 1024px) 368px, (min-width: 640px) 46vw, 94vw"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none"
          />
        ) : (
          <div
            data-testid="product-image-fallback"
            className="flex h-full w-full flex-col items-center justify-center p-4 text-center"
          >
            <div className="flex h-full w-full flex-col items-center justify-center rounded-[6px] border border-dashed border-brand-red/35 bg-brand-white/60 px-4">
              <span className="rounded-full bg-brand-red/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-brand-red">
                Image pending
              </span>
              <span className="mt-2 line-clamp-2 text-sm font-bold text-brand-navy">
                {displayName}
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-1 items-center justify-between gap-3 border-t border-border-subtle px-4 py-3.5">
        <h3 className="text-[15px] font-bold leading-snug text-brand-navy transition-colors group-hover:text-brand-red">
          {displayName}
        </h3>
        <Link
          href={product.legacyPath}
          aria-label={`View ${displayName}`}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm text-brand-red transition-colors hover:text-brand-navy after:absolute after:inset-0 after:content-['']"
        >
          <ArrowUpRightIcon className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none" />
        </Link>
      </div>
    </article>
  );
}
