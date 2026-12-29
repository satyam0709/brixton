import { notFound, permanentRedirect } from "next/navigation";
import { ProductDetailView } from "@/components/catalogue/ProductDetailView";
import {
  getCategories,
  getProductByPath,
  getProducts,
  getSettings,
  resolveRedirect,
} from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const normalizedSlug = String(slug || "").trim().toLowerCase();
  const response = await getProductByPath("products", normalizedSlug);
  if (!response?.data) {
    const redirectRule = await resolveRedirect(`/products/${normalizedSlug}/`);
    if (redirectRule?.data?.toPath) {
      permanentRedirect(redirectRule.data.toPath);
    }
    notFound();
  }
  const product = response.data;
  const description =
    product.overview ||
    `Specifications and enquiry details for ${product.name} from Brixton Power Pvt Ltd.`;
  return buildPageMetadata({
    title: `${product.name} | Brixton Power Pvt Ltd`,
    description: description.slice(0, 160),
    pathname: product.legacyPath || `/products/${normalizedSlug}/`,
    seo: product.seo || null,
  });
}

export default async function ProductsSlugDetailPage({ params }) {
  const { slug } = await params;
  const normalizedSlug = String(slug || "").trim().toLowerCase();
  const response = await getProductByPath("products", normalizedSlug);

  if (!response?.data) {
    const redirectRule = await resolveRedirect(`/products/${normalizedSlug}/`);
    if (redirectRule?.data?.toPath) {
      permanentRedirect(redirectRule.data.toPath);
    }
    notFound();
  }

  const [categoriesRes, allProductsRes, settingsRes] = await Promise.all([
    getCategories(),
    getProducts({ limit: 100 }),
    getSettings(),
  ]);

  return (
    <ProductDetailView
      product={response.data}
      categories={categoriesRes?.data || []}
      allProducts={allProductsRes?.data || []}
      contact={settingsRes?.data?.contact || null}
    />
  );
}
