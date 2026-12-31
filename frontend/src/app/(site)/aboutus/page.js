import Image from "@/components/ui/CmsImage";
import Link from "next/link";
import { InnerBanner } from "@/components/layout/InnerBanner";
import { ArrowUpRightIcon } from "@/components/layout/Icons";
import { AboutVideoImage } from "@/components/about/AboutVideoImage";
import { getPage } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo/metadata";

const DEFAULT_ROADMAP_IMAGES = [
  {
    src: "/media/about/Mission-e1759211475978-1024x925.webp",
    alt: "Vision target illustration",
    width: 1024,
    height: 925,
  },
  {
    src: "/media/about/Untitled-design-6-1024x925.webp",
    alt: "Mission strategy compass illustration",
    width: 1024,
    height: 925,
  },
];

const DEFAULT_TEAM = {
  eyebrow: "Meet Our Expert Team",
  heading: "Decades of Expertise, Global Excellence",
  members: [
    {
      id: "darshan-gosrani",
      name: "Darshan Gosrani",
      role: "Global Sales Director",
      image: {
        src: "/media/about/Darshan-Gosrani.webp",
        alt: "Darshan Gosrani — Global Sales Director",
        width: 416,
        height: 416,
      },
    },
    {
      id: "atul-gosrani",
      name: "Atul Gosrani",
      role: "Director",
      image: {
        src: "/media/about/Atul-Gosrani.webp",
        alt: "Atul Gosrani — Director",
        width: 416,
        height: 416,
      },
    },
    {
      id: "hemlata-gosrani",
      name: "Hemlata Gosrani",
      role: "Director",
      image: {
        src: "/media/about/Hemlata-Gosrani.webp",
        alt: "Hemlata Gosrani — Director",
        width: 416,
        height: 416,
      },
    },
  ],
};

