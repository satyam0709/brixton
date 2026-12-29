import { redirect } from "next/navigation";
import { AdminForbiddenNotice } from "@/components/admin/AdminForbiddenNotice";
import { EnquiriesManager } from "@/components/admin/EnquiriesManager";
import { fetchAdminEndpoint, getServerAdminSession } from "@/lib/api/admin-server";

export default async function AdminEnquiriesPage() {
  const { authenticated, session, cookieValue } = await getServerAdminSession();
  if (!authenticated) {
    redirect("/admin/login/");
  }
  if (!(session.user.permissions || []).includes("enquiries:read")) {
    return (
      <AdminForbiddenNotice
        role={session.user.role}
        requiredPermission="enquiries:read"
        moduleLabel="Enquiries"
      />
    );
  }
  const enquiriesRes = await fetchAdminEndpoint("/admin/enquiries", { cookieValue });
  return (
    <EnquiriesManager
      session={session}
      initialEnquiries={enquiriesRes.payload.data || []}
    />
  );
}
