import { notFound, permanentRedirect } from "next/navigation";
import { CategoryArchiveView } from "@/components/catalogue/CategoryArchiveView";
import { EngineeringPartsView } from "@/components/catalogue/EngineeringPartsView";
import {
  getCategories,
  getProducts,
  getSettings,
  resolveRedirect,
} from "@/lib/content";
import {
  ENGINEERING_PARTS_CATEGORY,
  ENGINEERING_PARTS_SLUG,
} from "@/lib/content/engineering-parts";
import { buildPageMetadata } from "@/lib/seo/metadata";

const ARCHIVE_PAGE_SIZE = 12;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const normalizedSlug = String(slug || "").trim().toLowerCase();
  const categoriesRes = await getCategories();
  const categories = categoriesRes?.data || [];
  const apiCategory = categories.find((item) => item.slug === normalizedSlug);

  if (normalizedSlug === ENGINEERING_PARTS_SLUG) {
    const resolvedCategory = apiCategory
      ? { ...apiCategory, name: "Engineering Parts" }
      : ENGINEERING_PARTS_CATEGORY;
    return buildPageMetadata({
      title: "Engineering Parts | Brixton Power Pvt Ltd",
      description:
        "Precision-manufactured Engineering Parts by Brixton Power Pvt Ltd for industrial, mechanical, electrical, and automotive applications.",
      pathname: resolvedCategory.legacyPath,
      seo: apiCategory?.seo || null,
    });
  }

  if (!apiCategory) {
    const redirectRule = await resolveRedirect(`/product-category/${normalizedSlug}/`);
    if (redirectRule?.data?.toPath) {
      permanentRedirect(redirectRule.data.toPath);
    }
    notFound();
  }
  return buildPageMetadata({
    title: `${apiCategory.name} | Brixton Power Pvt Ltd`,
    description: `Browse ${apiCategory.name} brass and metal components manufactured by Brixton Power Pvt Ltd.`,
    pathname: apiCategory.legacyPath || `/product-category/${apiCategory.slug}/`,
    seo: apiCategory.seo || null,
  });
}

export default async function ProductCategoryPage({ params }) {
  const { slug } = await params;
  const normalizedSlug = String(slug || "").trim().toLowerCase();
  const categoriesRes = await getCategories();
  const categories = categoriesRes?.data || [];
  const apiCategory = categories.find((item) => item.slug === normalizedSlug);

  if (normalizedSlug === ENGINEERING_PARTS_SLUG) {
    const resolvedCategory = apiCategory
      ? { ...apiCategory, name: "Engineering Parts" }
      : ENGINEERING_PARTS_CATEGORY;
    const [settingsRes, result] = await Promise.all([
      getSettings(),
      apiCategory
        ? getProducts({
            category: apiCategory.slug,
            page: 1,
            limit: ARCHIVE_PAGE_SIZE,
          })
        : Promise.resolve({ data: [] }),
    ]);
    return (
      <EngineeringPartsView
        category={resolvedCategory}
        categories={categories}
        products={result?.data || []}
        contact={settingsRes?.data?.contact || null}
        categoryExistsInApi={Boolean(apiCategory)}
      />
    );
  }

  if (!apiCategory) {
    const redirectRule = await resolveRedirect(`/product-category/${normalizedSlug}/`);
    if (redirectRule?.data?.toPath) {
      permanentRedirect(redirectRule.data.toPath);
    }
    notFound();
  }

  const result = await getProducts({
    category: apiCategory.slug,
    page: 1,
    limit: ARCHIVE_PAGE_SIZE,
  });

  return (
    <CategoryArchiveView
      category={apiCategory}
      categories={categories}
      products={result?.data || []}
      total={result?.meta?.total || 0}
      page={1}
      limit={ARCHIVE_PAGE_SIZE}
    />
  );
}
