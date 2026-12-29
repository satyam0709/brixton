import Image from "@/components/ui/CmsImage";
import Link from "next/link";
import { DoubleChevronIcon, MailIcon, MapPinIcon, PhoneIcon } from "./Icons";
import { SocialLinks } from "./SocialLinks";

export function Footer({ settings, categories = [] }) {
  const categoryBySlug = new Map(categories.map((category) => [category.slug, category]));
  const orderedCategories = (settings.footer.categoryOrder || [])
    .map((slug) => categoryBySlug.get(slug))
    .filter(Boolean);
  const footerCategories =
    orderedCategories.length > 0 ? orderedCategories : categories;

  return (
    <footer className="bg-brand-red text-brand-white">
      <div className="site-container pb-24 pt-14 sm:pb-12 lg:pb-10 lg:pt-20">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          <div>
            <Link
              href="/"
              aria-label={settings.brandName}
              className="inline-flex items-center focus-on-dark"
            >
              <Image
                src={settings.logos.dark.src}
                alt={settings.logos.dark.alt}
                width={156}
                height={47}
                className="h-10 w-auto"
              />
            </Link>
            <p className="mt-6 text-[15px] leading-7 text-brand-white/95">
              {settings.footer.aboutText}
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold tracking-tight text-brand-white">
              Quick Links
            </h2>
            <ul className="mt-6 space-y-3 text-[15px]">
              {settings.footer.quickLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex items-center gap-2.5 text-brand-white/95 transition-opacity hover:opacity-80 focus-on-dark"
                  >
                    <DoubleChevronIcon className="h-3.5 w-3.5 shrink-0" />
                    <span>{link.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-lg font-bold tracking-tight text-brand-white">
              Products Category
            </h2>
            <ul className="mt-6 space-y-3 text-[15px]">
              {footerCategories.map((category) => (
                <li key={category.slug}>
                  <Link
                    href={category.legacyPath}
                    className="inline-flex items-center gap-2.5 text-brand-white/95 transition-opacity hover:opacity-80 focus-on-dark"
                  >
                    <DoubleChevronIcon className="h-3.5 w-3.5 shrink-0" />
                    <span>{category.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-lg font-bold tracking-tight text-brand-white">
              Connect with Brixtonpower
            </h2>
            <ul className="mt-6 space-y-4 text-[15px]">
              <li className="flex items-start gap-3">
                <MapPinIcon className="mt-1 h-5 w-5 shrink-0" />
                <span className="leading-6 text-brand-white/95">
                  {settings.contact.address}
                </span>
              </li>
              <li>
                <a
                  href={settings.contact.phoneHref}
                  className="inline-flex items-center gap-3 text-brand-white/95 transition-opacity hover:opacity-80 focus-on-dark"
                >
                  <PhoneIcon className="h-4 w-4 shrink-0" />
                  <span>{settings.contact.phone}</span>
                </a>
              </li>
              <li>
                <a
                  href={settings.contact.emailHref}
                  className="inline-flex items-center gap-3 break-all text-brand-white/95 transition-opacity hover:opacity-80 focus-on-dark"
                >
                  <MailIcon className="h-4 w-4 shrink-0" />
                  <span>{settings.contact.email}</span>
                </a>
              </li>
            </ul>
            <div className="mt-6">
              <SocialLinks socials={settings.socials} variant="footer" />
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-brand-white/30 pt-6">
          <div className="flex flex-col items-start justify-between gap-2 pr-14 text-sm text-brand-white/95 sm:flex-row sm:items-center sm:pr-16">
            <p>{settings.footer.copyright}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
