"use client";

export function ConfirmActionDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  busy = false,
  onConfirm,
  onCancel,
}) {
  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/60 p-4"
      role="presentation"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-action-title"
        data-testid="confirm-destructive-dialog"
        className="w-full max-w-md rounded-[8px] border border-border-subtle bg-brand-white p-6 shadow-2xl"
      >
        <h2
          id="confirm-action-title"
          className="text-lg font-bold text-brand-navy"
        >
          {title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-brand-gray">{description}</p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            data-testid="confirm-destructive-cancel"
            disabled={busy}
            onClick={onCancel}
            className="rounded-[4px] border border-border-subtle bg-brand-white px-4 py-2 text-xs font-semibold uppercase tracking-wider text-brand-navy hover:border-brand-navy"
          >
            Cancel
          </button>
          <button
            type="button"
            data-testid="confirm-destructive-accept"
            disabled={busy}
            onClick={onConfirm}
            className="rounded-[4px] bg-brand-red px-4 py-2 text-xs font-semibold uppercase tracking-wider text-brand-white hover:bg-brand-red-hover disabled:opacity-70"
          >
            {busy ? "Working..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
