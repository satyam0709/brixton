import Link from "next/link";
import { BenefitsSection } from "@/components/home/BenefitsSection";
import { BlogPreviewSection } from "@/components/home/BlogPreviewSection";
import { CompanyOverviewSection } from "@/components/home/CompanyOverviewSection";
import { FeaturedCategoriesSection } from "@/components/home/FeaturedCategoriesSection";
import { HeroCarousel } from "@/components/home/HeroCarousel";
import { IndustriesStrip } from "@/components/home/IndustriesStrip";
import { getPage, getPosts } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata() {
  let seo = null;
  try {
    const homeRes = await getPage("home");
    seo = homeRes?.data?.seo || null;
  } catch {
    seo = null;
  }
  return buildPageMetadata({
    title: "Brixton Power Pvt Ltd | Brass & Metal Manufacturing",
    description:
      "Precision-engineered brass and metal components from Brixton Power Pvt Ltd. Explore our manufacturing catalogue and B2B export solutions.",
    pathname: "/",
    seo,
  });
}

export default async function HomePage() {
  const [homeRes, postsRes] = await Promise.all([
    getPage("home"),
    getPosts({ limit: 10 }),
  ]);
  const homePage = homeRes?.data;

  if (!homePage) {
    return (
      <section
        data-testid="page-empty-state"
        className="bg-brand-white py-20 text-center lg:py-28"
      >
        <div className="site-container max-w-xl">
          <h1 className="text-3xl font-bold tracking-tight text-brand-navy">
            Content is being prepared
          </h1>
          <p className="mt-3 text-sm leading-6 text-brand-gray sm:text-base">
            Published homepage content is not available yet. You can still browse
            our products or contact our team directly.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/products/"
              className="inline-flex items-center rounded-[4px] bg-brand-red px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:bg-brand-red-hover"
            >
              View Products
            </Link>
            <Link
              href="/contactus/"
              className="inline-flex items-center rounded-[4px] border border-brand-navy/25 bg-brand-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-brand-navy transition-colors hover:border-brand-red hover:text-brand-red"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const allPosts = postsRes?.data || [];
  const postsBySlug = new Map(allPosts.map((post) => [post.slug, post]));
  const homePosts = (homePage.blogPreview?.postSlugs || [])
    .map((slug) => postsBySlug.get(slug))
    .filter(Boolean);

  return (
    <>
      <HeroCarousel slides={homePage.heroSlides || []} />
      <FeaturedCategoriesSection featuredCategories={homePage.featuredCategories} />
      <CompanyOverviewSection companyOverview={homePage.companyOverview} />
      <BenefitsSection benefits={homePage.benefits} />
      <IndustriesStrip industries={homePage.industries} />
      <BlogPreviewSection blogPreview={homePage.blogPreview} posts={homePosts} />
    </>
  );
}
