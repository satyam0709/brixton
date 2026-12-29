import { InstagramIcon, LinkedInIcon, YouTubeIcon } from "./Icons";

const ICON_MAP = {
  instagram: InstagramIcon,
  linkedin: LinkedInIcon,
  youtube: YouTubeIcon,
};

export function SocialLinks({ socials = [], variant = "topbar" }) {
  if (!Array.isArray(socials) || socials.length === 0) {
    return null;
  }

  const isFooter = variant === "footer";
  const containerClass = isFooter
    ? "flex items-center gap-3"
    : "flex items-center gap-4";
  const itemClass = isFooter
    ? "flex h-9 w-9 items-center justify-center rounded-full bg-brand-white text-brand-red transition-opacity hover:opacity-85 focus-on-dark"
    : "flex h-7 w-7 items-center justify-center rounded-full text-brand-red transition-opacity hover:opacity-75";

  return (
    <div className={containerClass}>
      {socials.map((social) => {
        const Icon = ICON_MAP[social.id];
        if (!Icon) {
          return null;
        }
        const iconSize = isFooter ? "h-4 w-4" : "h-3.5 w-3.5";

        if (social.href) {
          return (
            <a
              key={social.id}
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={social.label}
              className={itemClass}
            >
              <Icon className={iconSize} />
            </a>
          );
        }

        return (
          <span
            key={social.id}
            role="img"
            aria-label={`${social.label} (link pending confirmation)`}
            title={`${social.label} — link pending confirmation`}
            className={`${itemClass} cursor-default opacity-90`}
          >
            <Icon className={iconSize} />
          </span>
        );
      })}
    </div>
  );
}
