import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AdminForbiddenNotice } from "@/components/admin/AdminForbiddenNotice";
import { CompanyOverviewSection } from "@/components/home/CompanyOverviewSection";
import { HeroCarousel } from "@/components/home/HeroCarousel";
import { InnerBanner } from "@/components/layout/InnerBanner";
import { fetchAdminEndpoint, getServerAdminSession } from "@/lib/api/admin-server";

export default async function AdminPagePreviewPage({ params }) {
  const { key } = await params;
  const { authenticated, session, cookieValue } = await getServerAdminSession();
  if (!authenticated) {
    redirect("/admin/login/");
  }
  if (!(session.user.permissions || []).includes("catalogue:read")) {
    return (
      <AdminForbiddenNotice
        role={session.user.role}
        requiredPermission="catalogue:read"
        moduleLabel="Page Preview"
      />
    );
  }

  const pageRes = await fetchAdminEndpoint(`/admin/pages/${encodeURIComponent(key)}`, {
    cookieValue,
    allowNotFound: true,
  });
  const page = pageRes.payload?.data;
  if (!page) {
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
          Draft Preview ({key}) — Status: <span className="uppercase text-brand-red">{page.status}</span> (Not public unless published)
        </p>
        <Link href="/admin/pages/" className="text-xs font-semibold uppercase tracking-wider text-brand-red hover:underline">
          Back to Pages
        </Link>
      </div>
      <div className="overflow-hidden rounded-[8px] border border-border-subtle bg-brand-white">
        {key === "home" ? (
          <>
            <HeroCarousel slides={page.heroSlides || []} />
            {page.companyOverview?.heading && (
              <CompanyOverviewSection companyOverview={page.companyOverview} />
            )}
          </>
        ) : (
          <>
            <InnerBanner
              title={page.title}
              breadcrumbs={[{ label: "Home", href: "/" }, { label: page.title }]}
            />
            <div className="space-y-4 p-8">
              <h2 className="text-2xl font-bold text-brand-navy">
                {page.intro?.heading || page.heading || page.title}
              </h2>
              {(page.intro?.paragraphs || []).map((paragraph, idx) => (
                <p key={idx} className="text-sm leading-7 text-brand-gray">
                  {paragraph}
                </p>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
