import { redirect } from "next/navigation";
import { AdminForbiddenNotice } from "@/components/admin/AdminForbiddenNotice";
import { CategoriesManager } from "@/components/admin/CategoriesManager";
import { fetchAdminEndpoint, getServerAdminSession } from "@/lib/api/admin-server";

export default async function AdminCategoriesPage() {
  const { authenticated, session, cookieValue } = await getServerAdminSession();
  if (!authenticated) {
    redirect("/admin/login/");
  }
  if (!(session.user.permissions || []).includes("catalogue:read")) {
    return (
      <AdminForbiddenNotice
        role={session.user.role}
        requiredPermission="catalogue:read"
        moduleLabel="Categories"
      />
    );
  }
  const [catRes, mediaRes] = await Promise.all([
    fetchAdminEndpoint("/admin/categories", { cookieValue }),
    fetchAdminEndpoint("/admin/media", { cookieValue }),
  ]);
  return (
    <CategoriesManager
      session={session}
      initialCategories={catRes.payload.data || []}
      initialMedia={mediaRes.payload.data || []}
    />
  );
}
