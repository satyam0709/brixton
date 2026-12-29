import Image from "@/components/ui/CmsImage";
import Link from "next/link";
import { InnerBanner } from "@/components/layout/InnerBanner";
import { ArrowUpRightIcon } from "@/components/layout/Icons";
import { getPage, getPosts } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata() {
  let seo = null;
  try {
    const pageRes = await getPage("blogs");
    seo = pageRes?.data?.seo || null;
  } catch {
    seo = null;
  }
  return buildPageMetadata({
    title: "Blogs | Brixton Power Pvt Ltd",
    description:
      "Articles and industry insights from Brixton Power Pvt Ltd on brass manufacturing, precision components, and global exports.",
    pathname: "/blogs/",
    seo,
  });
}

export default async function BlogsPage() {
  const [pageRes, postsRes] = await Promise.all([
    getPage("blogs"),
    getPosts({ limit: 12 }),
  ]);
  const page = pageRes?.data;
  const posts = postsRes?.data || [];

  return (
    <>
      <InnerBanner
        title={page?.title || "Blogs"}
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Blogs" }]}
      />

      <section
        aria-labelledby="blogs-list-heading"
        className="bg-brand-blush py-16 lg:py-24"
      >
        <div className="site-container">
          <div className="text-center">
            <p className="inline-block rounded-full bg-brand-red px-5 py-2 text-xs font-semibold uppercase tracking-wider text-brand-white">
              {page?.eyebrow || "Our Insights"}
            </p>
            <h2
              id="blogs-list-heading"
              className="mx-auto mt-5 max-w-[680px] text-3xl font-bold leading-[1.2] tracking-tight text-brand-navy sm:text-4xl lg:text-[42px]"
            >
              {page?.heading || "Latest Articles & Industry Insights"}
            </h2>
          </div>

          {posts.length === 0 ? (
            <div
              data-testid="blogs-empty-state"
              className="mx-auto mt-12 max-w-xl rounded-[8px] border border-border-subtle bg-brand-white p-8 text-center"
            >
              <h3 className="text-xl font-bold text-brand-navy">
                No published articles yet
              </h3>
              <p className="mt-2 text-sm leading-6 text-brand-gray">
                Articles are not yet published. Please check back soon or browse
                our product catalogue.
              </p>
              <Link
                href="/products/"
                className="mt-5 inline-flex items-center rounded-[4px] bg-brand-red px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:bg-brand-red-hover"
              >
                Browse Products
              </Link>
            </div>
          ) : (
          <div className="mt-12 grid grid-cols-1 gap-7 md:grid-cols-2 lg:mt-14">
            {posts.map((post, index) => (
              <article
                key={post.id}
                data-testid={`blog-card-${post.slug}`}
                className="group relative flex h-full flex-col overflow-hidden rounded-[6px] bg-brand-white shadow-[0_6px_22px_rgba(33,30,59,0.06)] transition-shadow hover:shadow-[0_12px_30px_rgba(33,30,59,0.10)] focus-within:ring-2 focus-within:ring-brand-navy focus-within:ring-offset-2 focus-within:ring-offset-brand-blush"
              >
                {post.cover && (
                  <div className="aspect-[1024/481] w-full overflow-hidden bg-brand-navy/5">
                    <Image
                      src={post.cover.src}
                      alt={post.cover.alt}
                      width={post.cover.width}
                      height={post.cover.height}
                      priority={index === 0}
                      sizes="(min-width: 1024px) 580px, (min-width: 768px) 50vw, 100vw"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
                    />
                  </div>
                )}

                <div className="flex flex-1 flex-col p-6 pb-7">
                  {post.publishedAt && (
                    <p className="mb-3 text-xs font-medium text-brand-red">
                      {post.publishedAt}
                    </p>
                  )}

                  <h3 className="text-[20px] font-bold leading-[1.35] text-brand-navy">
                    {post.title}
                  </h3>

                  {post.excerpt && (
                    <p className="mt-3 flex-1 text-[15px] leading-[1.7] text-brand-gray">
                      {post.excerpt}
                      {post.excerpt.length >= 220 ? "..." : ""}
                    </p>
                  )}

                  <Link
                    href={post.legacyPath}
                    aria-label={`Read more: ${post.title}`}
                    className="mt-5 inline-flex w-fit items-center gap-2 rounded-sm text-xs font-semibold uppercase tracking-wider text-brand-red transition-colors hover:text-brand-navy after:absolute after:inset-0 after:content-['']"
                  >
                    <span>READ MORE</span>
                    <ArrowUpRightIcon className="h-3.5 w-3.5 shrink-0" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
          )}
        </div>
      </section>
    </>
  );
}
