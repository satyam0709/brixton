import { notFound, permanentRedirect } from "next/navigation";
import { CategoryArchiveView } from "@/components/catalogue/CategoryArchiveView";
import { getCategories, getProducts, resolveRedirect } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo/metadata";

const ARCHIVE_PAGE_SIZE = 12;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const normalizedSlug = String(slug || "").trim().toLowerCase();
  const categoriesRes = await getCategories();
  const categories = categoriesRes?.data || [];
  const category = categories.find((item) => item.slug === normalizedSlug);
  if (!category) {
    const redirectRule = await resolveRedirect(`/product-category/${normalizedSlug}/`);
    if (redirectRule?.data?.toPath) {
      permanentRedirect(redirectRule.data.toPath);
    }
    notFound();
  }
  return buildPageMetadata({
    title: `${category.name} | Brixton Power Pvt Ltd`,
    description: `Browse ${category.name} brass and metal components manufactured by Brixton Power Pvt Ltd.`,
    pathname: category.legacyPath || `/product-category/${category.slug}/`,
    seo: category.seo || null,
  });
}

export default async function ProductCategoryPage({ params }) {
  const { slug } = await params;
  const normalizedSlug = String(slug || "").trim().toLowerCase();
  const categoriesRes = await getCategories();
  const categories = categoriesRes?.data || [];
  const category = categories.find((item) => item.slug === normalizedSlug);

  if (!category) {
    const redirectRule = await resolveRedirect(`/product-category/${normalizedSlug}/`);
    if (redirectRule?.data?.toPath) {
      permanentRedirect(redirectRule.data.toPath);
    }
    notFound();
  }

  const result = await getProducts({
    category: category.slug,
    page: 1,
    limit: ARCHIVE_PAGE_SIZE,
  });

  return (
    <CategoryArchiveView
      category={category}
      categories={categories}
      products={result?.data || []}
      total={result?.meta?.total || 0}
      page={1}
      limit={ARCHIVE_PAGE_SIZE}
    />
  );
}
