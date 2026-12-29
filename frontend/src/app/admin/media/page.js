import { redirect } from "next/navigation";
import { AdminForbiddenNotice } from "@/components/admin/AdminForbiddenNotice";
import { MediaManager } from "@/components/admin/MediaManager";
import { fetchAdminEndpoint, getServerAdminSession } from "@/lib/api/admin-server";

export default async function AdminMediaPage() {
  const { authenticated, session, cookieValue } = await getServerAdminSession();
  if (!authenticated) {
    redirect("/admin/login/");
  }
  if (!(session.user.permissions || []).includes("catalogue:read")) {
    return (
      <AdminForbiddenNotice
        role={session.user.role}
        requiredPermission="catalogue:read"
        moduleLabel="Media Library"
      />
    );
  }
  const mediaRes = await fetchAdminEndpoint("/admin/media", { cookieValue });
  return <MediaManager session={session} initialMedia={mediaRes.payload.data || []} />;
}
