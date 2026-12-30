"use client";

import Image from "@/components/ui/CmsImage";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { logoutAdminRequest } from "@/lib/api/admin-client";

const NAV_GROUPS = [
  {
    id: "overview",
    label: "Main",
    items: [
      {
        label: "Dashboard",
        href: "/admin/",
        permission: "session:read",
        icon: "dashboard",
        subtitle: "Workspace overview, live KPIs, and activity",
      },
    ],
  },
  {
    id: "content",
    label: "Content Management",
    items: [
      {
        label: "Categories",
        href: "/admin/categories/",
        permission: "catalogue:read",
        icon: "categories",
        subtitle: "Organize product categories and ordering",
      },
      {
        label: "Products",
        href: "/admin/products/",
        permission: "catalogue:read",
        icon: "products",
        subtitle: "Manage catalogue specifications, types, and drafts",
      },
      {
        label: "Blog Posts",
        href: "/admin/posts/",
        permission: "catalogue:read",
        icon: "posts",
        subtitle: "Author and publish technical industry articles",
      },
      {
        label: "Pages",
        href: "/admin/pages/",
        permission: "catalogue:read",
        icon: "pages",
        subtitle: "Edit Home, About Us, and Contact page sections",
      },
      {
        label: "Media Library",
        href: "/admin/media/",
        permission: "catalogue:read",
        icon: "media",
        subtitle: "Upload and audit verified raster product images",
      },
    ],
  },
  {
    id: "operations",
    label: "Operations & System",
    items: [
      {
        label: "Enquiries",
        href: "/admin/enquiries/",
        permission: "enquiries:read",
        icon: "enquiries",
        subtitle: "Track customer enquiries and delivery status",
      },
      {
        label: "Site Settings",
        href: "/admin/settings/",
        permission: "settings:write",
        icon: "settings",
        subtitle: "Configure contact channels, navigation, and footer",
      },
      {
        label: "Change History",
        href: "/admin/history/",
        permission: "session:read",
        icon: "history",
        subtitle: "Append-only CMS revision audit trail",
      },
    ],
  },
];

function NavIcon({ name, className = "h-4 w-4 shrink-0" }) {
  switch (name) {
    case "dashboard":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case "categories":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <path d="M4 6h16M4 12h16M4 18h10" strokeLinecap="round" />
        </svg>
      );
    case "products":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" strokeLinejoin="round" />
          <path d="m12 12 8-4.5M12 12v9M12 12 4 7.5" strokeLinejoin="round" />
        </svg>
      );
    case "posts":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" strokeLinejoin="round" />
          <path d="M14 2v6h6M8 13h8M8 17h5" strokeLinecap="round" />
        </svg>
      );
    case "pages":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M3 9h18M9 9v11" />
        </svg>
      );
    case "media":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="8.5" cy="9.5" r="1.5" />
          <path d="m21 15-5-5L5 20" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "enquiries":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "settings":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
        </svg>
      );
    case "history":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M3 3v5h5M12 7v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    default:
      return null;
  }
}

