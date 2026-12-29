import { notFound, permanentRedirect } from "next/navigation";
import { ProductDetailView } from "@/components/catalogue/ProductDetailView";
import {
  getCategories,
  getProductByPath,
  getProducts,
  getSettings,
  resolveRedirect,
} from "@/lib/content";

export default async function ServiceProductDetailPage({ params }) {
  const { slug } = await params;
  const normalizedSlug = String(slug || "").trim().toLowerCase();
  const response = await getProductByPath("service", normalizedSlug);

  if (!response?.data) {
    const redirectRule = await resolveRedirect(`/service/${normalizedSlug}/`);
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
