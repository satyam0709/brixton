"use client";

import { useState } from "react";
import CmsImage from "@/components/ui/CmsImage";
import { uploadAdminMediaRequest } from "@/lib/api/admin-client";
import { useAdminToast } from "./AdminToastProvider";

export function MediaPickerField({
  label,
  value,
  mediaLibrary = [],
  csrfToken,
  onChange,
  onMediaUploaded,
}) {
  const toast = useAdminToast();
  const [uploading, setUploading] = useState(false);
  const [uploadAlt, setUploadAlt] = useState(value?.alt || "");
  const [error, setError] = useState(null);

  async function handleFileSelect(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const result = await uploadAdminMediaRequest({
        file,
        alt: uploadAlt || label,
        csrfToken,
      });
      if (!result.ok) {
        const msg = result.message || "Upload failed.";
        setError(msg);
        toast.error(msg);
        return;
      }
      const asset = result.data;
      if (typeof onMediaUploaded === "function") {
        onMediaUploaded(asset);
      }
      onChange({
        src: asset.src,
        alt: asset.alt || uploadAlt || label,
        width: asset.width,
        height: asset.height,
      });
      toast.success(`Uploaded "${asset.fileName}" successfully.`);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2 rounded-[6px] border border-border-subtle bg-brand-blush/50 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-brand-navy">
          {label}
        </span>
        {value && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="text-xs font-semibold text-brand-red hover:underline"
          >
            Clear image
          </button>
        )}
      </div>

      {value?.src ? (
        <div className="flex flex-wrap items-center gap-3 rounded-[4px] border border-border-subtle bg-brand-white p-2.5">
          <CmsImage
            src={value.src}
            alt={value.alt || label}
            width={value.width || 120}
            height={value.height || 80}
            className="h-14 w-20 rounded object-cover"
          />
          <div className="min-w-0 flex-1 text-xs text-brand-gray">
            <p className="truncate font-semibold text-brand-navy">{value.src}</p>
            <p>
              {value.width} x {value.height} px
            </p>
            <input
              type="text"
              value={value.alt || ""}
              onChange={(event) => onChange({ ...value, alt: event.target.value })}
              placeholder="Alt text"
              maxLength={240}
              className="mt-1.5 w-full rounded border border-border-subtle px-2 py-1 text-xs text-brand-navy"
            />
          </div>
        </div>
      ) : (
        <p className="text-xs text-brand-gray">No image selected.</p>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <select
          aria-label={`${label} from library`}
          value={value?.src || ""}
          onChange={(event) => {
            const selectedSrc = event.target.value;
            if (!selectedSrc) {
              onChange(null);
              return;
            }
            const asset = mediaLibrary.find((item) => item.src === selectedSrc);
            if (asset) {
              onChange({
                src: asset.src,
                alt: asset.alt || label,
                width: asset.width,
                height: asset.height,
              });
            }
          }}
          className="rounded border border-border-subtle bg-brand-white px-2.5 py-2 text-xs text-brand-navy"
        >
          <option value="">Choose uploaded asset...</option>
          {mediaLibrary.map((asset) => (
            <option key={asset.id} value={asset.src}>
              {asset.fileName} ({asset.width}x{asset.height})
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={uploadAlt}
            onChange={(event) => setUploadAlt(event.target.value)}
            placeholder="Alt text for upload"
            className="min-w-0 flex-1 rounded border border-border-subtle bg-brand-white px-2.5 py-2 text-xs text-brand-navy"
          />
          <label className="shrink-0 cursor-pointer rounded bg-brand-navy px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-brand-white hover:bg-brand-red">
            {uploading ? "..." : "Upload"}
            <input
              type="file"
              accept="image/webp,image/png,image/jpeg"
              disabled={uploading}
              onChange={handleFileSelect}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-brand-red">
          {error}
        </p>
      )}
    </div>
  );
}
