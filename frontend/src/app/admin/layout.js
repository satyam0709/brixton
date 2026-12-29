import Link from "next/link";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Staff Administration | Brixton Power Pvt Ltd",
  description: "Private staff administration portal.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default function AdminLayout({ children }) {
  return (
    <div
      data-testid="admin-shell"
      className="flex min-h-screen flex-col bg-brand-blush text-brand-navy"
    >
      <a href="#admin-main-content" className="skip-link">
        Skip to admin content
      </a>

      <header className="border-b border-brand-white/10 bg-brand-navy text-brand-white">
        <div className="site-container flex flex-wrap items-center justify-between gap-3 py-4">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/admin/"
              className="text-base font-bold tracking-tight text-brand-white focus-on-dark sm:text-lg"
            >
              Brixton Power Pvt Ltd
            </Link>
            <span className="rounded-full bg-brand-red px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-white">
              Staff Administration
            </span>
          </div>

          <Link
            href="/"
            className="inline-flex items-center rounded-[4px] border border-brand-white/25 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:border-brand-white hover:bg-brand-white/10 focus-on-dark"
          >
            Public Catalogue
          </Link>
        </div>
      </header>

      <main id="admin-main-content" className="flex-1 bg-brand-blush py-10 sm:py-14">
        <div className="site-container">{children}</div>
      </main>

      <footer className="border-t border-border-subtle bg-brand-white py-5">
        <div className="site-container flex flex-wrap items-center justify-between gap-2 text-xs text-brand-gray">
          <p>Authorized staff access only · Sessions expire automatically</p>
          <p>Private console — excluded from public navigation and search indexing</p>
        </div>
      </footer>
    </div>
  );
}
