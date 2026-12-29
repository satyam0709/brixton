import { redirect } from "next/navigation";
import { AdminForbiddenNotice } from "@/components/admin/AdminForbiddenNotice";
import { ProductsManager } from "@/components/admin/ProductsManager";
import { fetchAdminEndpoint, getServerAdminSession } from "@/lib/api/admin-server";

export default async function AdminProductsPage() {
  const { authenticated, session, cookieValue } = await getServerAdminSession();
  if (!authenticated) {
    redirect("/admin/login/");
  }
  if (!(session.user.permissions || []).includes("catalogue:read")) {
    return (
      <AdminForbiddenNotice
        role={session.user.role}
        requiredPermission="catalogue:read"
        moduleLabel="Products"
      />
    );
  }
  const [prodRes, catRes, mediaRes] = await Promise.all([
    fetchAdminEndpoint("/admin/products", { cookieValue }),
    fetchAdminEndpoint("/admin/categories", { cookieValue }),
    fetchAdminEndpoint("/admin/media", { cookieValue }),
  ]);
  return (
    <ProductsManager
      session={session}
      initialProducts={prodRes.payload.data || []}
      initialCategories={catRes.payload.data || []}
      initialMedia={mediaRes.payload.data || []}
    />
  );
}
