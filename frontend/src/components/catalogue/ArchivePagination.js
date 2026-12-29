import Link from "next/link";

function pageHref(slug, pageNumber) {
  if (pageNumber <= 1) {
    return `/product-category/${slug}/`;
  }
  return `/product-category/${slug}/page/${pageNumber}/`;
}

export function ArchivePagination({ slug, currentPage, totalPages }) {
  if (totalPages <= 1) {
    return null;
  }

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <nav
      aria-label="Category pagination"
      data-testid="archive-pagination"
      className="mt-12 flex flex-wrap items-center justify-center gap-2"
    >
      {currentPage > 1 && (
        <Link
          href={pageHref(slug, currentPage - 1)}
          className="rounded-md border border-border-subtle bg-brand-white px-4 py-2 text-sm font-semibold text-brand-navy transition-colors hover:border-brand-red hover:text-brand-red"
        >
          Previous
        </Link>
      )}

      {pages.map((pageNumber) => {
        const isCurrent = pageNumber === currentPage;
        return (
          <Link
            key={pageNumber}
            href={pageHref(slug, pageNumber)}
            aria-current={isCurrent ? "page" : undefined}
            className={`inline-flex h-10 min-w-10 items-center justify-center rounded-md border px-3 text-sm font-semibold transition-colors ${
              isCurrent
                ? "border-brand-red bg-brand-red text-brand-white"
                : "border-border-subtle bg-brand-white text-brand-navy hover:border-brand-red hover:text-brand-red"
            }`}
          >
            {pageNumber}
          </Link>
        );
      })}

      {currentPage < totalPages && (
        <Link
          href={pageHref(slug, currentPage + 1)}
          className="rounded-md border border-border-subtle bg-brand-white px-4 py-2 text-sm font-semibold text-brand-navy transition-colors hover:border-brand-red hover:text-brand-red"
        >
          Next
        </Link>
      )}
    </nav>
  );
}
