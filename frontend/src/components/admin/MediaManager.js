"use client";

import { useState } from "react";
import CmsImage from "@/components/ui/CmsImage";
import { adminApiRequest, uploadAdminMediaRequest } from "@/lib/api/admin-client";
import { AdminSubNav } from "./AdminSubNav";
import { ConfirmActionDialog } from "./ConfirmActionDialog";
import { useAdminToast } from "./AdminToastProvider";

export function MediaManager({ session, initialMedia = [] }) {
  const toast = useAdminToast();
  const [items, setItems] = useState(initialMedia);
  const [uploadAlt, setUploadAlt] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);

  const csrfToken = session?.csrfToken || "";

  async function refreshMedia() {
    const res = await adminApiRequest("/api/v1/admin/media/");
    if (res.ok && Array.isArray(res.data)) {
      setItems(res.data);
    }
  }

  async function handleUpload(event) {
    event.preventDefault();
    if (!selectedFile) {
      setError("Select a WebP, PNG, or JPEG image file first.");
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await uploadAdminMediaRequest({
        file: selectedFile,
        alt: uploadAlt,
        csrfToken,
      });
      if (!res.ok) {
        const msg = res.message || "Media upload failed.";
        setError(msg);
        toast.error(msg);
        return;
      }
      setSelectedFile(null);
      setUploadAlt("");
      await refreshMedia();
      const successMsg = `Uploaded "${res.data.fileName}" successfully (${res.data.width}×${res.data.height}).`;
      setNotice(successMsg);
      toast.success(successMsg);
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateAlt(asset, nextAlt) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await adminApiRequest(`/api/v1/admin/media/${encodeURIComponent(asset.id)}/`, {
        method: "PATCH",
        csrfToken,
        body: { alt: nextAlt, expectedVersion: asset.version },
      });
      if (!res.ok) {
        const msg = res.message || "Unable to update alt text.";
        setError(msg);
        toast.error(msg);
        return;
      }
      await refreshMedia();
      const successMsg = `Updated alt text for "${asset.fileName}".`;
      setNotice(successMsg);
      toast.success(successMsg);
    } finally {
      setBusy(false);
    }
  }

  async function executeDelete(asset) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await adminApiRequest(`/api/v1/admin/media/${encodeURIComponent(asset.id)}/`, {
        method: "DELETE",
        csrfToken,
      });
      if (!res.ok) {
        const msg = res.message || "Unable to delete media asset.";
        setError(msg);
        toast.error(msg);
        return;
      }
      await refreshMedia();
      const successMsg = `Deleted "${asset.fileName}" successfully.`;
      setNotice(successMsg);
      toast.success(successMsg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div data-testid="admin-media-manager" className="space-y-6">
      <AdminSubNav permissions={session?.user?.permissions || []} />

      <div>
        <h1 className="text-2xl font-bold text-brand-navy">Media Library</h1>
        <p className="mt-1 text-sm text-brand-gray">
          Authenticated WebP, PNG, and JPEG uploads only (max 5 MB, 32–6000 px). Linked assets cannot be deleted.
        </p>
      </div>

      {error && (
        <div role="alert" data-testid="media-error-banner" className="rounded-[6px] border border-brand-red/40 bg-brand-white px-4 py-3 text-sm font-medium text-brand-red">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" data-testid="media-success-banner" className="rounded-[6px] border border-brand-navy/20 bg-brand-white px-4 py-3 text-sm font-medium text-brand-navy">
          {notice}
        </div>
      )}

      <form
        onSubmit={handleUpload}
        className="flex flex-wrap items-end gap-3 rounded-[8px] border border-border-subtle bg-brand-white p-5 shadow-sm"
      >
        <div className="min-w-[200px] flex-1">
          <label htmlFor="media-file-input" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-navy">
            Image File
          </label>
          <input
            id="media-file-input"
            type="file"
            accept="image/webp,image/png,image/jpeg"
            onChange={(event) => setSelectedFile(event.target.files?.[0] || null)}
            className="w-full text-xs text-brand-navy"
          />
        </div>
        <div className="min-w-[200px] flex-1">
          <label htmlFor="media-alt-input" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-navy">
            Alt Text
          </label>
          <input
            id="media-alt-input"
            type="text"
            maxLength={240}
            value={uploadAlt}
            onChange={(event) => setUploadAlt(event.target.value)}
            placeholder="Describe image subject"
            className="w-full rounded-[4px] border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
          />
        </div>
        <button
          type="submit"
          data-testid="media-upload-submit"
          disabled={busy}
          className="rounded-[4px] bg-brand-red px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-brand-white hover:bg-brand-red-hover disabled:opacity-70"
        >
          {busy ? "Uploading..." : "Upload Image"}
        </button>
      </form>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.length === 0 ? (
          <p className="rounded-[8px] border border-dashed border-brand-navy/25 bg-brand-white p-6 text-sm text-brand-gray sm:col-span-2 lg:col-span-3">
            No uploaded media assets yet.
          </p>
        ) : (
          items.map((asset) => (
            <article
              key={asset.id}
              data-testid={`media-card-${asset.id}`}
              className="flex flex-col overflow-hidden rounded-[8px] border border-border-subtle bg-brand-white shadow-sm"
            >
              <div className="aspect-[16/9] w-full overflow-hidden bg-brand-blush">
                <CmsImage
                  src={asset.src}
                  alt={asset.alt || asset.fileName}
                  width={asset.width}
                  height={asset.height}
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="flex flex-1 flex-col gap-2 p-4 text-xs text-brand-gray">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-semibold text-brand-navy">{asset.fileName}</span>
                  <span
                    className={
                      asset.referenceCount > 0
                        ? "shrink-0 rounded-full bg-brand-navy px-2 py-0.5 text-[10px] font-semibold text-brand-white"
                        : "shrink-0 rounded-full bg-brand-blush px-2 py-0.5 text-[10px] font-semibold text-brand-gray"
                    }
                  >
                    {asset.referenceCount > 0 ? `In use (${asset.referenceCount})` : "Unused"}
                  </span>
                </div>
                <p>
                  {asset.mimeType} · {asset.width}x{asset.height} · {Math.ceil(asset.byteSize / 1024)} KB
                </p>
                <input
                  type="text"
                  defaultValue={asset.alt}
                  aria-label={`Alt text for ${asset.fileName}`}
                  onBlur={(event) => {
                    if (event.target.value !== asset.alt) {
                      void handleUpdateAlt(asset, event.target.value);
                    }
                  }}
                  className="rounded border border-border-subtle bg-brand-blush/50 px-2.5 py-1.5 text-xs text-brand-navy"
                />
                <div className="mt-auto pt-2">
                  <button
                    type="button"
                    data-testid={`delete-media-${asset.id}`}
                    disabled={busy}
                    onClick={() => setPendingDelete(asset)}
                    className="rounded border border-brand-red/35 px-3 py-1.5 text-xs font-semibold text-brand-red hover:bg-brand-red hover:text-brand-white"
                  >
                    Delete Asset
                  </button>
                </div>
              </div>
            </article>
          ))
        )}
      </div>

      <ConfirmActionDialog
        open={Boolean(pendingDelete)}
        title={`Delete ${pendingDelete?.fileName || "asset"}?`}
        description="Unused files will be permanently deleted. Files currently in use by a product, category, or page cannot be deleted."
        confirmLabel="Delete Asset"
        busy={busy}
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          const target = pendingDelete;
          setPendingDelete(null);
          if (target) {
            await executeDelete(target);
          }
        }}
      />
    </div>
  );
}
