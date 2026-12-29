import { redirect } from "next/navigation";
import { AdminForbiddenNotice } from "@/components/admin/AdminForbiddenNotice";
import { SettingsManager } from "@/components/admin/SettingsManager";
import { fetchAdminEndpoint, getServerAdminSession } from "@/lib/api/admin-server";

export default async function AdminSettingsPage() {
  const { authenticated, session, cookieValue } = await getServerAdminSession();
  if (!authenticated) {
    redirect("/admin/login/");
  }
  if (!(session.user.permissions || []).includes("settings:write")) {
    return (
      <AdminForbiddenNotice
        role={session.user.role}
        requiredPermission="settings:write"
        moduleLabel="Site Settings"
      />
    );
  }
  const settingsRes = await fetchAdminEndpoint("/admin/settings", {
    cookieValue,
    allowNotFound: true,
  });
  return (
    <SettingsManager
      session={session}
      initialSettings={settingsRes.payload?.data || null}
    />
  );
}
