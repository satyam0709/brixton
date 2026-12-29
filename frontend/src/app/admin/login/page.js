import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { getServerAdminSession } from "@/lib/api/admin-server";

export default async function AdminLoginPage() {
  const { authenticated, hadCookie } = await getServerAdminSession();

  if (authenticated) {
    redirect("/admin/");
  }

  return <AdminLoginForm sessionExpired={hadCookie} />;
}
