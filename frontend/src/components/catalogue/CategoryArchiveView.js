import { InnerBanner } from "@/components/layout/InnerBanner";
import { ArchivePagination } from "./ArchivePagination";
import { CategoryFilterBar } from "./CategoryFilterBar";
import { ProductGrid } from "./ProductGrid";

export function CategoryArchiveView({
  category,
  categories,
  products,
  total,
  page,
  limit,
}) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const startItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Products", href: "/products/" },
    page > 1
      ? { label: category.name, href: category.legacyPath }
      : { label: category.name },
  ];
  if (page > 1) {
    breadcrumbs.push({ label: `Page ${page}` });
  }

  return (
    <>
      <InnerBanner title={category.name} breadcrumbs={breadcrumbs} />
      <section className="bg-brand-white py-14 lg:py-20">
        <div className="site-container">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-brand-navy sm:text-4xl">
              {category.name}
            </h2>
            <p
              data-testid="archive-count"
              className="mt-2 text-sm font-medium text-brand-gray"
            >
              Showing {startItem}–{endItem} of {total}{" "}
              {total === 1 ? "product" : "products"} in {category.name}
            </p>
          </div>

          <CategoryFilterBar
            categories={categories}
            activeSlug={category.slug}
            mode="archive"
          />

          <ProductGrid products={products} />

          <ArchivePagination
            slug={category.slug}
            currentPage={page}
            totalPages={totalPages}
          />
        </div>
      </section>
    </>
  );
}
