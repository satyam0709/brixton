import { MailIcon, PhoneIcon } from "./Icons";
import { SocialLinks } from "./SocialLinks";

export function TopBar({ contact, socials }) {
  return (
    <div className="bg-brand-blush text-brand-white">
      <div className="flex flex-col md:min-h-[44px] md:flex-row md:items-stretch">
        <div className="topbar-contact-wedge flex w-full items-center px-4 py-2 sm:px-6 md:w-[58%] lg:w-[44%] lg:pl-[max(2rem,calc((100vw-var(--container-max))/2+2rem))] lg:pr-10">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] font-medium leading-tight">
            <a
              href={contact.emailHref}
              className="inline-flex items-center gap-2 whitespace-nowrap text-brand-white transition-opacity hover:opacity-85 focus-on-dark"
            >
              <MailIcon className="h-3.5 w-3.5 shrink-0" />
              <span>{contact.email}</span>
            </a>
            <span
              className="hidden h-3.5 w-px bg-brand-white/40 sm:inline-block"
              aria-hidden="true"
            />
            <a
              href={contact.phoneHref}
              className="inline-flex items-center gap-2 whitespace-nowrap text-brand-white transition-opacity hover:opacity-85 focus-on-dark"
            >
              <PhoneIcon className="h-3.5 w-3.5 shrink-0" />
              <span>{contact.phone}</span>
            </a>
          </div>
        </div>
        <div className="hidden flex-1 items-center justify-end px-6 md:flex lg:pr-[max(2rem,calc((100vw-var(--container-max))/2+2rem))]">
          <SocialLinks socials={socials} variant="topbar" />
        </div>
      </div>
    </div>
  );
}
