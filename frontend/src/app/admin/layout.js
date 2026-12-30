import { AdminShellClient } from "@/components/admin/AdminShellClient";
import { getServerAdminSession } from "@/lib/api/admin-server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Staff Administration | Brixton Power Pvt Ltd",
  description: "Private staff administration portal.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default async function AdminLayout({ children }) {
  let session = null;
  try {
    const auth = await getServerAdminSession();
    if (auth.authenticated) {
      session = auth.session;
    }
  } catch {
    session = null;
  }

  return <AdminShellClient session={session}>{children}</AdminShellClient>;
}
