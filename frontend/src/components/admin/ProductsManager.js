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

function makeEmptyProduct(defaultCategorySlug) {
  return {
    id: null,
    name: "",
    slug: "",
    routePrefix: "service",
    unlockSlug: false,
    categorySlug: defaultCategorySlug || "",
    thumbnail: null,
    featuredImage: null,
    overview: "",
    types: [],
    sections: [],
    provisionalName: false,
    seoTitle: "",
    seoDescription: "",
    status: "draft",
    version: null,
    everPublished: false,
  };
}

export function ProductsManager({
  session,
  initialProducts = [],
  initialCategories = [],
  initialMedia = [],
}) {
  const toast = useAdminToast();
  const [products, setProducts] = useState(initialProducts);
  const [mediaLibrary, setMediaLibrary] = useState(initialMedia);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [draft, setDraft] = useState(
    makeEmptyProduct(initialCategories[0]?.slug || "")
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);

  const csrfToken = session?.csrfToken || "";

  async function refreshProducts() {
    const res = await adminApiRequest("/api/v1/admin/products/");
    if (res.ok && Array.isArray(res.data)) {
      setProducts(res.data);
    }
  }

  function startEdit(item) {
    setError(null);
    setNotice(null);
    setDraft({
      id: item.id,
      name: item.name,
      slug: item.slug,
      routePrefix: item.routePrefix || (item.legacyPath?.startsWith("/products/") ? "products" : "service"),
      unlockSlug: false,
      categorySlug: item.categorySlug,
      thumbnail: item.thumbnail || null,
      featuredImage: item.featuredImage || null,
      overview: item.overview || "",
      types: Array.isArray(item.types)
        ? item.types.map((t) => ({ name: t.name || "", description: t.description || "", image: t.image || null }))
        : [],
      sections: Array.isArray(item.sections)
        ? item.sections.map((s) => ({
            heading: s.heading || "",
            mode: Array.isArray(s.paragraphs) ? "paragraphs" : "items",
            lines: (Array.isArray(s.paragraphs) ? s.paragraphs : s.items || []).join("\n"),
          }))
        : [],
      provisionalName: Boolean(item.provisionalName),
      seoTitle: item.seo?.title || "",
      seoDescription: item.seo?.description || "",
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
        routePrefix: draft.routePrefix,
        categorySlug: draft.categorySlug,
        thumbnail: draft.thumbnail,
        featuredImage: draft.featuredImage,
        overview: draft.overview,
        types: draft.types
          .filter((item) => item.name.trim())
          .map((item) => ({
            name: item.name.trim(),
            description: item.description.trim(),
            image: item.image || null,
          })),
        sections: draft.sections
          .filter((sec) => sec.heading.trim())
          .map((sec) => {
            const entries = sec.lines
              .split("\n")
              .map((line) => line.trim())
              .filter(Boolean);
            return sec.mode === "paragraphs"
              ? { heading: sec.heading.trim(), paragraphs: entries }
              : { heading: sec.heading.trim(), items: entries };
          }),
        provisionalName: draft.provisionalName,
        seo: {
          title: draft.seoTitle.trim(),
          description: draft.seoDescription.trim(),
        },
        status: targetStatus,
      };

      const res = draft.id
        ? await adminApiRequest(`/api/v1/admin/products/${encodeURIComponent(draft.id)}/`, {
            method: "PATCH",
            csrfToken,
            body: { ...payload, expectedVersion: draft.version },
          })
        : await adminApiRequest("/api/v1/admin/products/", {
            method: "POST",
            csrfToken,
            body: payload,
          });

      if (!res.ok) {
        const msg = res.message || "Unable to save product.";
        setError(msg);
        toast.error(msg);
        return;
      }

      const wasNew = !draft.id;
      await refreshProducts();
      startEdit(res.data);
      const successMsg = wasNew
        ? `Created product "${res.data.name}" (${res.data.status}) successfully.`
        : `Updated product "${res.data.name}" (${res.data.status}) successfully.`;
      setNotice(successMsg);
      toast.success(successMsg);
    } finally {
      setBusy(false);
    }
  }

  function handleSave(targetStatus) {
    if (draft.id && draft.everPublished) {
      const existing = products.find((item) => item.id === draft.id);
      const nextPath = `/${draft.routePrefix}/${draft.slug.trim().toLowerCase()}/`;
      if (existing && nextPath !== existing.legacyPath) {
        setPendingAction({
          type: "rename",
          targetStatus,
          title: "Confirm published product URL change",
          description: `Renaming "${existing.legacyPath}" to "${nextPath}" records an automatic permanent 308 redirect.`,
          confirmLabel: "Save & Redirect",
        });
        return;
      }
    }
    void executeSave(targetStatus);
  }

  async function executeDelete(item) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await adminApiRequest(
        `/api/v1/admin/products/${encodeURIComponent(item.id)}/?expectedVersion=${item.version}`,
        { method: "DELETE", csrfToken }
      );
      if (!res.ok) {
        const msg = res.message || "Unable to delete or archive product.";
        setError(msg);
        toast.error(msg);
        return;
      }
      await refreshProducts();
      if (draft.id === item.id) {
        setDraft(makeEmptyProduct(initialCategories[0]?.slug || ""));
      }
      const successMsg = res.data?.archived
        ? `Archived product "${item.name}" successfully.`
        : `Deleted product "${item.name}" successfully.`;
      setNotice(successMsg);
      toast.success(successMsg);
    } finally {
      setBusy(false);
    }
  }

  const visibleProducts = products.filter((item) => {
    if (categoryFilter && item.categorySlug !== categoryFilter) {
      return false;
    }
    if (statusFilter && item.status !== statusFilter) {
      return false;
    }
    return true;
  });

  return (
    <div data-testid="admin-products-manager" className="space-y-6">
      <AdminSubNav permissions={session?.user?.permissions || []} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-navy">Products</h1>
          <p className="mt-1 text-sm text-brand-gray">
            Structured editing for details, variants, sections, images, drafts, and redirects.
          </p>
        </div>
        <button
          type="button"
          data-testid="product-new-button"
          onClick={() => {
            setDraft(makeEmptyProduct(initialCategories[0]?.slug || ""));
            setError(null);
            setNotice(null);
          }}
          className="rounded-[4px] bg-brand-navy px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-brand-white hover:bg-brand-red"
        >
          New Product
        </button>
      </div>

      {error && (
        <div role="alert" data-testid="product-error-banner" className="rounded-[6px] border border-brand-red/40 bg-brand-white px-4 py-3 text-sm font-medium text-brand-red">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" data-testid="product-success-banner" className="rounded-[6px] border border-brand-navy/20 bg-brand-white px-4 py-3 text-sm font-medium text-brand-navy">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="space-y-3 xl:col-span-5">
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filter products by category"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className="rounded border border-border-subtle bg-brand-white px-3 py-2 text-xs text-brand-navy"
            >
              <option value="">All categories</option>
              {initialCategories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter products by status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded border border-border-subtle bg-brand-white px-3 py-2 text-xs text-brand-navy"
            >
              <option value="">All statuses</option>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div className="max-h-[70vh] space-y-2.5 overflow-y-auto pr-1">
            {visibleProducts.length === 0 ? (
              <p className="rounded-[8px] border border-dashed border-brand-navy/25 bg-brand-white p-6 text-sm text-brand-gray">
                No matching products.
              </p>
            ) : (
              visibleProducts.map((item) => (
                <article
                  key={item.id}
                  data-testid={`admin-product-row-${item.slug}`}
                  className="rounded-[8px] border border-border-subtle bg-brand-white p-3.5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="truncate font-bold text-brand-navy">{item.name}</h2>
                      <p className="text-xs text-brand-gray">
                        {item.legacyPath} · {item.categorySlug} · v{item.version}
                      </p>
                    </div>
                    <span className="rounded-full bg-brand-blush px-2.5 py-0.5 text-[11px] font-semibold uppercase text-brand-navy">
                      {item.status}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link
                      href={`/admin/preview/product/${encodeURIComponent(item.id)}/`}
                      className="rounded border border-border-subtle px-2.5 py-1 text-xs font-semibold text-brand-navy hover:border-brand-red"
                    >
                      Preview Draft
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
                      data-testid={`delete-product-${item.slug}`}
                      disabled={busy}
                      onClick={() =>
                        setPendingAction({
                          type: "delete",
                          item,
                          title: `${item.everPublished ? "Archive" : "Delete"} "${item.name}"?`,
                          description: item.everPublished
                            ? "Published or linked products are archived and removed from public pages while preserving history."
                            : "Unlinked draft products are permanently deleted.",
                          confirmLabel: item.everPublished ? "Archive Product" : "Delete Draft",
                        })
                      }
                      className="rounded border border-brand-red/35 px-2.5 py-1 text-xs font-semibold text-brand-red hover:bg-brand-red hover:text-brand-white"
                    >
                      {item.everPublished ? "Archive" : "Delete"}
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>

        <section className="rounded-[8px] border border-border-subtle bg-brand-white p-5 shadow-sm xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-brand-navy">
              {draft.id ? `Edit Product (${draft.id} · v${draft.version})` : "Create Product"}
            </h2>
            {draft.id && (
              <Link
                data-testid="product-preview-link"
                href={`/admin/preview/product/${encodeURIComponent(draft.id)}/`}
                className="text-xs font-semibold text-brand-red underline-offset-2 hover:underline"
              >
                Open Draft Preview
              </Link>
            )}
          </div>

          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="prod-name" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-navy">
                  Product Name
                </label>
                <input
                  id="prod-name"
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
                <label htmlFor="prod-category" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-navy">
                  Category
                </label>
                <select
                  id="prod-category"
                  value={draft.categorySlug}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, categorySlug: event.target.value }))
                  }
                  className="w-full rounded-[4px] border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
                >
                  <option value="">Select category...</option>
                  {initialCategories.map((cat) => (
                    <option key={cat.slug} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="prod-prefix" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-navy">
                  URL Prefix
                </label>
                <select
                  id="prod-prefix"
                  disabled={Boolean(draft.id) && !draft.unlockSlug}
                  value={draft.routePrefix}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, routePrefix: event.target.value }))
                  }
                  className="w-full rounded-[4px] border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy disabled:opacity-60"
                >
                  <option value="service">/service/</option>
                  <option value="products">/products/</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label htmlFor="prod-slug" className="text-xs font-semibold uppercase tracking-wider text-brand-navy">
                    URL Slug
                  </label>
                  {draft.id && (
                    <label className="flex items-center gap-1.5 text-xs text-brand-gray">
                      <input
                        id="prod-unlock-slug"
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
                  id="prod-slug"
                  type="text"
                  disabled={Boolean(draft.id) && !draft.unlockSlug}
                  value={draft.slug}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, slug: event.target.value }))
                  }
                  className="w-full rounded-[4px] border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy disabled:opacity-60"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <MediaPickerField
                label="Thumbnail Image"
                value={draft.thumbnail}
                mediaLibrary={mediaLibrary}
                csrfToken={csrfToken}
                onChange={(thumbnail) => setDraft((prev) => ({ ...prev, thumbnail }))}
                onMediaUploaded={(asset) => setMediaLibrary((prev) => [asset, ...prev])}
              />
              <MediaPickerField
                label="Featured Image"
                value={draft.featuredImage}
                mediaLibrary={mediaLibrary}
                csrfToken={csrfToken}
                onChange={(featuredImage) => setDraft((prev) => ({ ...prev, featuredImage }))}
                onMediaUploaded={(asset) => setMediaLibrary((prev) => [asset, ...prev])}
              />
            </div>

            <div>
              <label htmlFor="prod-overview" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-navy">
                Overview
              </label>
              <textarea
                id="prod-overview"
                rows={3}
                value={draft.overview}
                onChange={(event) =>
                  setDraft((prev) => ({ ...prev, overview: event.target.value }))
                }
                className="w-full rounded-[4px] border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
              />
            </div>

            <div className="space-y-2 rounded-[6px] border border-border-subtle p-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-navy">
                  Common Types ({draft.types.length})
                </h3>
                <button
                  type="button"
                  data-testid="add-product-type"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      types: [...prev.types, { name: "", description: "", image: null }],
                    }))
                  }
                  className="text-xs font-semibold text-brand-red hover:underline"
                >
                  + Add Type
                </button>
              </div>
              {draft.types.map((typeItem, idx) => (
                <div key={idx} className="space-y-2 rounded border border-border-subtle bg-brand-blush/40 p-3">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Type name"
                      value={typeItem.name}
                      onChange={(event) => {
                        const value = event.target.value;
                        setDraft((prev) => ({
                          ...prev,
                          types: prev.types.map((t, i) => (i === idx ? { ...t, name: value } : t)),
                        }));
                      }}
                      className="min-w-0 flex-1 rounded border border-border-subtle bg-brand-white px-2.5 py-1.5 text-sm text-brand-navy"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          types: prev.types.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-xs font-semibold text-brand-red"
                    >
                      Remove
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Type description"
                    value={typeItem.description}
                    onChange={(event) => {
                      const value = event.target.value;
                      setDraft((prev) => ({
                        ...prev,
                        types: prev.types.map((t, i) => (i === idx ? { ...t, description: value } : t)),
                      }));
                    }}
                    className="w-full rounded border border-border-subtle bg-brand-white px-2.5 py-1.5 text-sm text-brand-navy"
                  />
                </div>
              ))}
            </div>

            <div className="space-y-2 rounded-[6px] border border-border-subtle p-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-navy">
                  Detail Sections ({draft.sections.length})
                </h3>
                <button
                  type="button"
                  data-testid="add-product-section"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      sections: [...prev.sections, { heading: "", mode: "items", lines: "" }],
                    }))
                  }
                  className="text-xs font-semibold text-brand-red hover:underline"
                >
                  + Add Section
                </button>
              </div>
              {draft.sections.map((section, idx) => (
                <div key={idx} className="space-y-2 rounded border border-border-subtle bg-brand-blush/40 p-3">
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      placeholder="Section heading"
                      value={section.heading}
                      onChange={(event) => {
                        const value = event.target.value;
                        setDraft((prev) => ({
                          ...prev,
                          sections: prev.sections.map((s, i) =>
                            i === idx ? { ...s, heading: value } : s
                          ),
                        }));
                      }}
                      className="min-w-0 flex-1 rounded border border-border-subtle bg-brand-white px-2.5 py-1.5 text-sm text-brand-navy"
                    />
                    <select
                      value={section.mode}
                      onChange={(event) => {
                        const value = event.target.value;
                        setDraft((prev) => ({
                          ...prev,
                          sections: prev.sections.map((s, i) => (i === idx ? { ...s, mode: value } : s)),
                        }));
                      }}
                      className="rounded border border-border-subtle bg-brand-white px-2 py-1.5 text-xs text-brand-navy"
                    >
                      <option value="items">Bullet items</option>
                      <option value="paragraphs">Paragraphs</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          sections: prev.sections.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-xs font-semibold text-brand-red"
                    >
                      Remove
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    placeholder="One entry per line"
                    value={section.lines}
                    onChange={(event) => {
                      const value = event.target.value;
                      setDraft((prev) => ({
                        ...prev,
                        sections: prev.sections.map((s, i) => (i === idx ? { ...s, lines: value } : s)),
                      }));
                    }}
                    className="w-full rounded border border-border-subtle bg-brand-white px-2.5 py-1.5 text-sm text-brand-navy"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                placeholder="SEO title"
                value={draft.seoTitle}
                onChange={(event) =>
                  setDraft((prev) => ({ ...prev, seoTitle: event.target.value }))
                }
                className="rounded-[4px] border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
              />
              <input
                type="text"
                placeholder="SEO description"
                value={draft.seoDescription}
                onChange={(event) =>
                  setDraft((prev) => ({ ...prev, seoDescription: event.target.value }))
                }
                className="rounded-[4px] border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-brand-gray">
              <input
                type="checkbox"
                checked={draft.provisionalName}
                onChange={(event) =>
                  setDraft((prev) => ({ ...prev, provisionalName: event.target.checked }))
                }
              />
              Flagged as provisional name (blocks publishing until cleared)
            </label>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                data-testid="product-save-draft"
                disabled={busy}
                onClick={() => handleSave("draft")}
                className="rounded-[4px] border border-brand-navy bg-brand-white px-4 py-2 text-xs font-semibold uppercase tracking-wider text-brand-navy hover:bg-brand-blush"
              >
                Save Draft
              </button>
              <button
                type="button"
                data-testid="product-publish"
                disabled={busy}
                onClick={() => handleSave("published")}
                className="rounded-[4px] bg-brand-red px-4 py-2 text-xs font-semibold uppercase tracking-wider text-brand-white hover:bg-brand-red-hover"
              >
                Publish
              </button>
              {draft.id && (
                <button
                  type="button"
                  data-testid="product-archive"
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
