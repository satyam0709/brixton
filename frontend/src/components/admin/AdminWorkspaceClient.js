"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { logoutAdminRequest } from "@/lib/api/admin-client";

function formatUtcTimestamp(isoString) {
  if (!isoString || typeof isoString !== "string") {
    return "Unknown";
  }
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return "Unknown";
  }
  return `${parsed.toISOString().replace("T", " ").slice(0, 16)} UTC`;
}

function getInitials(name, email) {
  const source = (name || email || "S").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function statusPillClasses(status) {
  if (status === "responded" || status === "published") {
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  }
  if (status === "in_review" || status === "draft") {
    return "bg-amber-50 text-amber-700 border-amber-200";
  }
  if (status === "received") {
    return "bg-brand-blush text-brand-red border-brand-red/25";
  }
  return "bg-slate-100 text-slate-700 border-slate-200";
}

function MetricCard({ label, value, sublabel, href, accentClass, icon }) {
  const cardBody = (
    <div className="group flex h-full flex-col justify-between rounded-[10px] border border-border-subtle bg-brand-white p-5 shadow-[0_2px_12px_rgba(33,30,59,0.04)] transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-brand-navy/25 hover:shadow-[0_10px_24px_rgba(33,30,59,0.08)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-gray">
            {label}
          </p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-brand-navy tabular-nums">
            {value}
          </p>
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] ${accentClass}`}
        >
          {icon}
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-border-subtle/70 pt-3 text-xs">
        <span className="font-medium text-brand-gray">{sublabel}</span>
        {href && (
          <span className="font-semibold text-brand-red transition-transform duration-200 group-hover:translate-x-0.5">
            Open →
          </span>
        )}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full">
        {cardBody}
      </Link>
    );
  }
  return cardBody;
}

export function AdminWorkspaceClient({
  initialSession,
  modules = [],
  initialStaffUsers = null,
  stats = null,
  recentEnquiries = null,
  recentActivity = [],
}) {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState(null);
  const logoutRef = useRef(false);

  const user = initialSession?.user || {};
  const permissions = Array.isArray(user.permissions) ? user.permissions : [];
  const permissionSet = new Set(permissions);

  async function handleLogout() {
    if (logoutRef.current) {
      return;
    }
    logoutRef.current = true;
    setIsLoggingOut(true);
    setLogoutError(null);

    try {
      const result = await logoutAdminRequest({
        csrfToken: initialSession?.csrfToken || "",
      });
      if (result.ok || result.status === 401) {
        router.replace("/admin/login/");
        router.refresh();
        return;
      }
      setLogoutError(result.message || "Unable to sign out right now.");
    } finally {
      logoutRef.current = false;
      setIsLoggingOut(false);
    }
  }

  const quickActions = [
    permissionSet.has("catalogue:read") && {
      label: "Manage Products",
      href: "/admin/products/",
    },
    permissionSet.has("catalogue:read") && {
      label: "Manage Categories",
      href: "/admin/categories/",
    },
    permissionSet.has("enquiries:read") && {
      label: "Review Enquiries",
      href: "/admin/enquiries/",
    },
    permissionSet.has("settings:write") && {
      label: "Site Settings",
      href: "/admin/settings/",
    },
  ].filter(Boolean);

  return (
    <div data-testid="admin-workspace" className="space-y-7">
      <section className="relative overflow-hidden rounded-[12px] bg-gradient-to-br from-brand-navy via-[#272347] to-[#1a1732] p-6 text-brand-white shadow-[0_12px_32px_rgba(33,30,59,0.18)] sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand-red/20 blur-3xl"
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-white/12 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-white">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Active Session
              </span>
              <span
                data-testid="admin-user-role"
                className="rounded-full bg-brand-red px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-white"
              >
                {user.role}
              </span>
            </div>

            <h1 className="mt-3.5 text-2xl font-bold tracking-tight text-brand-white sm:text-3xl">
              Welcome back, {user.name || user.email}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs text-brand-white/75 sm:text-sm">
              <span className="break-all">{user.email}</span>
              <span aria-hidden="true" className="hidden sm:inline">
                •
              </span>
              <span>
                Session expires: {formatUtcTimestamp(initialSession?.expiresAt)}
              </span>
            </div>

            {quickActions.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2.5">
                {quickActions.map((action, index) => (
                  <Link
                    key={action.href}
                    href={action.href}
                    className={
                      index === 0
                        ? "inline-flex items-center rounded-[6px] bg-brand-red px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:bg-brand-red-hover focus-on-dark"
                        : "inline-flex items-center rounded-[6px] border border-brand-white/20 bg-brand-white/8 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:border-brand-white/40 hover:bg-brand-white/15 focus-on-dark"
                    }
                  >
                    {action.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            data-testid="admin-logout-button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            aria-busy={isLoggingOut}
            className="inline-flex shrink-0 items-center justify-center rounded-[6px] border border-brand-white/25 bg-brand-white/10 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:border-brand-red hover:bg-brand-red focus-on-dark disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isLoggingOut ? "Signing out..." : "Sign Out"}
          </button>
        </div>

        {logoutError && (
          <div
            role="alert"
            data-testid="admin-logout-error"
            className="relative mt-5 rounded-[6px] border border-brand-red/50 bg-brand-red/20 px-4 py-3 text-xs font-medium text-brand-white"
          >
            {logoutError}
          </div>
        )}
      </section>

      {stats && (
        <section
          aria-label="Live workspace statistics"
          data-testid="admin-kpi-grid"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {stats.products && (
            <MetricCard
              label="Total Products"
              value={stats.products.total}
              sublabel={`${stats.products.published} published · ${stats.products.draft} draft`}
              href="/admin/products/"
              accentClass="bg-brand-blush text-brand-red"
              icon={
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true">
                  <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" strokeLinejoin="round" />
                  <path d="m12 12 8-4.5M12 12v9M12 12 4 7.5" strokeLinejoin="round" />
                </svg>
              }
            />
          )}

          {stats.categories && (
            <MetricCard
              label="Categories"
              value={stats.categories.total}
              sublabel={`${stats.categories.published} published · ${stats.categories.draft} draft`}
              href="/admin/categories/"
              accentClass="bg-indigo-50 text-brand-navy"
              icon={
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true">
                  <path d="M4 6h16M4 12h16M4 18h10" strokeLinecap="round" />
                </svg>
              }
            />
          )}

          {stats.enquiries && (
            <MetricCard
              label="Enquiries"
              value={stats.enquiries.total}
              sublabel={`${stats.enquiries.received} new · ${stats.enquiries.responded} responded`}
              href="/admin/enquiries/"
              accentClass="bg-emerald-50 text-emerald-700"
              icon={
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m3 7 9 6 9-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              }
            />
          )}

          {(stats.posts || stats.media) && (
            <MetricCard
              label="Posts & Media"
              value={stats.posts ? stats.posts.total : stats.media?.total || 0}
              sublabel={`${stats.posts ? `${stats.posts.published} published posts` : "Posts"} · ${stats.media ? `${stats.media.total} uploads` : "0 uploads"}`}
              href="/admin/media/"
              accentClass="bg-amber-50 text-amber-700"
              icon={
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="16" rx="2" />
                  <circle cx="8.5" cy="9.5" r="1.5" />
                  <path d="m21 15-5-5L5 20" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              }
            />
          )}
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {Array.isArray(recentEnquiries) && (
          <section
            aria-labelledby="recent-enquiries-heading"
            className="flex flex-col rounded-[10px] border border-border-subtle bg-brand-white p-5 shadow-[0_2px_12px_rgba(33,30,59,0.04)] sm:p-6 lg:col-span-7"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2
                  id="recent-enquiries-heading"
                  className="text-base font-bold text-brand-navy sm:text-lg"
                >
                  Recent Enquiries
                </h2>
                <p className="mt-0.5 text-xs text-brand-gray">
                  Latest customer requests recorded in MongoDB
                </p>
              </div>
              <Link
                href="/admin/enquiries/"
                className="text-xs font-semibold uppercase tracking-wider text-brand-red hover:text-brand-navy"
              >
                View All →
              </Link>
            </div>

            {recentEnquiries.length === 0 ? (
              <div className="mt-5 flex flex-1 items-center justify-center rounded-[8px] border border-dashed border-border-subtle bg-[#FAF8F7] p-8 text-center">
                <div>
                  <p className="text-sm font-semibold text-brand-navy">
                    No enquiries received yet
                  </p>
                  <p className="mt-1 text-xs text-brand-gray">
                    New product, category, and contact enquiries will appear here automatically.
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[460px] border-collapse text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-border-subtle text-[11px] font-semibold uppercase tracking-wider text-brand-gray">
                      <th className="py-2.5 pr-3">Sender</th>
                      <th className="py-2.5 pr-3">Source / Topic</th>
                      <th className="py-2.5 pr-3">Status</th>
                      <th className="py-2.5 text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle/70">
                    {recentEnquiries.map((item) => (
                      <tr key={item.id} className="hover:bg-[#FAF8F7]">
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-brand-navy">
                            {item.name || item.email}
                          </p>
                          <p className="text-xs text-brand-gray">{item.email}</p>
                        </td>
                        <td className="py-3 pr-3">
                          <p className="font-medium text-brand-navy">
                            {item.subject || item.productNameSnapshot || item.categorySlug || "General"}
                          </p>
                          <p className="text-[11px] uppercase tracking-wider text-brand-gray">
                            {item.source}
                          </p>
                        </td>
                        <td className="py-3 pr-3">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusPillClasses(item.status)}`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="whitespace-nowrap py-3 text-right text-xs text-brand-gray">
                          {formatUtcTimestamp(item.createdAt).slice(0, 10)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        <section
          aria-labelledby="recent-activity-heading"
          className={`flex flex-col rounded-[10px] border border-border-subtle bg-brand-white p-5 shadow-[0_2px_12px_rgba(33,30,59,0.04)] sm:p-6 ${
            Array.isArray(recentEnquiries) ? "lg:col-span-5" : "lg:col-span-12"
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2
                id="recent-activity-heading"
                className="text-base font-bold text-brand-navy sm:text-lg"
              >
                Recent Activity
              </h2>
              <p className="mt-0.5 text-xs text-brand-gray">
                Latest CMS edits and workflow actions
              </p>
            </div>
            <Link
              href="/admin/history/"
              className="text-xs font-semibold uppercase tracking-wider text-brand-red hover:text-brand-navy"
            >
              Full Log →
            </Link>
          </div>

          {recentActivity.length === 0 ? (
            <div className="mt-5 flex flex-1 items-center justify-center rounded-[8px] border border-dashed border-border-subtle bg-[#FAF8F7] p-8 text-center">
              <p className="text-xs text-brand-gray">No revisions logged yet.</p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-border-subtle/70">
              {recentActivity.map((rev) => (
                <li
                  key={rev.id}
                  className="flex items-start justify-between gap-3 py-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-brand-blush px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-red">
                        {rev.entityType}
                      </span>
                      <span className="font-semibold text-brand-navy">
                        {rev.action}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-brand-gray">
                      {rev.summary || rev.entityId} · by{" "}
                      <span className="font-medium text-brand-navy">
                        {rev.actorEmail || "system"}
                      </span>
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-brand-gray">
                    {formatUtcTimestamp(rev.createdAt).slice(0, 10)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section aria-labelledby="admin-modules-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2
              id="admin-modules-heading"
              className="text-lg font-bold text-brand-navy sm:text-xl"
            >
              CMS Modules
            </h2>
            <p className="mt-0.5 text-xs text-brand-gray sm:text-sm">
              Every module enforces role permissions in Express on every request.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {modules.map((moduleItem) => (
            <article
              key={moduleItem.key}
              data-testid={`admin-module-${moduleItem.key}`}
              className="group flex flex-col rounded-[10px] border border-border-subtle bg-brand-white p-5 shadow-[0_2px_12px_rgba(33,30,59,0.04)] transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-brand-navy/25 hover:shadow-[0_10px_24px_rgba(33,30,59,0.08)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-brand-navy">
                  {moduleItem.label}
                </h3>
                <span
                  className={
                    moduleItem.authorized
                      ? "rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700"
                      : "rounded-full border border-border-subtle bg-brand-blush px-2.5 py-0.5 text-[11px] font-semibold text-brand-gray"
                  }
                >
                  {moduleItem.authorized ? "Authorized" : "Restricted"}
                </span>
              </div>
              <p className="mt-2 flex-1 text-sm leading-6 text-brand-gray">
                {moduleItem.description}
              </p>
              {moduleItem.authorized && moduleItem.href ? (
                <Link
                  href={moduleItem.href}
                  className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-[6px] bg-brand-blush px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-brand-red transition-colors hover:bg-brand-red hover:text-brand-white"
                >
                  <span>Open {moduleItem.label}</span>
                  <span aria-hidden="true">→</span>
                </Link>
              ) : (
                <p className="mt-4 text-xs font-medium text-brand-gray">
                  Restricted for {user.role}
                </p>
              )}
            </article>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {user.role === "admin" && Array.isArray(initialStaffUsers) ? (
            <section
              aria-labelledby="admin-staff-heading"
              data-testid="admin-staff-roster"
              className="rounded-[10px] border border-border-subtle bg-brand-white p-5 shadow-[0_2px_12px_rgba(33,30,59,0.04)] sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2
                    id="admin-staff-heading"
                    className="text-base font-bold text-brand-navy sm:text-lg"
                  >
                    Provisioned Staff Accounts
                  </h2>
                  <p className="mt-0.5 text-xs text-brand-gray">
                    Provisioned via private server CLI · No passwords or tokens shown
                  </p>
                </div>
                <span className="rounded-full bg-brand-blush px-3 py-1 text-xs font-semibold text-brand-navy">
                  {initialStaffUsers.length}{" "}
                  {initialStaffUsers.length === 1 ? "account" : "accounts"}
                </span>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[480px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-border-subtle text-[11px] font-semibold uppercase tracking-wider text-brand-gray">
                      <th className="py-2.5 pr-4">Staff Member</th>
                      <th className="py-2.5 pr-4">Role</th>
                      <th className="py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle/70">
                    {initialStaffUsers.map((staff) => (
                      <tr key={staff.id} className="hover:bg-[#FAF8F7]">
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-navy text-xs font-bold text-brand-white">
                              {getInitials(staff.name, staff.email)}
                            </span>
                            <div className="min-w-0">
                              <p className="font-semibold text-brand-navy">
                                {staff.name}
                              </p>
                              <p className="break-all text-xs text-brand-gray">
                                {staff.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          <span className="rounded-full bg-brand-blush px-2.5 py-0.5 text-xs font-semibold text-brand-navy">
                            {staff.role}
                          </span>
                        </td>
                        <td className="py-3">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                              staff.active
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-brand-red/25 bg-brand-blush text-brand-red"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                staff.active ? "bg-emerald-500" : "bg-brand-red"
                              }`}
                            />
                            {staff.active ? "Active" : "Inactive"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : (
            <section
              data-testid="admin-staff-restricted"
              className="rounded-[10px] border border-dashed border-brand-navy/25 bg-brand-white p-6"
            >
              <h2 className="text-base font-bold text-brand-navy">
                Staff Account Directory Restricted
              </h2>
              <p className="mt-1.5 text-sm leading-6 text-brand-gray">
                Your role ({user.role}) does not include the{" "}
                <code className="rounded bg-brand-blush px-1.5 py-0.5 text-xs font-semibold text-brand-navy">
                  users:manage
                </code>{" "}
                permission required to inspect staff accounts.
              </p>
            </section>
          )}
        </div>

        <section className="rounded-[10px] border border-border-subtle bg-brand-white p-5 shadow-[0_2px_12px_rgba(33,30,59,0.04)] sm:p-6 lg:col-span-4">
          <h2 className="text-base font-bold text-brand-navy sm:text-lg">
            Granted Permissions
          </h2>
          <p className="mt-0.5 text-xs text-brand-gray">
            Active capabilities for your role ({user.role})
          </p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {permissions.map((permission) => (
              <li
                key={permission}
                className="rounded-[6px] border border-border-subtle bg-[#FAF8F7] px-2.5 py-1.5 font-mono text-xs font-medium text-brand-navy"
              >
                {permission}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
