"use client";

import { useState } from "react";
import { adminApiRequest } from "@/lib/api/admin-client";
import { AdminSubNav } from "./AdminSubNav";

function formatUtc(value) {
  if (!value) {
    return "";
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : `${date.toISOString().replace("T", " ").slice(0, 19)} UTC`;
}

export function HistoryViewer({ session, initialRevisions = [] }) {
  const [revisions, setRevisions] = useState(initialRevisions);
  const [entityType, setEntityType] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleFilter(nextType) {
    setEntityType(nextType);
    setBusy(true);
    try {
      const q = nextType ? `?entityType=${encodeURIComponent(nextType)}` : "";
      const res = await adminApiRequest(`/api/v1/admin/history/${q}`);
      if (res.ok && Array.isArray(res.data)) {
        setRevisions(res.data);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div data-testid="admin-history-viewer" className="space-y-6">
      <AdminSubNav permissions={session?.user?.permissions || []} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-navy">Change History</h1>
          <p className="mt-1 text-sm text-brand-gray">
            Append-only revision log scoped to your role permissions (visitor enquiry bodies excluded).
          </p>
        </div>

        <select
          aria-label="Filter history by module"
          value={entityType}
          disabled={busy}
          onChange={(event) => void handleFilter(event.target.value)}
          className="rounded border border-border-subtle bg-brand-white px-3 py-2 text-xs text-brand-navy"
        >
          <option value="">All permitted modules</option>
          <option value="category">category</option>
          <option value="product">product</option>
          <option value="post">post</option>
          <option value="page">page</option>
          <option value="media">media</option>
          <option value="settings">settings</option>
          <option value="enquiry">enquiry</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-[8px] border border-border-subtle bg-brand-white shadow-sm">
        <table className="w-full min-w-[680px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border-subtle text-xs font-semibold uppercase tracking-wider text-brand-navy">
              <th className="px-4 py-3">When</th>
              <th className="px-4 py-3">Entity</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Summary</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle text-xs text-brand-gray">
            {revisions.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center">
                  No change history entries recorded yet.
                </td>
              </tr>
            ) : (
              revisions.map((rev) => (
                <tr key={rev.id} data-testid="history-row">
                  <td className="whitespace-nowrap px-4 py-3">{formatUtc(rev.createdAt)}</td>
                  <td className="px-4 py-3 font-semibold text-brand-navy">
                    {rev.entityType} / {rev.entityId}
                  </td>
                  <td className="px-4 py-3 uppercase">{rev.action}</td>
                  <td className="px-4 py-3">{rev.actorEmail || "system"}</td>
                  <td className="px-4 py-3">{rev.summary}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
