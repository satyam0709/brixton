import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { getServerAdminSession } from "@/lib/api/admin-server";

export default async function AdminLoginPage({ searchParams }) {
  const { authenticated, hadCookie } = await getServerAdminSession();

  if (authenticated) {
    redirect("/admin/");
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const rawToken =
    typeof resolvedParams?.resetToken === "string"
      ? resolvedParams.resetToken.trim()
      : "";

  return (
    <AdminLoginForm
      sessionExpired={hadCookie}
      initialResetToken={rawToken}
    />
  );
}
