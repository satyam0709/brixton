import Image from "@/components/ui/CmsImage";
import Link from "next/link";
import { ArrowUpRightIcon } from "@/components/layout/Icons";

export function BlogPreviewSection({ blogPreview, posts = [] }) {
  if (!blogPreview || posts.length === 0) {
    return null;
  }

  return (
    <section
      id="home-blogs"
      aria-labelledby="home-blogs-heading"
      className="bg-brand-blush py-16 lg:py-24"
    >
      <div className="site-container">
        <div data-animate="fade-up" className="text-center">
          <p className="inline-block rounded-full bg-brand-red px-5 py-2 text-xs font-semibold uppercase tracking-wider text-brand-white">
            {blogPreview.eyebrow}
          </p>
          <h2
            id="home-blogs-heading"
            className="mx-auto mt-5 max-w-[680px] text-3xl font-bold leading-[1.2] tracking-tight text-brand-navy sm:text-4xl lg:text-[42px]"
          >
            {blogPreview.heading}
          </h2>
        </div>

        <div
          data-animate-group="stagger"
          className="mt-12 grid grid-cols-1 gap-7 md:grid-cols-3 lg:mt-14"
        >
          {posts.map((post) => (
            <article
              key={post.id}
              data-animate="stagger-item"
              data-testid={`home-blog-card-${post.slug}`}
              className="group relative flex h-full flex-col overflow-hidden rounded-[6px] bg-brand-white shadow-[0_6px_22px_rgba(33,30,59,0.06)] transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-2 hover:shadow-[0_14px_32px_rgba(33,30,59,0.12)] focus-within:ring-2 focus-within:ring-brand-navy focus-within:ring-offset-2 focus-within:ring-offset-brand-blush motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              {post.cover && (
                <div className="aspect-[16/10] w-full overflow-hidden bg-brand-navy/5">
                  <Image
                    src={post.cover.src}
                    alt={post.cover.alt}
                    width={post.cover.width}
                    height={post.cover.height}
                    sizes="(min-width: 768px) 360px, 100vw"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none"
                  />
                </div>
              )}

              <div className="flex flex-1 flex-col p-6 pb-7">
                {post.publishedAt && (
                  <p className="mb-3 text-xs font-medium text-brand-red">
                    {post.publishedAt}
                  </p>
                )}

                <h3 className="flex-1 text-[20px] font-bold leading-[1.35] text-brand-navy">
                  {post.title}
                </h3>

                <Link
                  href={post.legacyPath}
                  aria-label={`Read more: ${post.title}`}
                  className="mt-5 inline-flex w-fit items-center gap-2 rounded-sm text-xs font-semibold uppercase tracking-wider text-brand-red transition-colors hover:text-brand-navy after:absolute after:inset-0 after:content-['']"
                >
                  <span>READ MORE</span>
                  <ArrowUpRightIcon className="h-3.5 w-3.5 shrink-0 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
