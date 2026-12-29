import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AdminForbiddenNotice } from "@/components/admin/AdminForbiddenNotice";
import { InnerBanner } from "@/components/layout/InnerBanner";
import CmsImage from "@/components/ui/CmsImage";
import { fetchAdminEndpoint, getServerAdminSession } from "@/lib/api/admin-server";

export default async function AdminPostPreviewPage({ params }) {
  const { id } = await params;
  const { authenticated, session, cookieValue } = await getServerAdminSession();
  if (!authenticated) {
    redirect("/admin/login/");
  }
  if (!(session.user.permissions || []).includes("catalogue:read")) {
    return (
      <AdminForbiddenNotice
        role={session.user.role}
        requiredPermission="catalogue:read"
        moduleLabel="Post Preview"
      />
    );
  }

  const postRes = await fetchAdminEndpoint(`/admin/posts/${encodeURIComponent(id)}`, {
    cookieValue,
    allowNotFound: true,
  });
  const post = postRes.payload?.data;
  if (!post) {
    notFound();
  }

  return (
    <div className="space-y-4">
      <div
        role="status"
        data-testid="draft-preview-banner"
        className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-brand-red/40 bg-brand-white px-4 py-3 text-sm text-brand-navy shadow-sm"
      >
        <p className="font-semibold">
          Draft Preview — Status: <span className="uppercase text-brand-red">{post.status}</span> (Not public unless published)
        </p>
        <Link href="/admin/posts/" className="text-xs font-semibold uppercase tracking-wider text-brand-red hover:underline">
          Back to Posts
        </Link>
      </div>
      <div className="overflow-hidden rounded-[8px] border border-border-subtle bg-brand-white">
        <InnerBanner
          title={post.title}
          breadcrumbs={[
            { label: "Home", href: "/" },
            { label: "Blogs", href: "/blogs/" },
            { label: post.title },
          ]}
        />
        <article className="mx-auto max-w-4xl space-y-5 px-6 py-12 text-[16px] leading-[1.85] text-brand-gray">
          {post.cover && (
            <div className="mb-8 overflow-hidden rounded-[8px] bg-brand-blush">
              <CmsImage
                src={post.cover.src}
                alt={post.cover.alt || post.title}
                width={post.cover.width}
                height={post.cover.height}
                className="h-auto w-full object-cover"
              />
            </div>
          )}
          {(post.bodyBlocks || []).map((block, index) => {
            if (block.tag === "h2") {
              return (
                <h2 key={index} className="pt-3 text-2xl font-bold text-brand-navy">
                  {block.text}
                </h2>
              );
            }
            if (block.tag === "h3") {
              return (
                <h3 key={index} className="pt-2 text-xl font-bold text-brand-navy">
                  {block.text}
                </h3>
              );
            }
            return <p key={index}>{block.text}</p>;
          })}
        </article>
      </div>
    </div>
  );
}