function getInitials(name, email) {
  const source = (name || email || "A").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function isNavItemActive(pathname, href) {
  if (href === "/admin/") {
    return pathname === "/admin/" || pathname === "/admin";
  }
  return pathname.startsWith(href.replace(/\/$/, ""));
}

export function AdminShellClient({ session = null, children }) {
  const pathname = usePathname() || "/admin/";
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const logoutRef = useRef(false);

  const isAuthPage = pathname.startsWith("/admin/login");
  const isPreviewPage = pathname.startsWith("/admin/preview");
  const showSidebarShell = Boolean(session?.user) && !isAuthPage && !isPreviewPage;

  const permissions = useMemo(
    () => new Set(Array.isArray(session?.user?.permissions) ? session.user.permissions : []),
    [session]
  );

  const visibleGroups = useMemo(
    () =>
      NAV_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter((item) => permissions.has(item.permission)),
      })).filter((group) => group.items.length > 0),
    [permissions]
  );

  const activeNavItem = useMemo(() => {
    for (const group of NAV_GROUPS) {
      for (const item of group.items) {
        if (isNavItemActive(pathname, item.href)) {
          return item;
        }
      }
    }
    return NAV_GROUPS[0].items[0];
  }, [pathname]);

  useEffect(() => {
    if (!sidebarOpen) {
      return undefined;
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setSidebarOpen(false);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [sidebarOpen]);

  async function handleSidebarLogout() {
    if (logoutRef.current) {
      return;
    }
    logoutRef.current = true;
    setIsLoggingOut(true);
    try {
      const result = await logoutAdminRequest({
        csrfToken: session?.csrfToken || "",
      });
      if (result.ok || result.status === 401) {
        setSidebarOpen(false);
        router.replace("/admin/login/");
        router.refresh();
      }
    } finally {
      logoutRef.current = false;
      setIsLoggingOut(false);
    }
  }

  if (!showSidebarShell) {
    return (
      <div
        data-testid="admin-shell"
        className="flex min-h-screen flex-col bg-[#F6F4F3] text-brand-navy"
      >
        <a href="#admin-main-content" className="skip-link">
          Skip to admin content
        </a>

        <header className="border-b border-brand-white/10 bg-brand-navy text-brand-white">
          <div className="site-container flex flex-wrap items-center justify-between gap-3 py-4">
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/admin/"
                className="inline-flex items-center gap-2.5 text-base font-bold tracking-tight text-brand-white focus-on-dark sm:text-lg"
              >
                <Image
                  src="/media/brand/2.svg"
                  alt="Brixton Power Pvt Ltd"
                  width={116}
                  height={34}
                  className="h-7 w-auto"
                />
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

        <main id="admin-main-content" className="flex-1 py-10 sm:py-14">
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

  const user = session.user;
  const initials = getInitials(user.name, user.email);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-brand-navy text-brand-white">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-brand-white/10 px-5">
        <Link
          href="/admin/"
          onClick={() => setSidebarOpen(false)}
          className="flex items-center gap-2.5 focus-on-dark"
        >
          <Image
            src="/media/brand/2.svg"
            alt="Brixton Power Pvt Ltd"
            width={112}
            height={33}
            className="h-7 w-auto"
          />
          <span className="rounded bg-brand-red/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-white">
            CMS
          </span>
        </Link>

        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="flex h-8 w-8 items-center justify-center rounded-md text-brand-white/75 transition-colors hover:bg-brand-white/10 hover:text-brand-white lg:hidden"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <nav
        aria-label="Admin sidebar navigation"
        className="flex-1 space-y-6 overflow-y-auto px-3 py-5"
      >
        {visibleGroups.map((group) => (
          <div key={group.id}>
            <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-white/45">
              {group.label}
            </p>
            <ul className="mt-2 space-y-1">
              {group.items.map((item) => {
                const active = isNavItemActive(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`group relative flex items-center gap-3 rounded-[6px] px-3 py-2.5 text-sm font-medium transition-colors focus-on-dark ${
                        active
                          ? "bg-brand-white/12 text-brand-white shadow-[inset_3px_0_0_0_#d35046]"
                          : "text-brand-white/75 hover:bg-brand-white/8 hover:text-brand-white"
                      }`}
                    >
                      <NavIcon
                        name={item.icon}
                        className={`h-4 w-4 shrink-0 transition-colors ${
                          active
                            ? "text-brand-red"
                            : "text-brand-white/55 group-hover:text-brand-white"
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-brand-white/10 p-4">
        <div className="flex items-center gap-3 rounded-[6px] bg-brand-white/6 p-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-red text-xs font-bold text-brand-white">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-brand-white">
              {user.name || user.email}
            </p>
            <p className="truncate text-[11px] uppercase tracking-wider text-brand-white/60">
              {user.role}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSidebarLogout}
          disabled={isLoggingOut}
          className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-[6px] border border-brand-white/15 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-brand-white/85 transition-colors hover:border-brand-red hover:bg-brand-red hover:text-brand-white focus-on-dark disabled:opacity-60"
        >
          <span>{isLoggingOut ? "Signing out..." : "Sign Out"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div
      data-testid="admin-shell"
      className="flex min-h-screen bg-[#F6F4F3] text-brand-navy"
    >
      <a href="#admin-main-content" className="skip-link">
        Skip to admin content
      </a>

      <aside
        data-testid="admin-sidebar"
        className="hidden w-[268px] shrink-0 border-r border-brand-navy/10 lg:sticky lg:top-0 lg:block lg:h-screen"
      >
        {sidebarContent}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-brand-navy/60 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation drawer"
            className="fixed inset-y-0 left-0 z-10 w-[276px] max-w-[85vw] shadow-2xl"
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border-subtle bg-brand-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              data-testid="admin-sidebar-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              aria-expanded={sidebarOpen}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[6px] border border-border-subtle text-brand-navy transition-colors hover:bg-brand-blush hover:text-brand-red lg:hidden"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-medium text-brand-gray">
                <span>Admin</span>
                <span aria-hidden="true">/</span>
                <span className="truncate font-semibold text-brand-navy">
                  {activeNavItem.label}
                </span>
              </div>
              <p className="hidden truncate text-xs text-brand-gray sm:block">
                {activeNavItem.subtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 md:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              RBAC Protected
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-border-subtle bg-brand-white px-3 py-2 text-xs font-semibold text-brand-navy transition-colors hover:border-brand-red hover:text-brand-red"
            >
              <span>View Site</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5" aria-hidden="true">
                <path d="M7 17 17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </div>
        </header>

        <main
          id="admin-main-content"
          className="flex-1 p-4 sm:p-6 lg:p-8"
        >
          <div className="mx-auto w-full max-w-[1360px]">{children}</div>
        </main>

        <footer className="border-t border-border-subtle bg-brand-white px-4 py-4 sm:px-6 lg:px-8">
          <div className="mx-auto flex w-full max-w-[1360px] flex-wrap items-center justify-between gap-2 text-xs text-brand-gray">
            <p>Brixton Power Pvt Ltd · Authorized staff access only</p>
            <p>Private console · Excluded from public navigation and search indexing</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
