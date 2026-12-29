import Image from "@/components/ui/CmsImage";
import Link from "next/link";
import { InnerBanner } from "@/components/layout/InnerBanner";
import { ArrowUpRightIcon } from "@/components/layout/Icons";
import { getPage } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata() {
  let seo = null;
  try {
    const pageRes = await getPage("aboutus");
    seo = pageRes?.data?.seo || null;
  } catch {
    seo = null;
  }
  return buildPageMetadata({
    title: "About Us | Brixton Power Pvt Ltd",
    description:
      "Company overview, vision, mission, core values, Startup India recognition, legacy, and advantages of Brixton Power Pvt Ltd.",
    pathname: "/aboutus/",
    seo,
  });
}

export default async function AboutUsPage() {
  const pageRes = await getPage("aboutus");
  const page = pageRes?.data;

  if (!page) {
    return (
      <>
        <InnerBanner
          title="About Us"
          breadcrumbs={[{ label: "Home", href: "/" }, { label: "About Us" }]}
        />
        <section
          data-testid="page-empty-state"
          className="bg-brand-white py-20 text-center"
        >
          <div className="site-container max-w-xl">
            <h2 className="text-2xl font-bold text-brand-navy">
              About page content unavailable
            </h2>
            <p className="mt-3 text-sm leading-6 text-brand-gray">
              Published company profile details are not available yet. Please
              check back later or contact our team.
            </p>
            <Link
              href="/contactus/"
              className="mt-6 inline-flex items-center rounded-[4px] bg-brand-red px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:bg-brand-red-hover"
            >
              Contact Us
            </Link>
          </div>
        </section>
      </>
    );
  }

  const { intro, roadmap, coreValues, recognition, legacy, benefits } = page;
  const hasIntroImage = Boolean(intro?.image?.src);
  const roadmapCards = [roadmap?.vision, roadmap?.mission].filter(
    (card) => card && (card.title || card.description)
  );
  const showRoadmap = Boolean(
    roadmap && (roadmap.heading || roadmap.vision?.description || roadmap.mission?.description)
  );
  const showCoreValues = Boolean(
    coreValues && (coreValues.heading || (coreValues.items || []).length > 0)
  );
  const verifiedDetails = recognition?.verifiedDetails || {};
  const showRecognition = Boolean(
    recognition &&
      (recognition.heading ||
        verifiedDetails.certificateNumber ||
        recognition.certificateImage?.src)
  );
  const showLegacy = Boolean(
    legacy && (legacy.heading || (legacy.companies || []).length > 0)
  );
  const showBenefits = Boolean(
    benefits && (benefits.heading || (benefits.items || []).length > 0)
  );

  return (
    <>
      <InnerBanner
        title={page.title}
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "About Us" }]}
      />

      <section
        aria-labelledby="about-intro-heading"
        className="bg-brand-white py-16 lg:py-24"
      >
        <div className="site-container grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <div className={hasIntroImage ? "lg:col-span-6" : "lg:col-span-12"}>
            {intro?.eyebrow && (
              <p className="inline-block rounded-full bg-brand-red px-5 py-2 text-xs font-semibold uppercase tracking-wider text-brand-white">
                {intro.eyebrow}
              </p>
            )}
            <h2
              id="about-intro-heading"
              className="mt-5 text-3xl font-bold leading-[1.2] tracking-tight text-brand-navy sm:text-4xl lg:text-[42px]"
            >
              {intro?.heading || page.title}
            </h2>
            <div className="mt-6 space-y-4 text-[15px] leading-[1.85] text-brand-gray">
              {(intro?.paragraphs || []).map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
            <div className="mt-8">
              <Link
                href="/products/"
                className="inline-flex items-center gap-2 rounded-[4px] bg-brand-red px-7 py-3.5 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:bg-brand-red-hover focus-on-dark"
              >
                <span>Explore Products</span>
                <ArrowUpRightIcon className="h-4 w-4 shrink-0" />
              </Link>
            </div>
          </div>

          {hasIntroImage && (
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-[8px] border border-border-subtle bg-brand-blush shadow-[0_10px_30px_rgba(33,30,59,0.08)]">
                <Image
                  src={intro.image.src}
                  alt={intro.image.alt || intro?.heading || page.title}
                  width={intro.image.width}
                  height={intro.image.height}
                  priority
                  sizes="(min-width: 1024px) 580px, 100vw"
                  className="h-auto w-full object-cover"
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {showRoadmap && (
        <section
          aria-labelledby="about-roadmap-heading"
          className="bg-brand-blush py-16 lg:py-24"
        >
          <div className="site-container">
            <div className="text-center">
              {roadmap.eyebrow && (
                <p className="inline-block rounded-full bg-brand-red px-5 py-2 text-xs font-semibold uppercase tracking-wider text-brand-white">
                  {roadmap.eyebrow}
                </p>
              )}
              <h2
                id="about-roadmap-heading"
                className="mx-auto mt-5 max-w-[680px] text-3xl font-bold leading-[1.2] tracking-tight text-brand-navy sm:text-4xl lg:text-[42px]"
              >
                {roadmap.heading}
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-7 md:grid-cols-2">
              {roadmapCards.map((card, index) => (
                <article
                  key={card.title || index}
                  className="rounded-[8px] border border-border-subtle bg-brand-white p-8 shadow-[0_6px_22px_rgba(33,30,59,0.06)]"
                >
                  <div className="h-1 w-12 rounded-full bg-brand-red" />
                  <h3 className="mt-5 text-2xl font-bold text-brand-navy">
                    {card.title}
                  </h3>
                  <p className="mt-3 text-[15px] leading-[1.8] text-brand-gray">
                    {card.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {showCoreValues && (
        <section
          aria-labelledby="about-values-heading"
          className="bg-brand-white py-16 lg:py-24"
        >
          <div className="site-container">
            <div className="mx-auto max-w-3xl text-center">
              {coreValues.eyebrow && (
                <p className="inline-block rounded-full bg-brand-red px-5 py-2 text-xs font-semibold uppercase tracking-wider text-brand-white">
                  {coreValues.eyebrow}
                </p>
              )}
              <h2
                id="about-values-heading"
                className="mt-5 text-3xl font-bold leading-[1.2] tracking-tight text-brand-navy sm:text-4xl lg:text-[42px]"
              >
                {coreValues.heading}
              </h2>
              {coreValues.description && (
                <p className="mt-4 text-[15px] leading-[1.8] text-brand-gray">
                  {coreValues.description}
                </p>
              )}
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {(coreValues.items || []).map((item, index) => (
                <article
                  key={item.id || index}
                  className="rounded-[8px] border border-border-subtle bg-brand-blush p-6 text-center transition-colors hover:border-brand-red/40"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand-red text-sm font-bold text-brand-white">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-4 text-[18px] font-bold leading-[1.35] text-brand-navy">
                    {item.title}
                  </h3>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {showRecognition && (
        <section
          aria-labelledby="about-recognition-heading"
          className="bg-brand-blush py-16 lg:py-24"
        >
          <div className="site-container grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <div className={recognition.certificateImage?.src ? "lg:col-span-5" : "lg:col-span-12"}>
              {recognition.eyebrow && (
                <p className="inline-block rounded-full bg-brand-red px-5 py-2 text-xs font-semibold uppercase tracking-wider text-brand-white">
                  {recognition.eyebrow}
                </p>
              )}
              <h2
                id="about-recognition-heading"
                className="mt-5 text-2xl font-bold leading-[1.25] tracking-tight text-brand-navy sm:text-3xl lg:text-[34px]"
              >
                {recognition.heading}
              </h2>
              {recognition.description && (
                <p className="mt-4 text-[15px] leading-[1.8] text-brand-gray">
                  {recognition.description}
                </p>
              )}

              <dl className="mt-6 space-y-3 rounded-[8px] border border-border-subtle bg-brand-white p-5 text-sm">
                <div className="flex flex-wrap justify-between gap-2 border-b border-border-subtle pb-2.5">
                  <dt className="font-semibold text-brand-navy">
                    Certificate No.
                  </dt>
                  <dd className="font-medium text-brand-red">
                    {verifiedDetails.certificateNumber}
                  </dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2 border-b border-border-subtle pb-2.5">
                  <dt className="font-semibold text-brand-navy">Incorporated</dt>
                  <dd className="text-brand-gray">
                    {verifiedDetails.incorporatedOn}
                  </dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2 border-b border-border-subtle pb-2.5">
                  <dt className="font-semibold text-brand-navy">Issued On</dt>
                  <dd className="text-brand-gray">
                    {verifiedDetails.issuedOn}
                  </dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2 border-b border-border-subtle pb-2.5">
                  <dt className="font-semibold text-brand-navy">Valid Until</dt>
                  <dd className="text-brand-gray">
                    {verifiedDetails.validUntil}
                  </dd>
                </div>
                <div className="pt-0.5">
                  <dt className="font-semibold text-brand-navy">Issued By</dt>
                  <dd className="mt-1 text-brand-gray">
                    {verifiedDetails.issuer}
                  </dd>
                </div>
              </dl>
            </div>

            {recognition.certificateImage?.src && (
              <div className="lg:col-span-7">
                <figure className="overflow-hidden rounded-[8px] border border-border-subtle bg-brand-white p-3 shadow-[0_10px_30px_rgba(33,30,59,0.08)] sm:p-5">
                  <Image
                    src={recognition.certificateImage.src}
                    alt={recognition.certificateImage.alt || recognition.heading || "Recognition certificate"}
                    width={recognition.certificateImage.width}
                    height={recognition.certificateImage.height}
                    loading="eager"
                    sizes="(min-width: 1024px) 680px, 100vw"
                    className="h-auto w-full object-contain"
                  />
                  <figcaption className="mt-3 text-center text-xs font-medium text-brand-gray">
                    Verified DPIIT Startup India Certificate of Recognition —{" "}
                    {verifiedDetails.certificateNumber}
                  </figcaption>
                </figure>
              </div>
            )}
          </div>
        </section>
      )}

      {showLegacy && (
        <section
          aria-labelledby="about-legacy-heading"
          className="bg-brand-white py-16 lg:py-24"
        >
          <div className="site-container">
            <div className="mx-auto max-w-3xl text-center">
              {legacy.eyebrow && (
                <p className="inline-block rounded-full bg-brand-red px-5 py-2 text-xs font-semibold uppercase tracking-wider text-brand-white">
                  {legacy.eyebrow}
                </p>
              )}
              <h2
                id="about-legacy-heading"
                className="mt-5 text-3xl font-bold leading-[1.2] tracking-tight text-brand-navy sm:text-4xl lg:text-[42px]"
              >
                {legacy.heading}
              </h2>
              {legacy.intro && (
                <p className="mt-5 text-[15px] leading-[1.85] text-brand-gray">
                  {legacy.intro}
                </p>
              )}
              {legacy.subheading && (
                <p className="mt-4 text-sm font-semibold text-brand-navy">
                  {legacy.subheading}
                </p>
              )}
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {(legacy.companies || []).map((company, index) => (
                <article
                  key={company.id || index}
                  data-testid={`legacy-company-${company.id || index}`}
                  className="flex flex-col rounded-[8px] border border-border-subtle bg-brand-blush p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-[19px] font-bold text-brand-navy">
                      {company.name}
                    </h3>
                    {company.since && (
                      <span className="rounded-full bg-brand-white px-3 py-1 text-xs font-semibold text-brand-red">
                        {company.since}
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-[15px] leading-[1.7] text-brand-gray">
                    {company.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {showBenefits && (
        <section
          aria-labelledby="about-benefits-heading"
          className="bg-brand-blush py-16 lg:py-24"
        >
          <div className="site-container">
            <div className="text-center">
              {benefits.eyebrow && (
                <p className="inline-block rounded-full bg-brand-red px-5 py-2 text-xs font-semibold uppercase tracking-wider text-brand-white">
                  {benefits.eyebrow}
                </p>
              )}
              <h2
                id="about-benefits-heading"
                className="mx-auto mt-5 max-w-[680px] text-3xl font-bold leading-[1.2] tracking-tight text-brand-navy sm:text-4xl lg:text-[42px]"
              >
                {benefits.heading}
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {(benefits.items || []).map((item, index) => (
                <article
                  key={item.id || index}
                  data-testid={`about-benefit-${item.id || index}`}
                  className="rounded-[8px] border border-border-subtle bg-brand-white p-7 shadow-[0_6px_22px_rgba(33,30,59,0.06)]"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-brand-red">
                    {String(index + 1).padStart(2, "0")}
                  </p>
                  <h3 className="mt-2 text-[20px] font-bold text-brand-navy">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-[15px] leading-[1.75] text-brand-gray">
                    {item.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
