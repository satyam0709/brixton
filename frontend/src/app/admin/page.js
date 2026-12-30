import { redirect } from "next/navigation";
import { AdminWorkspaceClient } from "@/components/admin/AdminWorkspaceClient";
import {
  getServerAdminSession,
  getServerAdminWorkspaceData,
} from "@/lib/api/admin-server";

export default async function AdminPage() {
  const { authenticated, session, cookieValue } = await getServerAdminSession();

  if (!authenticated) {
    redirect("/admin/login/");
  }

  const workspace = await getServerAdminWorkspaceData({
    cookieValue,
    role: session.user.role,
    permissions: session.user.permissions || [],
  });

  return (
    <AdminWorkspaceClient
      initialSession={session}
      modules={workspace.modules}
      initialStaffUsers={workspace.staffUsers}
      stats={workspace.stats}
      recentEnquiries={workspace.recentEnquiries}
      recentActivity={workspace.recentActivity}
    />
  );
}
