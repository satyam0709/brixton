"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { label: "Overview", href: "/admin/", permission: "session:read" },
  { label: "Categories", href: "/admin/categories/", permission: "catalogue:read" },
  { label: "Products", href: "/admin/products/", permission: "catalogue:read" },
  { label: "Posts", href: "/admin/posts/", permission: "catalogue:read" },
  { label: "Pages", href: "/admin/pages/", permission: "catalogue:read" },
  { label: "Media", href: "/admin/media/", permission: "catalogue:read" },
  { label: "Settings", href: "/admin/settings/", permission: "settings:write" },
  { label: "Enquiries", href: "/admin/enquiries/", permission: "enquiries:read" },
  { label: "History", href: "/admin/history/", permission: "session:read" },
];

export function AdminSubNav({ permissions = [] }) {
  const pathname = usePathname() || "/admin/";
  const permissionSet = new Set(permissions);

  return (
    <nav
      aria-label="Admin sections"
      className="mb-6 flex flex-wrap items-center gap-2 border-b border-border-subtle pb-4"
    >
      {NAV_ITEMS.filter((item) => permissionSet.has(item.permission)).map((item) => {
        const isActive =
          item.href === "/admin/"
            ? pathname === "/admin/" || pathname === "/admin"
            : pathname.startsWith(item.href.replace(/\/$/, ""));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`rounded-[4px] px-3.5 py-2 text-xs font-semibold uppercase tracking-wider transition-colors ${
              isActive
                ? "bg-brand-navy text-brand-white"
                : "border border-border-subtle bg-brand-white text-brand-navy hover:border-brand-red hover:text-brand-red"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
