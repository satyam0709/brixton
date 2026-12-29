import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AdminForbiddenNotice } from "@/components/admin/AdminForbiddenNotice";
import { ProductDetailView } from "@/components/catalogue/ProductDetailView";
import { fetchAdminEndpoint, getServerAdminSession } from "@/lib/api/admin-server";

export default async function AdminProductPreviewPage({ params }) {
  const { id } = await params;
  const { authenticated, session, cookieValue } = await getServerAdminSession();
  if (!authenticated) {
    redirect("/admin/login/");
  }
  if (!(session.user.permissions || []).includes("catalogue:read")) {
    return (
      <AdminForbiddenNotice
        role={session.user.role}
        requiredPermission="catalogue:read"
        moduleLabel="Product Preview"
      />
    );
  }

  const [prodRes, catsRes, allProdsRes] = await Promise.all([
    fetchAdminEndpoint(`/admin/products/${encodeURIComponent(id)}`, {
      cookieValue,
      allowNotFound: true,
    }),
    fetchAdminEndpoint("/admin/categories", { cookieValue }),
    fetchAdminEndpoint("/admin/products", { cookieValue }),
  ]);
  const product = prodRes.payload?.data;
  if (!product) {
    notFound();
  }

  return (
    <div className="space-y-4">
      <div
        role="status"
        data-testid="draft-preview-banner"
        className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-brand-red/40 bg-brand-white px-4 py-3 text-sm text-brand-navy shadow-sm"
      >
        <p className="font-semibold">
          Draft Preview — Status: <span className="uppercase text-brand-red">{product.status}</span> (Not public unless published)
        </p>
        <Link href="/admin/products/" className="text-xs font-semibold uppercase tracking-wider text-brand-red hover:underline">
          Back to Products
        </Link>
      </div>
      <div className="overflow-hidden rounded-[8px] border border-border-subtle bg-brand-white">
        <ProductDetailView
          product={product}
          categories={catsRes.payload.data || []}
          allProducts={allProdsRes.payload.data || []}
          contact={null}
        />
      </div>
    </div>
  );
}
