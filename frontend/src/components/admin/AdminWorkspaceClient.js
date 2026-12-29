"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { logoutAdminRequest } from "@/lib/api/admin-client";
import { AdminSubNav } from "./AdminSubNav";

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

export function AdminWorkspaceClient({
  initialSession,
  modules = [],
  initialStaffUsers = null,
}) {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState(null);
  const logoutRef = useRef(false);

  const user = initialSession?.user || {};
  const permissions = Array.isArray(user.permissions) ? user.permissions : [];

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

  return (
    <div data-testid="admin-workspace" className="space-y-8">
      <AdminSubNav permissions={permissions} />
      <section className="rounded-[8px] border border-border-subtle bg-brand-white p-6 shadow-[0_6px_22px_rgba(33,30,59,0.06)] sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="inline-block rounded-full bg-brand-navy px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-white">
              Active Session
            </p>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-brand-navy sm:text-3xl">
              Welcome, {user.name || user.email}
            </h1>
            <dl className="mt-3 grid grid-cols-1 gap-x-8 gap-y-2 text-sm text-brand-gray sm:grid-cols-2">
              <div className="flex flex-wrap gap-1.5">
                <dt className="font-semibold text-brand-navy">Email:</dt>
                <dd className="break-all">{user.email}</dd>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <dt className="font-semibold text-brand-navy">Role:</dt>
                <dd>
                  <span
                    data-testid="admin-user-role"
                    className="rounded-full bg-brand-blush px-2.5 py-0.5 text-xs font-semibold text-brand-red"
                  >
                    {user.role}
                  </span>
                </dd>
              </div>
              <div className="flex flex-wrap gap-1.5 sm:col-span-2">
                <dt className="font-semibold text-brand-navy">Session expires:</dt>
                <dd>{formatUtcTimestamp(initialSession?.expiresAt)}</dd>
              </div>
            </dl>
          </div>

          <button
            type="button"
            data-testid="admin-logout-button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            aria-busy={isLoggingOut}
            className="inline-flex shrink-0 items-center justify-center rounded-[4px] bg-brand-red px-5 py-3 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:bg-brand-red-hover focus-on-dark disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isLoggingOut ? "Signing out..." : "Sign Out"}
          </button>
        </div>

        {logoutError && (
          <div
            role="alert"
            data-testid="admin-logout-error"
            className="mt-5 rounded-[5px] border border-brand-red/35 bg-brand-blush px-4 py-3 text-xs font-medium text-brand-red"
          >
            {logoutError}
          </div>
        )}

        <div className="mt-6 border-t border-border-subtle pt-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-brand-navy">
            Granted Permissions
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {permissions.map((permission) => (
              <li
                key={permission}
                className="rounded-[4px] border border-border-subtle bg-brand-blush px-2.5 py-1 text-xs font-medium text-brand-navy"
              >
                {permission}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="admin-modules-heading" className="space-y-4">
        <div>
          <h2
            id="admin-modules-heading"
            className="text-xl font-bold text-brand-navy"
          >
            CMS Module Access
          </h2>
          <p className="mt-1 text-sm text-brand-gray">
            Permissions are enforced in Express on every request.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((moduleItem) => (
            <article
              key={moduleItem.key}
              data-testid={`admin-module-${moduleItem.key}`}
              className="flex flex-col rounded-[8px] border border-border-subtle bg-brand-white p-5 shadow-[0_4px_14px_rgba(33,30,59,0.04)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-brand-navy">
                  {moduleItem.label}
                </h3>
                <span
                  className={
                    moduleItem.authorized
                      ? "rounded-full bg-brand-navy px-2.5 py-0.5 text-[11px] font-semibold text-brand-white"
                      : "rounded-full bg-brand-blush px-2.5 py-0.5 text-[11px] font-semibold text-brand-gray"
                  }
                >
                  {moduleItem.authorized ? "Authorized" : "Restricted for role"}
                </span>
              </div>
              <p className="mt-2.5 flex-1 text-sm leading-6 text-brand-gray">
                {moduleItem.description}
              </p>
              {moduleItem.authorized && moduleItem.href ? (
                <Link
                  href={moduleItem.href}
                  className="mt-3 inline-flex w-fit items-center rounded-[4px] bg-brand-blush px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-brand-red transition-colors hover:bg-brand-red hover:text-brand-white"
                >
                  Open {moduleItem.label}
                </Link>
              ) : (
                <p className="mt-3 text-xs font-medium text-brand-gray">
                  Restricted for {user.role}
                </p>
              )}
            </article>
          ))}
        </div>
      </section>

      {user.role === "admin" && Array.isArray(initialStaffUsers) ? (
        <section
          aria-labelledby="admin-staff-heading"
          data-testid="admin-staff-roster"
          className="rounded-[8px] border border-border-subtle bg-brand-white p-6 shadow-[0_6px_22px_rgba(33,30,59,0.06)] sm:p-8"
        >
          <h2 id="admin-staff-heading" className="text-xl font-bold text-brand-navy">
            Provisioned Staff Accounts
          </h2>
          <p className="mt-1 text-sm text-brand-gray">
            First and additional staff accounts are provisioned only via the
            private server CLI. No passwords or session tokens are displayed.
          </p>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border-subtle text-xs font-semibold uppercase tracking-wider text-brand-navy">
                  <th className="py-3 pr-4">Name</th>
                  <th className="py-3 pr-4">Email</th>
                  <th className="py-3 pr-4">Role</th>
                  <th className="py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {initialStaffUsers.map((staff) => (
                  <tr key={staff.id} className="text-brand-gray">
                    <td className="py-3 pr-4 font-semibold text-brand-navy">
                      {staff.name}
                    </td>
                    <td className="py-3 pr-4 break-all">{staff.email}</td>
                    <td className="py-3 pr-4">{staff.role}</td>
                    <td className="py-3">
                      <span
                        className={
                          staff.active
                            ? "rounded-full bg-brand-blush px-2.5 py-0.5 text-xs font-semibold text-brand-navy"
                            : "rounded-full bg-brand-blush px-2.5 py-0.5 text-xs font-semibold text-brand-red"
                        }
                      >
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
          className="rounded-[8px] border border-dashed border-brand-navy/25 bg-brand-white p-6"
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
  );
}
