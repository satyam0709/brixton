import Image from "@/components/ui/CmsImage";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { InnerBanner } from "@/components/layout/InnerBanner";
import { ArrowUpRightIcon } from "@/components/layout/Icons";
import {
  RESERVED_ROOT_SLUGS,
  VALID_SLUG_PATTERN,
  getPostBySlug,
  getPosts,
  resolveRedirect,
} from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo/metadata";

function renderBodyParagraph(text, key) {
  const leadInMatch = /^([^:]{2,48}):(\S.*)$/.exec(text);
  if (leadInMatch) {
    const [, label, rest] = leadInMatch;
    return (
      <p key={key}>
        <strong className="font-semibold text-brand-navy">{label}:</strong>{" "}
        {rest}
      </p>
    );
  }

  if (text.endsWith(":") && text.length <= 64) {
    return (
      <h2
        key={key}
        className="pt-2 text-xl font-bold text-brand-navy sm:text-2xl"
      >
        {text.slice(0, -1)}
      </h2>
    );
  }

  return <p key={key}>{text}</p>;
}

export async function generateMetadata({ params }) {
  const { articleSlug } = await params;
  const normalizedSlug = String(articleSlug || "").trim().toLowerCase();
  if (
    !normalizedSlug ||
    RESERVED_ROOT_SLUGS.has(normalizedSlug) ||
    !VALID_SLUG_PATTERN.test(normalizedSlug)
  ) {
    notFound();
  }

  const response = await getPostBySlug(normalizedSlug);
  if (!response?.data) {
    const redirectRule = await resolveRedirect(`/${normalizedSlug}/`);
    if (redirectRule?.data?.toPath) {
      permanentRedirect(redirectRule.data.toPath);
    }
    notFound();
  }

  return buildPageMetadata({
    title: `${response.data.title} | Brixton Power Pvt Ltd`,
    description: response.data.excerpt || "",
    pathname: response.data.legacyPath || `/${normalizedSlug}/`,
    seo: response.data.seo || null,
    openGraphType: "article",
  });
}

export default async function ArticlePage({ params }) {
  const { articleSlug } = await params;
  const normalizedSlug = String(articleSlug || "").trim().toLowerCase();

  if (
    !normalizedSlug ||
    RESERVED_ROOT_SLUGS.has(normalizedSlug) ||
    !VALID_SLUG_PATTERN.test(normalizedSlug)
  ) {
    notFound();
  }

  const response = await getPostBySlug(normalizedSlug);
  if (!response?.data) {
    const redirectRule = await resolveRedirect(`/${normalizedSlug}/`);
    if (redirectRule?.data?.toPath) {
      permanentRedirect(redirectRule.data.toPath);
    }
    notFound();
  }

  const post = response.data;
  const postsRes = await getPosts({ limit: 12 });
  const relatedPosts = (postsRes?.data || []).filter(
    (item) => item.slug !== post.slug
  );

  return (
    <>
      <InnerBanner
        title={post.title}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Blogs", href: "/blogs/" },
          { label: post.title },
        ]}
      />

      <article className="bg-brand-white py-16 lg:py-24">
        <div className="site-container max-w-4xl">
          {post.cover && (
            <div className="mb-10 overflow-hidden rounded-[8px] bg-brand-blush shadow-[0_6px_22px_rgba(33,30,59,0.06)]">
              <Image
                src={post.cover.src}
                alt={post.cover.alt}
                width={post.cover.width}
                height={post.cover.height}
                priority
                sizes="(min-width: 1024px) 896px, 100vw"
                className="h-auto w-full object-cover"
              />
            </div>
          )}

          <div className="space-y-5 text-[16px] leading-[1.85] text-brand-gray">
            {post.bodyBlocks.map((block, index) => {
              if (block.tag === "h2") {
                return (
                  <h2
                    key={index}
                    className="pt-3 text-2xl font-bold text-brand-navy"
                  >
                    {block.text}
                  </h2>
                );
              }
              if (block.tag === "h3") {
                return (
                  <h3
                    key={index}
                    className="pt-2 text-xl font-bold text-brand-navy"
                  >
                    {block.text}
                  </h3>
                );
              }
              return renderBodyParagraph(block.text, index);
            })}
          </div>

          <div className="mt-12 border-t border-border-subtle pt-6">
            <Link
              href="/blogs/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-brand-red transition-colors hover:text-brand-navy"
            >
              <span>Back to Blogs</span>
            </Link>
          </div>
        </div>
      </article>

      {relatedPosts.length > 0 && (
        <section
          aria-labelledby="related-articles-heading"
          className="bg-brand-blush py-16 lg:py-20"
        >
          <div className="site-container">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="inline-block rounded-full bg-brand-red px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-brand-white">
                  Recent Posts
                </p>
                <h2
                  id="related-articles-heading"
                  className="mt-4 text-2xl font-bold text-brand-navy sm:text-3xl"
                >
                  Related Articles
                </h2>
              </div>
              <Link
                href="/blogs/"
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-red transition-colors hover:text-brand-navy"
              >
                <span>View All Blogs</span>
                <ArrowUpRightIcon className="h-3.5 w-3.5 shrink-0" />
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-3">
              {relatedPosts.map((related) => (
                <article
                  key={related.id}
                  data-testid={`related-article-${related.slug}`}
                  className="group relative flex h-full flex-col overflow-hidden rounded-[6px] bg-brand-white shadow-[0_6px_22px_rgba(33,30,59,0.06)] transition-shadow hover:shadow-[0_12px_30px_rgba(33,30,59,0.10)] focus-within:ring-2 focus-within:ring-brand-navy focus-within:ring-offset-2 focus-within:ring-offset-brand-blush"
                >
                  {related.cover && (
                    <div className="aspect-[1024/481] w-full overflow-hidden bg-brand-navy/5">
                      <Image
                        src={related.cover.src}
                        alt={related.cover.alt}
                        width={related.cover.width}
                        height={related.cover.height}
                        sizes="(min-width: 768px) 360px, 100vw"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
                      />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col p-6">
                    <h3 className="flex-1 text-[18px] font-bold leading-[1.35] text-brand-navy">
                      {related.title}
                    </h3>
                    <Link
                      href={related.legacyPath}
                      aria-label={`Read article: ${related.title}`}
                      className="mt-4 inline-flex w-fit items-center gap-2 rounded-sm text-xs font-semibold uppercase tracking-wider text-brand-red transition-colors hover:text-brand-navy after:absolute after:inset-0 after:content-['']"
                    >
                      <span>READ MORE</span>
                      <ArrowUpRightIcon className="h-3.5 w-3.5 shrink-0" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
