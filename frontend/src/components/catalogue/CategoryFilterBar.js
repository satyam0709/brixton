import Link from "next/link";

export function CategoryFilterBar({
  categories = [],
  activeSlug = "",
  mode = "query",
}) {
  const isAllActive = !activeSlug;
  const allHref = "/products/";

  return (
    <nav
      aria-label="Filter products by category"
      className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-3"
    >
      <Link
        href={allHref}
        aria-current={isAllActive ? "page" : undefined}
        className={`whitespace-nowrap pb-1 text-[15px] font-semibold transition-colors ${
          isAllActive
            ? "border-b-2 border-brand-red text-brand-red"
            : "border-b-2 border-transparent text-brand-gray hover:text-brand-navy"
        }`}
      >
        All
      </Link>
      {categories.map((category) => {
        const isActive = activeSlug === category.slug;
        const href =
          mode === "archive"
            ? category.legacyPath
            : `/products/?category=${encodeURIComponent(category.slug)}`;

        return (
          <Link
            key={category.slug}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={`whitespace-nowrap pb-1 text-[15px] font-semibold transition-colors ${
              isActive
                ? "border-b-2 border-brand-red text-brand-red"
                : "border-b-2 border-transparent text-brand-gray hover:text-brand-navy"
            }`}
          >
            {category.name}
          </Link>
        );
      })}
    </nav>
  );
}
