import Link from "next/link";
import { MailIcon, MapPinIcon } from "@/components/layout/Icons";
import { InnerBanner } from "@/components/layout/InnerBanner";
import {
  ENGINEERING_PARTS_CONTENT,
  orderCategoriesBySlugs,
  SIDEBAR_CATEGORY_ORDER,
  withEngineeringCategory,
} from "@/lib/content/engineering-parts";
import { CategoryEnquiryForm } from "./CategoryEnquiryForm";
import { ProductGrid } from "./ProductGrid";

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

export function EngineeringPartsView({
  category,
  categories = [],
  products = [],
  contact = null,
  categoryExistsInApi = false,
}) {
  const sidebarCategories = orderCategoriesBySlugs(
    withEngineeringCategory(categories),
    SIDEBAR_CATEGORY_ORDER
  );
  const phoneText = contact?.phone || "+91 98989 67165";
  const phoneHref = contact?.phoneHref || "tel:+919898967165";
  const emailText = contact?.email || "info@brixtonpower.in";
  const emailHref = contact?.emailHref || "mailto:info@brixtonpower.in";
  const addressText =
    contact?.address ||
    "Second House, Street No. 47/48, Digvijay Plot, Jamnagar - 361005, Gujarat, India";

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Products", href: "/products/" },
    { label: category.name },
  ];

  const { introParts } = ENGINEERING_PARTS_CONTENT;

  return (
    <>
      <InnerBanner title={category.name} breadcrumbs={breadcrumbs} />

      <section className="bg-brand-white py-14 lg:py-20">
        <div className="site-container">
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-10">
            <article
              data-testid="engineering-parts-main"
              className="space-y-10 lg:col-span-8"
            >
              <div>
                <h2 className="text-3xl font-bold tracking-tight text-brand-navy sm:text-[36px]">
                  {ENGINEERING_PARTS_CONTENT.heading}
                </h2>
                <p className="mt-4 text-[15px] leading-[1.85] text-brand-gray sm:text-base">
                  {introParts.prefix}
                  <strong className="font-semibold text-brand-navy">
                    {introParts.company}
                  </strong>
                  {introParts.middle}
                  <strong className="font-semibold text-brand-navy">
                    {introParts.product}
                  </strong>
                  {introParts.suffix}
                </p>
              </div>

              <div>
                <h3 className="text-2xl font-bold text-brand-navy sm:text-[28px]">
                  Technical Features &amp; Specifications
                </h3>
                <ul className="mt-4 space-y-3.5">
                  {ENGINEERING_PARTS_CONTENT.technicalFeatures.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 text-[15px] font-semibold leading-6 text-brand-navy"
                    >
                      <CircleArrowIcon className="mt-0.5 h-5 w-5 shrink-0 text-brand-red" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-2xl font-bold text-brand-navy sm:text-[28px]">
                  Applications
                </h3>
                <ul className="mt-4 space-y-3.5">
                  {ENGINEERING_PARTS_CONTENT.applications.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 text-[15px] font-semibold leading-6 text-brand-navy"
                    >
                      <CircleArrowIcon className="mt-0.5 h-5 w-5 shrink-0 text-brand-red" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-2xl font-bold text-brand-navy sm:text-[28px]">
                  Why Choose Us
                </h3>
                <ul className="mt-4 space-y-3.5">
                  {ENGINEERING_PARTS_CONTENT.whyChooseUs.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 text-[15px] font-semibold leading-6 text-brand-navy"
                    >
                      <CircleArrowIcon className="mt-0.5 h-5 w-5 shrink-0 text-brand-red" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-center text-2xl font-bold text-brand-navy sm:text-[28px]">
                  Our Products
                </h3>
                {products.length > 0 && (
                  <div className="mt-6">
                    <ProductGrid products={products} />
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-2xl font-bold text-brand-navy sm:text-[28px]">
                  Customization &amp; Compliance
                </h3>
                <div className="mt-4 space-y-4 text-[15px] leading-[1.85] text-brand-gray sm:text-base">
                  {ENGINEERING_PARTS_CONTENT.complianceParagraphs.map(
                    (paragraph) => (
                      <p key={paragraph.slice(0, 32)}>{paragraph}</p>
                    )
                  )}
                </div>
              </div>
            </article>

            <aside
              data-testid="engineering-parts-sidebar"
              className="space-y-8 lg:col-span-4"
            >
              <div>
                <h2 className="text-[22px] font-bold tracking-tight text-brand-navy">
                  Our Category
                </h2>
                <ul className="mt-4 space-y-2.5">
                  {sidebarCategories.map((item) => {
                    const isActive = item.slug === category.slug;
                    return (
                      <li key={item.slug}>
                        <Link
                          href={item.legacyPath}
                          aria-current={isActive ? "page" : undefined}
                          className={`block rounded-[4px] px-5 py-3.5 text-[15px] font-semibold transition-colors ${
                            isActive
                              ? "bg-brand-red text-brand-white"
                              : "bg-brand-blush text-brand-red hover:bg-brand-red hover:text-brand-white"
                          }`}
                        >
                          {item.name}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <CategoryEnquiryForm
                categorySlug={category.slug}
                categoryName={category.name}
                categoryExistsInApi={categoryExistsInApi}
              />

              <div className="rounded-[4px] bg-brand-blush px-6 py-8 text-center">
                <p className="text-[22px] font-bold text-brand-red">Call us</p>
                <a
                  href={phoneHref}
                  className="mt-2 inline-block text-lg font-semibold text-brand-navy transition-colors hover:text-brand-red"
                >
                  {phoneText}
                </a>
              </div>

              <div className="space-y-4 rounded-[4px] bg-brand-blush px-6 py-7">
                <div className="flex items-start gap-3.5">
                  <MapPinIcon className="mt-1 h-5 w-5 shrink-0 text-brand-red" />
                  <p className="text-[15px] leading-6 text-brand-navy">
                    {addressText}
                  </p>
                </div>
                <div className="flex items-center gap-3.5">
                  <MailIcon className="h-5 w-5 shrink-0 text-brand-red" />
                  <a
                    href={emailHref}
                    className="break-all text-[15px] font-medium text-brand-navy transition-colors hover:text-brand-red"
                  >
                    {emailText}
                  </a>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
