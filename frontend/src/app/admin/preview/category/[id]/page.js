import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AdminForbiddenNotice } from "@/components/admin/AdminForbiddenNotice";
import { CategoryArchiveView } from "@/components/catalogue/CategoryArchiveView";
import { fetchAdminEndpoint, getServerAdminSession } from "@/lib/api/admin-server";

export default async function AdminCategoryPreviewPage({ params }) {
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
        moduleLabel="Category Preview"
      />
    );
  }

  const [catRes, allCatsRes, prodRes] = await Promise.all([
    fetchAdminEndpoint(`/admin/categories/${encodeURIComponent(id)}`, {
      cookieValue,
      allowNotFound: true,
    }),
    fetchAdminEndpoint("/admin/categories", { cookieValue }),
    fetchAdminEndpoint("/admin/products", { cookieValue }),
  ]);
  const category = catRes.payload?.data;
  if (!category) {
    notFound();
  }
  const allProducts = (prodRes.payload.data || []).filter(
    (item) => item.categorySlug === category.slug && item.status !== "archived"
  );

  return (
    <div className="space-y-4">
      <div
        role="status"
        data-testid="draft-preview-banner"
        className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-brand-red/40 bg-brand-white px-4 py-3 text-sm text-brand-navy shadow-sm"
      >
        <p className="font-semibold">
          Draft Preview — Status: <span className="uppercase text-brand-red">{category.status}</span> (Not public unless published)
        </p>
        <Link href="/admin/categories/" className="text-xs font-semibold uppercase tracking-wider text-brand-red hover:underline">
          Back to Categories
        </Link>
      </div>
      <div className="overflow-hidden rounded-[8px] border border-border-subtle bg-brand-white">
        <CategoryArchiveView
          category={category}
          categories={allCatsRes.payload.data || []}
          products={allProducts}
          total={allProducts.length}
          page={1}
          limit={50}
        />
      </div>
    </div>
  );
}
