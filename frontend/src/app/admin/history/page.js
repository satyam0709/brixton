import { redirect } from "next/navigation";
import { HistoryViewer } from "@/components/admin/HistoryViewer";
import { fetchAdminEndpoint, getServerAdminSession } from "@/lib/api/admin-server";

export default async function AdminHistoryPage() {
  const { authenticated, session, cookieValue } = await getServerAdminSession();
  if (!authenticated) {
    redirect("/admin/login/");
  }
  const historyRes = await fetchAdminEndpoint("/admin/history", { cookieValue });
  return (
    <HistoryViewer
      session={session}
      initialRevisions={historyRes.payload.data || []}
    />
  );
}
