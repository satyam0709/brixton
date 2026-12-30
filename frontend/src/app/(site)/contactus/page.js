import { InnerBanner } from "@/components/layout/InnerBanner";
import {
  MailIcon,
  MapPinIcon,
  PhoneIcon,
} from "@/components/layout/Icons";
import { ContactEnquiryForm } from "@/components/forms/ContactEnquiryForm";
import { getPage, getSettings } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo/metadata";

const DEFAULT_MAP_QUERY = "48, Digvijay Plot, Jamnagar, Gujarat 361005, India";

export async function generateMetadata() {
  let seo = null;
  try {
    const pageRes = await getPage("contactus");
    seo = pageRes?.data?.seo || null;
  } catch {
    seo = null;
  }
  return buildPageMetadata({
    title: "Contact Us | Brixton Power Pvt Ltd",
    description:
      "Contact Brixton Power Pvt Ltd in Jamnagar, Gujarat for precision brass and metal component enquiries.",
    pathname: "/contactus/",
    seo,
  });
}

export default async function ContactUsPage() {
  const [settingsRes, pageRes] = await Promise.all([
    getSettings(),
    getPage("contactus"),
  ]);
  const settings = settingsRes?.data || null;
  const page = pageRes?.data || null;
  const contact = settings?.contact || null;
  const mapQuery = encodeURIComponent(DEFAULT_MAP_QUERY);
  const mapEmbedUrl = `https://maps.google.com/maps?q=${mapQuery}&t=m&z=15&ie=UTF8&iwloc=&output=embed`;
  const mapExternalUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;

  return (
    <>
      <InnerBanner
        title={page?.title || "Contact Us"}
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Contact Us" }]}
      />

      {contact && (contact.email || contact.phone || contact.address) && (
        <section
          aria-labelledby="contact-details-heading"
          className="bg-brand-white py-16 lg:py-20"
        >
          <div className="site-container">
            <h2 id="contact-details-heading" className="sr-only">
              Contact Details
            </h2>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {contact.email && (
                <article className="flex flex-col items-start rounded-[8px] border border-border-subtle bg-brand-blush p-7">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand-red text-brand-white">
                    <MailIcon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-5 text-[19px] font-bold text-brand-navy">
                    Email Address
                  </h3>
                  <a
                    href={contact.emailHref}
                    className="mt-2 break-all text-[15px] font-medium text-brand-gray transition-colors hover:text-brand-red"
                  >
                    {contact.email}
                  </a>
                </article>
              )}

              {contact.phone && (
                <article className="flex flex-col items-start rounded-[8px] border border-border-subtle bg-brand-blush p-7">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand-red text-brand-white">
                    <PhoneIcon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-5 text-[19px] font-bold text-brand-navy">
                    Call Us
                  </h3>
                  <a
                    href={contact.phoneHref}
                    className="mt-2 text-[15px] font-medium text-brand-gray transition-colors hover:text-brand-red"
                  >
                    {contact.phone}
                  </a>
                </article>
              )}

              {contact.address && (
                <article className="flex flex-col items-start rounded-[8px] border border-border-subtle bg-brand-blush p-7">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand-red text-brand-white">
                    <MapPinIcon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-5 text-[19px] font-bold text-brand-navy">
                    Office Address
                  </h3>
                  <p className="mt-2 text-[15px] leading-[1.7] text-brand-gray">
                    {contact.address}
                  </p>
                </article>
              )}
            </div>

            <div
              data-animate="fade-up"
              data-testid="contact-location-map"
              className="mt-10 overflow-hidden rounded-[8px] border border-border-subtle bg-brand-blush shadow-[0_6px_24px_rgba(33,30,59,0.06)]"
            >
              <iframe
                title="Brixton Power Pvt Ltd — 48, Digvijay Plot, Jamnagar, Gujarat 361005, India"
                src={mapEmbedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
                className="block h-[340px] w-full border-0 sm:h-[420px] lg:h-[460px]"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-brand-white px-5 py-3 text-xs text-brand-gray">
                <span>{contact.address || DEFAULT_MAP_QUERY}</span>
                <a
                  href={mapExternalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold uppercase tracking-wider text-brand-red transition-colors hover:text-brand-navy"
                >
                  Open in Google Maps ↗
                </a>
              </div>
            </div>
          </div>
        </section>
      )}

      <section
        aria-labelledby="contact-form-heading"
        className="bg-brand-blush py-16 lg:py-24"
      >
        <div className="site-container max-w-4xl">
          <ContactEnquiryForm
            eyebrow={page?.eyebrow || "Send Us a Message"}
            heading={page?.heading || "We’re Here to Assist You Anytime"}
            contact={contact}
          />
        </div>
      </section>
    </>
  );
}
