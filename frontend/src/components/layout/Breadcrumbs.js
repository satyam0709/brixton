import Link from "next/link";
import { ChevronRightIcon } from "./Icons";

export function Breadcrumbs({ items = [] }) {
  if (!Array.isArray(items) || items.length === 0) {
    return null;
  }

  return (
    <nav aria-label="Breadcrumb" className="mt-4">
      <ol className="flex flex-wrap items-center gap-2 text-sm font-medium text-brand-white/90 sm:text-base">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="inline-flex items-center gap-2">
              {index > 0 && (
                <ChevronRightIcon className="h-4 w-4 shrink-0 text-brand-white/65" />
              )}
              {isLast || !item.href ? (
                <span aria-current={isLast ? "page" : undefined} className="text-brand-white">
                  {item.label}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className="text-brand-white/85 transition-colors hover:text-brand-white focus-on-dark"
                >
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
