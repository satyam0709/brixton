import { redirect } from "next/navigation";
import { AdminForbiddenNotice } from "@/components/admin/AdminForbiddenNotice";
import { PagesManager } from "@/components/admin/PagesManager";
import { fetchAdminEndpoint, getServerAdminSession } from "@/lib/api/admin-server";

export default async function AdminPagesPage() {
  const { authenticated, session, cookieValue } = await getServerAdminSession();
  if (!authenticated) {
    redirect("/admin/login/");
  }
  if (!(session.user.permissions || []).includes("catalogue:read")) {
    return (
      <AdminForbiddenNotice
        role={session.user.role}
        requiredPermission="catalogue:read"
        moduleLabel="Pages & Sections"
      />
    );
  }
  const [pagesRes, mediaRes] = await Promise.all([
    fetchAdminEndpoint("/admin/pages", { cookieValue }),
    fetchAdminEndpoint("/admin/media", { cookieValue }),
  ]);
  return (
    <PagesManager
      session={session}
      initialPages={pagesRes.payload.data || []}
      initialMedia={mediaRes.payload.data || []}
    />
  );
}