function RoadmapIcon({ type }) {
  if (type === "mission") {
    return (
      <svg
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-12 w-12 text-brand-white"
        aria-hidden="true"
      >
        <circle cx="22" cy="26" r="15" />
        <circle cx="22" cy="26" r="9.5" />
        <circle cx="22" cy="26" r="4" />
        <path d="M22 26 37 11" />
        <path d="M31 11h6v6" />
        <path d="M34 8l6 6" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-12 w-12 text-brand-white"
      aria-hidden="true"
    >
      <path d="M16 32c0-4.2-4-6.4-4-12a12 12 0 1 1 24 0c0 5.6-4 7.8-4 12" />
      <path d="M18 36h12" />
      <path d="M20 40h8" />
      <path d="M16.5 20.5c2-3 4.8-4.5 7.5-4.5s5.5 1.5 7.5 4.5c-2 3-4.8 4.5-7.5 4.5s-5.5-1.5-7.5-4.5Z" />
      <circle cx="24" cy="20.5" r="2.2" />
    </svg>
  );
}

function CoreValueIcon({ index }) {
  switch (index % 4) {
    case 0:
      return (
        <svg
          viewBox="0 0 56 56"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-13 w-13 text-brand-red"
          aria-hidden="true"
        >
          <path d="M21 26c0-2.6-2.5-4.2-2.5-8a9.5 9.5 0 1 1 19 0c0 3.8-2.5 5.4-2.5 8" />
          <path d="M23 30h10" />
          <path d="M25 34h6" />
          <path d="M28 15v5" />
          <path d="M25.5 18.5 28 21l2.5-2.5" />
          <path d="M12 31c0 6 3 11 8 14h4v-7l-4-3" />
          <path d="M44 31c0 6-3 11-8 14h-4v-7l4-3" />
          <path d="M12 31c0-2.2 1.6-3.5 3.5-3.5S19 29 19 31.5V36" />
          <path d="M44 31c0-2.2-1.6-3.5-3.5-3.5S37 29 37 31.5V36" />
        </svg>
      );
    case 1:
      return (
        <svg
          viewBox="0 0 56 56"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-13 w-13 text-brand-red"
          aria-hidden="true"
        >
          <circle cx="25" cy="24" r="13" />
          <path d="m34.5 33.5 9.5 9.5" strokeWidth="3.5" />
          <path d="M25 16.5 31 19v4.5c0 4-2.6 6.8-6 8-3.4-1.2-6-4-6-8V19l6-2.5Z" />
          <path d="m22.2 24.2 2 2 4-4.2" />
        </svg>
      );
    case 2:
      return (
        <svg
          viewBox="0 0 56 56"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-13 w-13 text-brand-red"
          aria-hidden="true"
        >
          <path d="M28 10 31.5 13 36 12.5 37.8 16.8 42 18.8 41.2 23.3 44 27 41.2 30.7 42 35.2 37.8 37.2 36 41.5 31.5 41 28 44 24.5 41 20 41.5 18.2 37.2 14 35.2 14.8 30.7 12 27 14.8 23.3 14 18.8 18.2 16.8 20 12.5 24.5 13Z" />
          <circle cx="28" cy="27" r="7.5" />
          <path d="m24.8 27 2.2 2.2 4.4-4.5" />
          <path d="M21 40.5 18 49l6-2.5 3 2.5" />
          <path d="M35 40.5 38 49l-6-2.5-3 2.5" />
        </svg>
      );
    default:
      return (
        <svg
          viewBox="0 0 56 56"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-13 w-13 text-brand-red"
          aria-hidden="true"
        >
          <circle cx="28" cy="21" r="9.5" />
          <path d="M28 15.5V21l3.5 2" />
          <path d="M12 31h7l4.5 4.5a3 3 0 0 0 4.2 0L32 31h12" />
          <path d="m14 31-2 7 7 3.5" />
          <path d="m42 31 2 7-7 3.5" />
          <path d="M19 41.5 25 46a3 3 0 0 0 4 0l8-5.5" />
        </svg>
      );
  }
}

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
      "Company overview, vision, mission, core values, Startup India recognition, legacy, leadership team, and advantages of Brixton Power Pvt Ltd.",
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
  const roadmapCards = [
    roadmap?.vision ? { ...roadmap.vision, kind: "vision", fallbackImage: DEFAULT_ROADMAP_IMAGES[0] } : null,
    roadmap?.mission ? { ...roadmap.mission, kind: "mission", fallbackImage: DEFAULT_ROADMAP_IMAGES[1] } : null,
  ].filter((card) => card && (card.title || card.description));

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

  const teamData =
    page.team && Array.isArray(page.team.members) && page.team.members.length > 0
      ? page.team
      : DEFAULT_TEAM;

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
        <div className="site-container grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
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
              <AboutVideoImage
                image={intro.image}
                alt={intro.image.alt || intro?.heading || page.title}
              />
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

            <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2">
              {roadmapCards.map((card, index) => {
                const bgImage = card.image?.src ? card.image : card.fallbackImage;
                return (
                  <article
                    key={card.title || index}
                    data-testid={`roadmap-card-${card.kind}`}
                    className="group relative flex min-h-[420px] flex-col justify-end overflow-hidden rounded-[10px] border border-border-subtle bg-brand-navy shadow-[0_14px_34px_rgba(33,30,59,0.12)] sm:min-h-[460px]"
                  >
                    {bgImage?.src && (
                      <Image
                        src={bgImage.src}
                        alt={bgImage.alt || card.title}
                        width={bgImage.width || 1024}
                        height={bgImage.height || 925}
                        sizes="(min-width: 768px) 580px, 100vw"
                        className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                      />
                    )}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-brand-navy via-brand-navy/85 via-45% to-brand-navy/10"
                    />
                    <div className="relative z-10 flex flex-col items-center px-7 pb-9 pt-24 text-center sm:px-10">
                      <RoadmapIcon type={card.kind} />
                      <h3 className="mt-4 text-2xl font-bold tracking-tight text-brand-white sm:text-[28px]">
                        {card.title}
                      </h3>
                      <p className="mt-3 max-w-md text-[15px] leading-[1.75] text-brand-white/90">
                        {card.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {showCoreValues && (
        <section
          aria-labelledby="about-values-heading"
          className="bg-brand-white py-16 lg:py-24"
        >
          <div className="site-container grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-7">
              {(coreValues.items || []).map((item, index) => (
                <article
                  key={item.id || index}
                  data-testid={`core-value-${item.id || index}`}
                  className="flex flex-col items-center justify-center rounded-[10px] bg-brand-blush px-6 py-10 text-center transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(33,30,59,0.08)]"
                >
                  <CoreValueIcon index={index} />
                  <h3 className="mt-5 max-w-[200px] text-[18px] font-bold leading-[1.35] text-brand-navy">
                    {item.title}
                  </h3>
                </article>
              ))}
            </div>

            <div className="lg:col-span-5">
              {coreValues.eyebrow && (
                <p className="inline-block rounded-full bg-brand-red px-5 py-2 text-xs font-semibold uppercase tracking-wider text-brand-white">
                  {coreValues.eyebrow}
                </p>
              )}
              <h2
                id="about-values-heading"
                className="mt-5 text-3xl font-bold leading-[1.18] tracking-tight text-brand-navy sm:text-4xl lg:text-[44px]"
              >
                {coreValues.heading}
              </h2>
              {coreValues.description && (
                <p className="mt-5 text-[15px] leading-[1.85] text-brand-gray">
                  {coreValues.description}
                </p>
              )}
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

      <section
        aria-labelledby="about-team-heading"
        data-testid="about-team-section"
        className="bg-brand-white py-16 lg:py-24"
      >
        <div className="site-container">
          <div className="text-center">
            {teamData.eyebrow && (
              <p className="inline-block rounded-full bg-brand-red px-5 py-2 text-xs font-semibold uppercase tracking-wider text-brand-white">
                {teamData.eyebrow}
              </p>
            )}
            <h2
              id="about-team-heading"
              className="mx-auto mt-5 max-w-[700px] text-3xl font-bold leading-[1.2] tracking-tight text-brand-navy sm:text-4xl lg:text-[42px]"
            >
              {teamData.heading}
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {teamData.members.map((member, index) => (
              <article
                key={member.id || index}
                data-testid={`team-member-${member.id || index}`}
                className="group overflow-hidden rounded-[6px] bg-brand-white shadow-[0_10px_28px_rgba(33,30,59,0.08)] transition-transform duration-300 hover:-translate-y-1.5"
              >
                <div className="relative aspect-square w-full overflow-hidden bg-brand-blush">
                  {member.image?.src && (
                    <Image
                      src={member.image.src}
                      alt={member.image.alt || `${member.name} — ${member.role}`}
                      width={member.image.width || 416}
                      height={member.image.height || 416}
                      sizes="(min-width: 1024px) 360px, (min-width: 640px) 46vw, 94vw"
                      className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                    />
                  )}
                </div>
                <div className="bg-brand-red px-5 py-5 text-center text-brand-white">
                  <h3 className="text-lg font-bold tracking-tight">
                    {member.name}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-brand-white/90">
                    {member.role}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
