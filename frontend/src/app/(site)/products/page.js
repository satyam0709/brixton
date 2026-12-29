import Link from "next/link";
import { CategoryFilterBar } from "@/components/catalogue/CategoryFilterBar";
import { ProductGrid } from "@/components/catalogue/ProductGrid";
import { InnerBanner } from "@/components/layout/InnerBanner";
import { getCategories, getProducts } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata({ searchParams }) {
  const params = await searchParams;
  const rawCategory =
    typeof params?.category === "string"
      ? params.category.trim().toLowerCase()
      : "";
  let activeCategory = null;
  if (rawCategory) {
    try {
      const categoriesRes = await getCategories();
      const categories = categoriesRes?.data || [];
      activeCategory = categories.find((item) => item.slug === rawCategory) || null;
    } catch {
      activeCategory = null;
    }
  }
  if (activeCategory) {
    return buildPageMetadata({
      title: `${activeCategory.name} | Products | Brixton Power Pvt Ltd`,
      description: `Browse ${activeCategory.name} precision brass and metal components from Brixton Power Pvt Ltd.`,
      pathname: `/product-category/${activeCategory.slug}/`,
      seo: activeCategory.seo || null,
    });
  }
  return buildPageMetadata({
    title: "Products | Brixton Power Pvt Ltd",
    description:
      "Browse the Brixton Power Pvt Ltd brass and metal manufacturing product catalogue across eight categories.",
    pathname: "/products/",
  });
}

export default async function ProductsPage({ searchParams }) {
  const params = await searchParams;
  const rawCategory =
    typeof params?.category === "string"
      ? params.category.trim().toLowerCase()
      : "";
  const categoriesRes = await getCategories();
  const categories = categoriesRes?.data || [];
  const activeCategory = rawCategory
    ? categories.find((item) => item.slug === rawCategory) || null
    : null;
  const isUnknownCategory = Boolean(rawCategory) && !activeCategory;

  const productResult = isUnknownCategory
    ? { data: [], meta: { total: 0 } }
    : await getProducts({
        category: activeCategory ? activeCategory.slug : undefined,
        page: 1,
        limit: 50,
      });

  const products = productResult?.data || [];
  const headingLabel = activeCategory ? activeCategory.name : "All Products";

  return (
    <>
      <InnerBanner
        title="Products"
        breadcrumbs={
          activeCategory
            ? [
                { label: "Home", href: "/" },
                { label: "Products", href: "/products/" },
                { label: activeCategory.name },
              ]
            : [{ label: "Home", href: "/" }, { label: "Products" }]
        }
      />

      <section className="bg-brand-white py-14 lg:py-20">
        <div className="site-container">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-brand-navy sm:text-4xl">
              Products
            </h2>
          </div>

          <CategoryFilterBar
            categories={categories}
            activeSlug={rawCategory}
            mode="query"
          />

          {isUnknownCategory ? (
            <div
              data-testid="unknown-category-notice"
              className="mx-auto mt-10 max-w-xl rounded-[8px] border border-border-subtle bg-brand-blush p-8 text-center"
            >
              <h3 className="text-xl font-bold text-brand-navy">
                Category not found
              </h3>
              <p className="mt-2 text-sm leading-6 text-brand-gray">
                No catalogue category matches{" "}
                <strong className="font-semibold text-brand-navy">
                  {rawCategory}
                </strong>
                . Select one of the available categories above or view all
                products.
              </p>
              <Link
                href="/products/"
                className="mt-5 inline-flex items-center rounded-[4px] bg-brand-red px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:bg-brand-red-hover"
              >
                View all products
              </Link>
            </div>
          ) : products.length === 0 ? (
            <div
              data-testid="catalogue-empty-state"
              className="mx-auto mt-10 max-w-xl rounded-[8px] border border-border-subtle bg-brand-blush p-8 text-center"
            >
              <h3 className="text-xl font-bold text-brand-navy">
                No published products available
              </h3>
              <p className="mt-2 text-sm leading-6 text-brand-gray">
                There are currently no published products in{" "}
                <strong className="font-semibold text-brand-navy">
                  {headingLabel}
                </strong>
                . Please check back later or contact our team for enquiries.
              </p>
              <Link
                href="/contactus/"
                className="mt-5 inline-flex items-center rounded-[4px] bg-brand-red px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:bg-brand-red-hover"
              >
                Contact Us
              </Link>
            </div>
          ) : (
            <>
              <p
                data-testid="catalogue-count"
                className="mt-6 text-center text-sm font-medium text-brand-gray"
              >
                Showing {products.length}{" "}
                {products.length === 1 ? "product" : "products"} in{" "}
                {headingLabel}
              </p>
              <ProductGrid products={products} />
            </>
          )}
        </div>
      </section>
    </>
  );
}
