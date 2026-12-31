"use client";

import { useState } from "react";
import { adminApiRequest } from "@/lib/api/admin-client";
import { AdminSubNav } from "./AdminSubNav";
import { useAdminToast } from "./AdminToastProvider";

const STATUS_OPTIONS = ["received", "in_review", "responded", "archived"];

export function EnquiriesManager({ session, initialEnquiries = [] }) {
  const toast = useAdminToast();
  const [enquiries, setEnquiries] = useState(initialEnquiries);
  const [statusFilter, setStatusFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [search, setSearch] = useState("");
  const [draftStatuses, setDraftStatuses] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const csrfToken = session?.csrfToken || "";
  const canWrite = (session?.user?.permissions || []).includes("enquiries:write");

  async function refreshEnquiries(overrides = {}) {
    const q = new URLSearchParams();
    const st = overrides.status ?? statusFilter;
    const src = overrides.source ?? sourceFilter;
    const s = overrides.search ?? search;
    if (st) {
      q.set("status", st);
    }
    if (src) {
      q.set("source", src);
    }
    if (s.trim()) {
      q.set("search", s.trim());
    }
    const res = await adminApiRequest(`/api/v1/admin/enquiries/?${q.toString()}`);
    if (res.ok && Array.isArray(res.data)) {
      setEnquiries(res.data);
    }
  }

  async function handleSaveStatus(item) {
    const nextStatus = draftStatuses[item.id] ?? item.status;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await adminApiRequest(`/api/v1/admin/enquiries/${encodeURIComponent(item.id)}/`, {
        method: "PATCH",
        csrfToken,
        body: {
          status: nextStatus,
          expectedVersion: item.version ?? 1,
        },
      });
      if (!res.ok) {
        const msg = res.message || "Unable to update enquiry status.";
        setError(msg);
        toast.error(msg);
        return;
      }
      await refreshEnquiries();
      const successMsg = `Updated enquiry status to "${res.data.status.replace("_", " ")}" successfully.`;
      setNotice(successMsg);
      toast.success(successMsg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div data-testid="admin-enquiries-manager" className="space-y-6">
      <AdminSubNav permissions={session?.user?.permissions || []} />

      <div>
        <h1 className="text-2xl font-bold text-brand-navy">Enquiries</h1>
        <p className="mt-1 text-sm text-brand-gray">
          Review submitted product, category, and contact enquiries and update workflow status.
        </p>
      </div>

      {error && (
        <div role="alert" data-testid="enquiries-error-banner" className="rounded-[6px] border border-brand-red/40 bg-brand-white px-4 py-3 text-sm font-medium text-brand-red">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" data-testid="enquiries-success-banner" className="rounded-[6px] border border-brand-navy/20 bg-brand-white px-4 py-3 text-sm font-medium text-brand-navy">
          {notice}
        </div>
      )}

      <div className="flex flex-wrap gap-2 rounded-[8px] border border-border-subtle bg-brand-white p-4">
        <select
          aria-label="Filter enquiries by status"
          value={statusFilter}
          onChange={(event) => {
            const val = event.target.value;
            setStatusFilter(val);
            void refreshEnquiries({ status: val });
          }}
          className="rounded border border-border-subtle bg-brand-blush px-3 py-2 text-xs text-brand-navy"
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter enquiries by source"
          value={sourceFilter}
          onChange={(event) => {
            const val = event.target.value;
            setSourceFilter(val);
            void refreshEnquiries({ source: val });
          }}
          className="rounded border border-border-subtle bg-brand-blush px-3 py-2 text-xs text-brand-navy"
        >
          <option value="">All sources</option>
          <option value="product">product</option>
          <option value="category">category</option>
          <option value="contact">contact</option>
        </select>

        <input
          type="search"
          placeholder="Search email, name, or ID..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="min-w-[180px] flex-1 rounded border border-border-subtle bg-brand-blush px-3 py-2 text-xs text-brand-navy"
        />

        <button
          type="button"
          onClick={() => void refreshEnquiries()}
          className="rounded bg-brand-navy px-4 py-2 text-xs font-semibold uppercase tracking-wider text-brand-white hover:bg-brand-red"
        >
          Filter
        </button>
      </div>

      <div className="space-y-3">
        {enquiries.length === 0 ? (
          <p className="rounded-[8px] border border-dashed border-brand-navy/25 bg-brand-white p-6 text-sm text-brand-gray">
            No matching enquiries found.
          </p>
        ) : (
          enquiries.map((item) => (
            <article
              key={item.id}
              data-testid={`enquiry-row-${item.id}`}
              className="rounded-[8px] border border-border-subtle bg-brand-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-brand-navy">{item.id}</span>
                    <span className="rounded-full bg-brand-blush px-2.5 py-0.5 text-[11px] font-semibold uppercase text-brand-navy">
                      {item.source}
                    </span>
                    <span
                      data-testid={`enquiry-status-badge-${item.id}`}
                      className="rounded-full bg-brand-navy px-2.5 py-0.5 text-[11px] font-semibold uppercase text-brand-white"
                    >
                      {item.status}
                    </span>
                    <span className="text-xs text-brand-gray">
                      Mail: {item.deliveryStatus} · v{item.version ?? 1}
                    </span>
                  </div>
                  <p className="text-xs text-brand-gray">
                    {item.name ? `${item.name} · ` : ""}
                    {item.email}
                    {item.phone ? ` · ${item.phone}` : ""}
                  </p>
                  {item.subject && <p className="font-semibold text-brand-navy">{item.subject}</p>}
                  {item.productNameSnapshot && (
                    <p className="text-xs font-medium text-brand-red">
                      Product: {item.productNameSnapshot} ({item.productId})
                    </p>
                  )}
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-brand-gray">
                    {item.message}
                  </p>
                </div>

                {canWrite && (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      data-testid={`enquiry-status-select-${item.id}`}
                      value={draftStatuses[item.id] ?? item.status}
                      onChange={(event) =>
                        setDraftStatuses((prev) => ({ ...prev, [item.id]: event.target.value }))
                      }
                      className="rounded border border-border-subtle bg-brand-blush px-2.5 py-2 text-xs text-brand-navy"
                    >
                      {STATUS_OPTIONS.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      data-testid={`enquiry-status-save-${item.id}`}
                      disabled={busy}
                      onClick={() => void handleSaveStatus(item)}
                      className="rounded bg-brand-red px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-brand-white hover:bg-brand-red-hover"
                    >
                      Save Status
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
