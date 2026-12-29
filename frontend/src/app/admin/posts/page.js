import { redirect } from "next/navigation";
import { AdminForbiddenNotice } from "@/components/admin/AdminForbiddenNotice";
import { PostsManager } from "@/components/admin/PostsManager";
import { fetchAdminEndpoint, getServerAdminSession } from "@/lib/api/admin-server";

export default async function AdminPostsPage() {
  const { authenticated, session, cookieValue } = await getServerAdminSession();
  if (!authenticated) {
    redirect("/admin/login/");
  }
  if (!(session.user.permissions || []).includes("catalogue:read")) {
    return (
      <AdminForbiddenNotice
        role={session.user.role}
        requiredPermission="catalogue:read"
        moduleLabel="Blog Posts"
      />
    );
  }
  const [postsRes, mediaRes] = await Promise.all([
    fetchAdminEndpoint("/admin/posts", { cookieValue }),
    fetchAdminEndpoint("/admin/media", { cookieValue }),
  ]);
  return (
    <PostsManager
      session={session}
      initialPosts={postsRes.payload.data || []}
      initialMedia={mediaRes.payload.data || []}
    />
  );
}
