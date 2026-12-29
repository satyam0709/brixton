import { notFound, redirect } from "next/navigation";
import { CategoryArchiveView } from "@/components/catalogue/CategoryArchiveView";
import { getCategories, getProducts } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo/metadata";

const ARCHIVE_PAGE_SIZE = 12;
const POSITIVE_INTEGER_PATTERN = /^[1-9]\d*$/;

export async function generateMetadata({ params }) {
  const { slug, number } = await params;
  const categoriesRes = await getCategories();
  const categories = categoriesRes?.data || [];
  const category = categories.find((item) => item.slug === slug);
  if (!category || !POSITIVE_INTEGER_PATTERN.test(String(number || ""))) {
    notFound();
  }
  const pageNumber = Number(number);
  if (pageNumber === 1) {
    redirect(`/product-category/${category.slug}/`);
  }
  return buildPageMetadata({
    title: `${category.name} - Page ${pageNumber} | Brixton Power Pvt Ltd`,
    description: `Page ${pageNumber} of ${category.name} brass and metal components manufactured by Brixton Power Pvt Ltd.`,
    pathname: `/product-category/${category.slug}/page/${pageNumber}/`,
  });
}

export default async function ProductCategoryPaginatedPage({ params }) {
  const { slug, number } = await params;
  const categoriesRes = await getCategories();
  const categories = categoriesRes?.data || [];
  const category = categories.find((item) => item.slug === slug);

  if (!category) {
    notFound();
  }

  if (!POSITIVE_INTEGER_PATTERN.test(String(number || ""))) {
    notFound();
  }

  const pageNumber = Number(number);
  if (pageNumber === 1) {
    redirect(`/product-category/${category.slug}/`);
  }

  const result = await getProducts({
    category: category.slug,
    page: pageNumber,
    limit: ARCHIVE_PAGE_SIZE,
  });

  const total = result?.meta?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / ARCHIVE_PAGE_SIZE));
  if (pageNumber > totalPages) {
    notFound();
  }

  return (
    <CategoryArchiveView
      category={category}
      categories={categories}
      products={result?.data || []}
      total={total}
      page={pageNumber}
      limit={ARCHIVE_PAGE_SIZE}
    />
  );
}
