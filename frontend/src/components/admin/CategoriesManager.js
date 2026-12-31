"use client";

import Link from "next/link";
import { useState } from "react";
import { adminApiRequest } from "@/lib/api/admin-client";
import { AdminSubNav } from "./AdminSubNav";
import { ConfirmActionDialog } from "./ConfirmActionDialog";
import { MediaPickerField } from "./MediaPickerField";
import { useAdminToast } from "./AdminToastProvider";

function slugify(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function emptyDraft() {
  return {
    id: null,
    name: "",
    slug: "",
    unlockSlug: false,
    image: null,
    status: "draft",
    version: null,
    everPublished: false,
  };
}

export function CategoriesManager({
  session,
  initialCategories = [],
  initialMedia = [],
}) {
  const toast = useAdminToast();
  const [categories, setCategories] = useState(initialCategories);
  const [mediaLibrary, setMediaLibrary] = useState(initialMedia);
  const [draft, setDraft] = useState(emptyDraft());
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);

  const csrfToken = session?.csrfToken || "";

  async function refreshList() {
    const res = await adminApiRequest("/api/v1/admin/categories/");
    if (res.ok && Array.isArray(res.data)) {
      setCategories(res.data);
    }
  }

  function startEdit(item) {
    setError(null);
    setNotice(null);
    setDraft({
      id: item.id,
      name: item.name,
      slug: item.slug,
      unlockSlug: false,
      image: item.image || null,
      status: item.status,
      version: item.version,
      everPublished: Boolean(item.everPublished),
    });
  }

  async function executeSave(targetStatus) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const payload = {
        name: draft.name.trim(),
        slug: draft.slug.trim().toLowerCase(),
        image: draft.image,
        status: targetStatus,
      };
      const res = draft.id
        ? await adminApiRequest(`/api/v1/admin/categories/${encodeURIComponent(draft.id)}/`, {
            method: "PATCH",
            csrfToken,
            body: { ...payload, expectedVersion: draft.version },
          })
        : await adminApiRequest("/api/v1/admin/categories/", {
            method: "POST",
            csrfToken,
            body: payload,
          });

      if (!res.ok) {
        const msg = res.message || "Unable to save category.";
        setError(msg);
        toast.error(msg);
        return;
      }

      const wasNew = !draft.id;
      await refreshList();
      setDraft({
        id: res.data.id,
        name: res.data.name,
        slug: res.data.slug,
        unlockSlug: false,
        image: res.data.image || null,
        status: res.data.status,
        version: res.data.version,
        everPublished: Boolean(res.data.everPublished),
      });
      const successMsg = wasNew
        ? `Created category "${res.data.name}" (${res.data.status}) successfully.`
        : `Updated category "${res.data.name}" (${res.data.status}) successfully.`;
      setNotice(successMsg);
      toast.success(successMsg);
    } finally {
      setBusy(false);
    }
  }

  function handleSave(targetStatus) {
    if (draft.id && draft.everPublished) {
      const current = categories.find((item) => item.id === draft.id);
      if (current && draft.slug.trim().toLowerCase() !== current.slug) {
        setPendingAction({
          type: "rename",
          targetStatus,
          title: "Confirm published category URL change",
          description: `Changing slug from "${current.slug}" to "${draft.slug.trim().toLowerCase()}" creates a permanent 308 redirect and updates linked products.`,
          confirmLabel: "Save & Redirect",
        });
        return;
      }
    }
    void executeSave(targetStatus);
  }

  async function handleReorder(index, direction) {
    const swapIndex = index + direction;
    if (swapIndex < 0 || swapIndex >= categories.length) {
      return;
    }
    const nextOrder = [...categories];
    const temp = nextOrder[index];
    nextOrder[index] = nextOrder[swapIndex];
    nextOrder[swapIndex] = temp;

    setBusy(true);
    setError(null);
    try {
      const res = await adminApiRequest("/api/v1/admin/categories/reorder/", {
        method: "POST",
        csrfToken,
        body: { ids: nextOrder.map((item) => item.id) },
      });
      if (!res.ok) {
        const msg = res.message || "Unable to reorder categories.";
        setError(msg);
        toast.error(msg);
        return;
      }
      setCategories(res.data);
      const successMsg = "Updated category order successfully.";
      setNotice(successMsg);
      toast.success(successMsg);
    } finally {
      setBusy(false);
    }
  }

  async function executeDelete(item) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await adminApiRequest(
        `/api/v1/admin/categories/${encodeURIComponent(item.id)}/?expectedVersion=${item.version}`,
        { method: "DELETE", csrfToken }
      );
      if (!res.ok) {
        const msg = res.message || "Unable to delete category.";
        setError(msg);
        toast.error(msg);
        return;
      }
      await refreshList();
      if (draft.id === item.id) {
        setDraft(emptyDraft());
      }
      const successMsg = `Deleted category "${item.name}" successfully.`;
      setNotice(successMsg);
      toast.success(successMsg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div data-testid="admin-categories-manager" className="space-y-6">
      <AdminSubNav permissions={session?.user?.permissions || []} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-navy">Categories</h1>
          <p className="mt-1 text-sm text-brand-gray">
            Manage order, drafts, published visibility, and deletion-protected categories.
          </p>
        </div>
        <button
          type="button"
          data-testid="category-new-button"
          onClick={() => {
            setDraft(emptyDraft());
            setError(null);
            setNotice(null);
          }}
          className="rounded-[4px] bg-brand-navy px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-brand-white hover:bg-brand-red"
        >
          New Category
        </button>
      </div>

      {error && (
        <div role="alert" data-testid="category-error-banner" className="rounded-[6px] border border-brand-red/40 bg-brand-white px-4 py-3 text-sm font-medium text-brand-red">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" data-testid="category-success-banner" className="rounded-[6px] border border-brand-navy/20 bg-brand-white px-4 py-3 text-sm font-medium text-brand-navy">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-3 lg:col-span-7">
          {categories.length === 0 ? (
            <p className="rounded-[8px] border border-dashed border-brand-navy/25 bg-brand-white p-6 text-sm text-brand-gray">
              No categories yet. Create your first category to get started.
            </p>
          ) : (
            categories.map((item, index) => (
              <article
                key={item.id}
                data-testid={`admin-category-row-${item.slug}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-border-subtle bg-brand-white p-4 shadow-sm"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold text-brand-navy">{item.name}</h2>
                    <span className="rounded-full bg-brand-blush px-2.5 py-0.5 text-[11px] font-semibold uppercase text-brand-navy">
                      {item.status}
                    </span>
                    <span className="text-xs text-brand-gray">
                      {item.productCount || 0} products · v{item.version}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs text-brand-gray">{item.legacyPath}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busy || index === 0}
                    onClick={() => handleReorder(index, -1)}
                    className="rounded border border-border-subtle px-2 py-1 text-xs font-semibold text-brand-navy disabled:opacity-40"
                    aria-label={`Move ${item.name} up`}
                  >
                    Up
                  </button>
                  <button
                    type="button"
                    disabled={busy || index === categories.length - 1}
                    onClick={() => handleReorder(index, 1)}
                    className="rounded border border-border-subtle px-2 py-1 text-xs font-semibold text-brand-navy disabled:opacity-40"
                    aria-label={`Move ${item.name} down`}
                  >
                    Down
                  </button>
                  <Link
                    href={`/admin/preview/category/${encodeURIComponent(item.id)}/`}
                    className="rounded border border-border-subtle px-2.5 py-1 text-xs font-semibold text-brand-navy hover:border-brand-red"
                  >
                    Preview
                  </Link>
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="rounded bg-brand-blush px-2.5 py-1 text-xs font-semibold text-brand-navy hover:bg-brand-navy hover:text-brand-white"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    data-testid={`delete-category-${item.slug}`}
                    disabled={busy}
                    onClick={() =>
                      setPendingAction({
                        type: "delete",
                        item,
                        title: `Delete category "${item.name}"?`,
                        description:
                          "Categories with linked products are blocked (409). Unreferenced categories are permanently deleted.",
                        confirmLabel: "Delete Category",
                      })
                    }
                    className="rounded border border-brand-red/35 px-2.5 py-1 text-xs font-semibold text-brand-red hover:bg-brand-red hover:text-brand-white"
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))
          )}
        </section>

        <section className="rounded-[8px] border border-border-subtle bg-brand-white p-5 shadow-sm lg:col-span-5">
          <h2 className="text-lg font-bold text-brand-navy">
            {draft.id ? `Edit Category (${draft.id})` : "Create Category"}
          </h2>

          <div className="mt-4 space-y-4">
            <div>
              <label htmlFor="cat-name" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-navy">
                Name
              </label>
              <input
                id="cat-name"
                type="text"
                value={draft.name}
                onChange={(event) => {
                  const nextName = event.target.value;
                  setDraft((prev) => ({
                    ...prev,
                    name: nextName,
                    slug: !prev.id ? slugify(nextName) : prev.slug,
                  }));
                }}
                className="w-full rounded-[4px] border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label htmlFor="cat-slug" className="text-xs font-semibold uppercase tracking-wider text-brand-navy">
                  URL Slug
                </label>
                {draft.id && (
                  <label className="flex items-center gap-1.5 text-xs text-brand-gray">
                    <input
                      type="checkbox"
                      checked={draft.unlockSlug}
                      onChange={(event) =>
                        setDraft((prev) => ({ ...prev, unlockSlug: event.target.checked }))
                      }
                    />
                    Change URL slug
                  </label>
                )}
              </div>
              <input
                id="cat-slug"
                type="text"
                disabled={Boolean(draft.id) && !draft.unlockSlug}
                value={draft.slug}
                onChange={(event) =>
                  setDraft((prev) => ({ ...prev, slug: event.target.value }))
                }
                className="w-full rounded-[4px] border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy disabled:opacity-60"
              />
              <p className="mt-1 text-xs text-brand-gray">
                Path: /product-category/{draft.slug || "..."}/
              </p>
            </div>

            <MediaPickerField
              label="Category Image"
              value={draft.image}
              mediaLibrary={mediaLibrary}
              csrfToken={csrfToken}
              onChange={(image) => setDraft((prev) => ({ ...prev, image }))}
              onMediaUploaded={(asset) => setMediaLibrary((prev) => [asset, ...prev])}
            />

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                data-testid="category-save-draft"
                disabled={busy}
                onClick={() => handleSave("draft")}
                className="rounded-[4px] border border-brand-navy bg-brand-white px-4 py-2 text-xs font-semibold uppercase tracking-wider text-brand-navy hover:bg-brand-blush"
              >
                Save Draft
              </button>
              <button
                type="button"
                data-testid="category-publish"
                disabled={busy}
                onClick={() => handleSave("published")}
                className="rounded-[4px] bg-brand-red px-4 py-2 text-xs font-semibold uppercase tracking-wider text-brand-white hover:bg-brand-red-hover"
              >
                Publish
              </button>
              {draft.id && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSave("archived")}
                  className="rounded-[4px] border border-border-subtle px-4 py-2 text-xs font-semibold uppercase tracking-wider text-brand-gray hover:border-brand-red hover:text-brand-red"
                >
                  Archive
                </button>
              )}
            </div>
          </div>
        </section>
      </div>

      <ConfirmActionDialog
        open={Boolean(pendingAction)}
        title={pendingAction?.title || ""}
        description={pendingAction?.description || ""}
        confirmLabel={pendingAction?.confirmLabel || "Confirm"}
        busy={busy}
        onCancel={() => setPendingAction(null)}
        onConfirm={async () => {
          const action = pendingAction;
          setPendingAction(null);
          if (!action) {
            return;
          }
          if (action.type === "delete") {
            await executeDelete(action.item);
          } else if (action.type === "rename") {
            await executeSave(action.targetStatus);
          }
        }}
      />
    </div>
  );
}
