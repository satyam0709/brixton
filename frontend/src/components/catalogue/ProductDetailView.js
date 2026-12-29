import Image from "@/components/ui/CmsImage";
import Link from "next/link";
import { InnerBanner } from "@/components/layout/InnerBanner";
import { CategoryProductAccordion } from "./CategoryProductAccordion";
import { formatProductName } from "./display-name";
import { ProductEnquiryForm } from "./ProductEnquiryForm";

function CircleArrowIcon({ className = "h-5 w-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm1.7 13.7a1 1 0 0 1-1.4-1.4l1.3-1.3H8a1 1 0 0 1 0-2h5.6l-1.3-1.3a1 1 0 1 1 1.4-1.4l3 3a1 1 0 0 1 0 1.4Z" />
    </svg>
  );
}

export function ProductDetailView({
  product,
  categories = [],
  allProducts = [],
  contact,
}) {
  const displayName = formatProductName(product.name);
  const category = categories.find((item) => item.slug === product.categorySlug);
  const primaryImage = product.featuredImage || product.thumbnail || null;
  const isLargeImage = Boolean(primaryImage && primaryImage.width >= 800);

  const hasContent =
    product.detailStatus === "Present" &&
    (Boolean(product.overview) ||
      product.types.length > 0 ||
      product.sections.length > 0);

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Products", href: "/products/" },
    ...(category ? [{ label: category.name, href: category.legacyPath }] : []),
    { label: displayName },
  ];

  return (
    <>
      <InnerBanner title={displayName} breadcrumbs={breadcrumbs} />

      <section className="bg-brand-white py-12 lg:py-16">
        <div className="site-container">
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-10">
            <article
              data-testid="product-detail-main"
              className="space-y-10 lg:col-span-8"
            >
              {primaryImage && (
                <div
                  className={
                    isLargeImage
                      ? "overflow-hidden rounded-[8px] bg-brand-blush shadow-sm"
                      : "flex justify-center overflow-hidden rounded-[8px] border border-border-subtle bg-brand-blush p-6"
                  }
                >
                  <Image
                    src={primaryImage.src}
                    alt={displayName}
                    width={primaryImage.width}
                    height={primaryImage.height}
                    priority
                    sizes={
                      isLargeImage
                        ? "(min-width: 1024px) 760px, 100vw"
                        : "(min-width: 640px) 420px, 90vw"
                    }
                    className={
                      isLargeImage
                        ? "h-auto w-full object-cover"
                        : "h-auto w-full max-w-[420px] rounded-[6px] object-contain"
                    }
                  />
                </div>
              )}

              {!hasContent ? (
                <div
                  data-testid="product-detail-empty-fallback"
                  className="rounded-[8px] border border-dashed border-brand-red/40 bg-brand-blush p-8"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-brand-red">
                    Enquiry-only preview
                  </p>
                  <h2 className="mt-2 text-2xl font-bold text-brand-navy">
                    {displayName}
                  </h2>
                  <p className="mt-3 max-w-2xl text-[15px] leading-7 text-brand-gray">
                    Detailed technical copy and approved specifications for{" "}
                    <strong className="font-semibold text-brand-navy">
                      {displayName}
                    </strong>{" "}
                    are pending owner verification. No unapproved specifications
                    are displayed here.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <a
                      href="#product-enquiry-form"
                      className="inline-flex items-center rounded-[4px] bg-brand-red px-5 py-3 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:bg-brand-red-hover focus-on-dark"
                    >
                      Request Specifications
                    </a>
                    <Link
                      href={
                        category
                          ? `/products/?category=${encodeURIComponent(category.slug)}`
                          : "/products/"
                      }
                      className="inline-flex items-center rounded-[4px] border border-brand-navy/25 bg-brand-white px-5 py-3 text-xs font-semibold uppercase tracking-wider text-brand-navy transition-colors hover:border-brand-red hover:text-brand-red"
                    >
                      Back to {category ? category.name : "Products"}
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  {product.overview && (
                    <div>
                      <h2 className="text-2xl font-bold text-brand-navy sm:text-[28px]">
                        Overview
                      </h2>
                      <p className="mt-3 text-[15px] leading-[1.85] text-brand-gray sm:text-base">
                        {product.overview}
                      </p>
                    </div>
                  )}

                  {product.types.length > 0 && (
                    <div data-testid="product-types-section">
                      <h2 className="text-2xl font-bold text-brand-navy sm:text-[28px]">
                        Common Types of {displayName}
                      </h2>
                      <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                        {product.types.map((type, index) => (
                          <div
                            key={`${type.name}-${index}`}
                            data-testid="product-type-card"
                            className="flex h-full flex-col rounded-[8px] border border-border-subtle bg-brand-white p-6 text-center shadow-[0_4px_16px_rgba(33,30,59,0.04)]"
                          >
                            {type.image && (
                              <div className="mb-4 overflow-hidden rounded-[6px] bg-brand-blush p-3">
                                <Image
                                  src={type.image.src}
                                  alt={type.image.alt || type.name}
                                  width={type.image.width}
                                  height={type.image.height}
                                  sizes="(min-width: 1024px) 320px, 100vw"
                                  className="mx-auto h-auto max-h-40 w-auto object-contain"
                                />
                              </div>
                            )}
                            <h3 className="text-[18px] font-bold leading-snug text-brand-navy">
                              {type.name}
                            </h3>
                            {type.description && (
                              <p className="mt-2 text-sm leading-6 text-brand-gray">
                                {type.description}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {product.sections.map((section, index) => (
                    <div
                      key={`${section.heading}-${index}`}
                      data-testid="product-detail-section"
                    >
                      <h2 className="text-2xl font-bold text-brand-navy sm:text-[28px]">
                        {section.heading}
                      </h2>

                      {Array.isArray(section.paragraphs) &&
                        section.paragraphs.length > 0 && (
                          <div className="mt-3 space-y-3 text-[15px] leading-[1.85] text-brand-gray sm:text-base">
                            {section.paragraphs.map((paragraph, pIndex) => (
                              <p key={pIndex}>{paragraph}</p>
                            ))}
                          </div>
                        )}

                      {Array.isArray(section.items) &&
                        section.items.length > 0 && (
                          <ul className="mt-4 space-y-3">
                            {section.items.map((item, itemIndex) => (
                              <li
                                key={itemIndex}
                                className="flex items-start gap-3 text-[15px] font-semibold leading-6 text-brand-navy"
                              >
                                <CircleArrowIcon className="mt-0.5 h-5 w-5 shrink-0 text-brand-red" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                    </div>
                  ))}
                </>
              )}
            </article>

            <aside
              data-testid="product-detail-sidebar"
              className="space-y-8 lg:col-span-4"
            >
              <CategoryProductAccordion
                categories={categories}
                allProducts={allProducts}
                activeCategorySlug={product.categorySlug}
                activeLegacyPath={product.legacyPath}
              />
              <ProductEnquiryForm
                productId={product.id}
                productName={displayName}
                contact={contact}
              />
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
