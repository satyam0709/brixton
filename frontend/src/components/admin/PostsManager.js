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

function makeEmptyPost() {
  return {
    id: null,
    title: "",
    slug: "",
    unlockSlug: false,
    cover: null,
    excerpt: "",
    publishedAt: "",
    bodyBlocks: [{ tag: "p", text: "" }],
    seoTitle: "",
    seoDescription: "",
    status: "draft",
    version: null,
    everPublished: false,
  };
}

export function PostsManager({
  session,
  initialPosts = [],
  initialMedia = [],
}) {
  const toast = useAdminToast();
  const [posts, setPosts] = useState(initialPosts);
  const [mediaLibrary, setMediaLibrary] = useState(initialMedia);
  const [draft, setDraft] = useState(makeEmptyPost());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);

  const csrfToken = session?.csrfToken || "";

  async function refreshPosts() {
    const res = await adminApiRequest("/api/v1/admin/posts/");
    if (res.ok && Array.isArray(res.data)) {
      setPosts(res.data);
    }
  }

  function startEdit(item) {
    setError(null);
    setNotice(null);
    setDraft({
      id: item.id,
      title: item.title,
      slug: item.slug,
      unlockSlug: false,
      cover: item.cover || null,
      excerpt: item.excerpt || "",
      publishedAt: item.publishedAt ? String(item.publishedAt).slice(0, 10) : "",
      bodyBlocks:
        Array.isArray(item.bodyBlocks) && item.bodyBlocks.length > 0
          ? item.bodyBlocks
          : [{ tag: "p", text: "" }],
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
        title: draft.title.trim(),
        slug: draft.slug.trim().toLowerCase(),
        cover: draft.cover,
        excerpt: draft.excerpt.trim(),
        publishedAt: draft.publishedAt.trim() || null,
        bodyBlocks: draft.bodyBlocks
          .filter((block) => block.text.trim())
          .map((block) => ({ tag: block.tag, text: block.text.trim() })),
        seo: {
          title: draft.seoTitle.trim(),
          description: draft.seoDescription.trim(),
        },
        status: targetStatus,
      };
      const res = draft.id
        ? await adminApiRequest(`/api/v1/admin/posts/${encodeURIComponent(draft.id)}/`, {
            method: "PATCH",
            csrfToken,
            body: { ...payload, expectedVersion: draft.version },
          })
        : await adminApiRequest("/api/v1/admin/posts/", {
            method: "POST",
            csrfToken,
            body: payload,
          });
      if (!res.ok) {
        const msg = res.message || "Unable to save post.";
        setError(msg);
        toast.error(msg);
        return;
      }
      const wasNew = !draft.id;
      await refreshPosts();
      startEdit(res.data);
      const successMsg = wasNew
        ? `Created post "${res.data.title}" (${res.data.status}) successfully.`
        : `Updated post "${res.data.title}" (${res.data.status}) successfully.`;
      setNotice(successMsg);
      toast.success(successMsg);
    } finally {
      setBusy(false);
    }
  }

  function handleSave(targetStatus) {
    if (draft.id && draft.everPublished) {
      const existing = posts.find((item) => item.id === draft.id);
      if (existing && draft.slug.trim().toLowerCase() !== existing.slug) {
        setPendingAction({
          type: "rename",
          targetStatus,
          title: "Confirm published post URL change",
          description: `Changing slug from "${existing.slug}" to "${draft.slug.trim().toLowerCase()}" creates a permanent 308 redirect.`,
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
        `/api/v1/admin/posts/${encodeURIComponent(item.id)}/?expectedVersion=${item.version}`,
        { method: "DELETE", csrfToken }
      );
      if (!res.ok) {
        const msg = res.message || "Unable to delete post.";
        setError(msg);
        toast.error(msg);
        return;
      }
      await refreshPosts();
      if (draft.id === item.id) {
        setDraft(makeEmptyPost());
      }
      const successMsg = res.data?.archived
        ? `Archived post "${item.title}" successfully.`
        : `Deleted post "${item.title}" successfully.`;
      setNotice(successMsg);
      toast.success(successMsg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div data-testid="admin-posts-manager" className="space-y-6">
      <AdminSubNav permissions={session?.user?.permissions || []} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-navy">Blog Posts</h1>
          <p className="mt-1 text-sm text-brand-gray">
            Structured articles requiring a verified publication date before publishing.
          </p>
        </div>
        <button
          type="button"
          data-testid="post-new-button"
          onClick={() => {
            setDraft(makeEmptyPost());
            setError(null);
            setNotice(null);
          }}
          className="rounded-[4px] bg-brand-navy px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-brand-white hover:bg-brand-red"
        >
          New Post
        </button>
      </div>

      {error && (
        <div role="alert" data-testid="post-error-banner" className="rounded-[6px] border border-brand-red/40 bg-brand-white px-4 py-3 text-sm font-medium text-brand-red">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" data-testid="post-success-banner" className="rounded-[6px] border border-brand-navy/20 bg-brand-white px-4 py-3 text-sm font-medium text-brand-navy">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="space-y-2.5 xl:col-span-5">
          {posts.length === 0 ? (
            <p className="rounded-[8px] border border-dashed border-brand-navy/25 bg-brand-white p-6 text-sm text-brand-gray">
              No blog posts yet.
            </p>
          ) : (
            posts.map((item) => (
              <article
                key={item.id}
                data-testid={`admin-post-row-${item.slug}`}
                className="rounded-[8px] border border-border-subtle bg-brand-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-bold text-brand-navy">{item.title}</h2>
                    <p className="text-xs text-brand-gray">
                      {item.legacyPath} · {item.publishedAt ? item.publishedAt.slice(0, 10) : "Unverified date"} · v{item.version}
                    </p>
                  </div>
                  <span className="rounded-full bg-brand-blush px-2.5 py-0.5 text-[11px] font-semibold uppercase text-brand-navy">
                    {item.status}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link
                    href={`/admin/preview/post/${encodeURIComponent(item.id)}/`}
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
                    onClick={() =>
                      setPendingAction({
                        type: "delete",
                        item,
                        title: `${item.everPublished ? "Archive" : "Delete"} "${item.title}"?`,
                        description: item.everPublished
                          ? "Published or home-linked posts are archived and removed from public pages."
                          : "Unlinked draft posts are permanently deleted.",
                        confirmLabel: item.everPublished ? "Archive Post" : "Delete Draft",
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
        </section>

        <section className="rounded-[8px] border border-border-subtle bg-brand-white p-5 shadow-sm xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-brand-navy">
              {draft.id ? `Edit Post (${draft.id})` : "Create Post"}
            </h2>
            {draft.id && (
              <Link
                data-testid="post-preview-link"
                href={`/admin/preview/post/${encodeURIComponent(draft.id)}/`}
                className="text-xs font-semibold text-brand-red hover:underline"
              >
                Open Draft Preview
              </Link>
            )}
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <label htmlFor="post-title" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-navy">
                Title
              </label>
              <input
                id="post-title"
                type="text"
                value={draft.title}
                onChange={(event) => {
                  const nextTitle = event.target.value;
                  setDraft((prev) => ({
                    ...prev,
                    title: nextTitle,
                    slug: !prev.id ? slugify(nextTitle) : prev.slug,
                  }));
                }}
                className="w-full rounded-[4px] border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label htmlFor="post-slug" className="text-xs font-semibold uppercase tracking-wider text-brand-navy">
                    Slug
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
                      Change slug
                    </label>
                  )}
                </div>
                <input
                  id="post-slug"
                  type="text"
                  disabled={Boolean(draft.id) && !draft.unlockSlug}
                  value={draft.slug}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, slug: event.target.value }))
                  }
                  className="w-full rounded-[4px] border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy disabled:opacity-60"
                />
              </div>

              <div>
                <label htmlFor="post-published-at" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-navy">
                  Verified Publish Date
                </label>
                <input
                  id="post-published-at"
                  type="date"
                  value={draft.publishedAt}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, publishedAt: event.target.value }))
                  }
                  className="w-full rounded-[4px] border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
                />
              </div>
            </div>

            <MediaPickerField
              label="Cover Image"
              value={draft.cover}
              mediaLibrary={mediaLibrary}
              csrfToken={csrfToken}
              onChange={(cover) => setDraft((prev) => ({ ...prev, cover }))}
              onMediaUploaded={(asset) => setMediaLibrary((prev) => [asset, ...prev])}
            />

            <div>
              <label htmlFor="post-excerpt" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-navy">
                Excerpt
              </label>
              <textarea
                id="post-excerpt"
                rows={2}
                value={draft.excerpt}
                onChange={(event) =>
                  setDraft((prev) => ({ ...prev, excerpt: event.target.value }))
                }
                className="w-full rounded-[4px] border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
              />
            </div>

            <div className="space-y-2 rounded-[6px] border border-border-subtle p-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-navy">
                  Body Blocks ({draft.bodyBlocks.length})
                </h3>
                <button
                  type="button"
                  data-testid="add-post-block"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      bodyBlocks: [...prev.bodyBlocks, { tag: "p", text: "" }],
                    }))
                  }
                  className="text-xs font-semibold text-brand-red hover:underline"
                >
                  + Add Block
                </button>
              </div>

              {draft.bodyBlocks.map((block, idx) => (
                <div key={idx} className="space-y-2 rounded border border-border-subtle bg-brand-blush/40 p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <select
                      aria-label={`Block ${idx + 1} type`}
                      value={block.tag}
                      onChange={(event) => {
                        const value = event.target.value;
                        setDraft((prev) => ({
                          ...prev,
                          bodyBlocks: prev.bodyBlocks.map((b, i) => (i === idx ? { ...b, tag: value } : b)),
                        }));
                      }}
                      className="rounded border border-border-subtle bg-brand-white px-2 py-1 text-xs text-brand-navy"
                    >
                      <option value="p">Paragraph (p)</option>
                      <option value="h2">Heading (h2)</option>
                      <option value="h3">Subheading (h3)</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          bodyBlocks: prev.bodyBlocks.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-xs font-semibold text-brand-red"
                    >
                      Remove
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    data-testid={`post-block-text-${idx}`}
                    value={block.text}
                    onChange={(event) => {
                      const value = event.target.value;
                      setDraft((prev) => ({
                        ...prev,
                        bodyBlocks: prev.bodyBlocks.map((b, i) => (i === idx ? { ...b, text: value } : b)),
                      }));
                    }}
                    className="w-full rounded border border-border-subtle bg-brand-white px-2.5 py-1.5 text-sm text-brand-navy"
                  />
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                data-testid="post-save-draft"
                disabled={busy}
                onClick={() => handleSave("draft")}
                className="rounded-[4px] border border-brand-navy bg-brand-white px-4 py-2 text-xs font-semibold uppercase tracking-wider text-brand-navy hover:bg-brand-blush"
              >
                Save Draft
              </button>
              <button
                type="button"
                data-testid="post-publish"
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
