"use client";

import Link from "next/link";
import { useState } from "react";
import { adminApiRequest } from "@/lib/api/admin-client";
import { AdminSubNav } from "./AdminSubNav";
import { MediaPickerField } from "./MediaPickerField";
import { useAdminToast } from "./AdminToastProvider";

const PAGE_TABS = [
  { key: "home", label: "Home" },
  { key: "aboutus", label: "About Us" },
  { key: "blogs", label: "Blogs Header" },
  { key: "contactus", label: "Contact Header" },
];

function createInitialPageState(key, existing) {
  if (existing) {
    return structuredClone(existing);
  }
  if (key === "home") {
    return {
      key: "home",
      title: "Home",
      status: "draft",
      version: null,
      sections: [],
      seo: { title: "", description: "" },
      heroSlides: [
        {
          id: "slide-1",
          eyebrow: "",
          title: "",
          heading: "",
          description: "",
          primaryHref: "/products/",
          secondaryHref: "/contactus/",
          ctaLabel: "OUR PRODUCTS",
          ctaHref: "/products/",
          image: null,
        },
      ],
      featuredCategories: { eyebrow: "", heading: "", items: [] },
      companyOverview: {
        eyebrow: "",
        heading: "",
        body: "",
        ctaLabel: "Know Us More",
        ctaHref: "/aboutus/",
        counters: [],
        images: null,
        video: null,
      },
      benefits: { eyebrow: "", heading: "", image: null, items: [] },
      industries: { eyebrow: "", heading: "", items: [] },
      blogPreview: { eyebrow: "", heading: "", postSlugs: [] },
    };
  }
  if (key === "aboutus") {
    return {
      key: "aboutus",
      title: "About Us",
      status: "draft",
      version: null,
      sections: [],
      seo: { title: "", description: "" },
      intro: { eyebrow: "", heading: "", paragraphs: [""], image: null },
      roadmap: {
        eyebrow: "",
        heading: "",
        vision: { title: "Vision", description: "" },
        mission: { title: "Mission", description: "" },
      },
      coreValues: { eyebrow: "", heading: "", description: "", items: [] },
      recognition: {
        eyebrow: "",
        heading: "",
        description: "",
        certificateImage: null,
        verifiedDetails: {
          certificateNumber: "",
          incorporatedOn: "",
          issuedOn: "",
          validUntil: "",
          issuer: "",
        },
      },
      legacy: { eyebrow: "", heading: "", intro: "", subheading: "", companies: [] },
      benefits: { eyebrow: "", heading: "", items: [] },
      teamApproved: false,
    };
  }
  return {
    key,
    title: key === "contactus" ? "Contact Us" : "Blogs",
    eyebrow: "",
    heading: "",
    status: "draft",
    version: null,
    sections: [],
    seo: { title: "", description: "" },
    ...(key === "contactus" ? { mapEmbedUrl: null } : {}),
  };
}

export function PagesManager({ session, initialPages = [], initialMedia = [] }) {
  const toast = useAdminToast();
  const pagesMap = new Map(initialPages.map((p) => [p.key, p]));
  const [activeKey, setActiveKey] = useState("home");
  const [pageStates, setPageStates] = useState(() => ({
    home: createInitialPageState("home", pagesMap.get("home")),
    aboutus: createInitialPageState("aboutus", pagesMap.get("aboutus")),
    blogs: createInitialPageState("blogs", pagesMap.get("blogs")),
    contactus: createInitialPageState("contactus", pagesMap.get("contactus")),
  }));
  const [mediaLibrary, setMediaLibrary] = useState(initialMedia);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const csrfToken = session?.csrfToken || "";
  const current = pageStates[activeKey];

  function updateCurrent(updater) {
    setPageStates((prev) => ({
      ...prev,
      [activeKey]: typeof updater === "function" ? updater(prev[activeKey]) : updater,
    }));
  }

  async function handleSave(targetStatus) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const body = {
        ...current,
        status: targetStatus,
        expectedVersion: current.version ?? null,
      };
      delete body.createdAt;
      delete body.updatedAt;
      delete body.approved;
      delete body.approvalFlags;
      delete body.version;
      body.expectedVersion = current.version ?? null;

      const res = await adminApiRequest(`/api/v1/admin/pages/${activeKey}/`, {
        method: "PATCH",
        csrfToken,
        body,
      });
      if (!res.ok) {
        const msg = res.message || "Unable to save page.";
        setError(msg);
        toast.error(msg);
        return;
      }
      updateCurrent(res.data);
      const pageLabel = PAGE_TABS.find((t) => t.key === activeKey)?.label || activeKey;
      const successMsg = `Saved "${pageLabel}" page (${res.data.status}) successfully.`;
      setNotice(successMsg);
      toast.success(successMsg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div data-testid="admin-pages-manager" className="space-y-6">
      <AdminSubNav permissions={session?.user?.permissions || []} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-navy">Pages & Sections</h1>
          <p className="mt-1 text-sm text-brand-gray">
            Structured editing for Home, About Us, Blogs header, and Contact header.
          </p>
        </div>
        <Link
          data-testid="page-preview-link"
          href={`/admin/preview/page/${activeKey}/`}
          className="rounded-[4px] border border-brand-navy bg-brand-white px-4 py-2 text-xs font-semibold uppercase tracking-wider text-brand-navy hover:border-brand-red hover:text-brand-red"
        >
          Preview {activeKey}
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {PAGE_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            data-testid={`page-tab-${tab.key}`}
            onClick={() => {
              setActiveKey(tab.key);
              setError(null);
              setNotice(null);
            }}
            className={`rounded-[4px] px-4 py-2 text-xs font-semibold uppercase tracking-wider ${
              activeKey === tab.key
                ? "bg-brand-navy text-brand-white"
                : "border border-border-subtle bg-brand-white text-brand-navy"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" data-testid="page-error-banner" className="rounded-[6px] border border-brand-red/40 bg-brand-white px-4 py-3 text-sm font-medium text-brand-red">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" data-testid="page-success-banner" className="rounded-[6px] border border-brand-navy/20 bg-brand-white px-4 py-3 text-sm font-medium text-brand-navy">
          {notice}
        </div>
      )}

      <section className="space-y-5 rounded-[8px] border border-border-subtle bg-brand-white p-6 shadow-sm">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="page-title" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-navy">
              Page Title
            </label>
            <input
              id="page-title"
              type="text"
              value={current.title || ""}
              onChange={(event) => updateCurrent((p) => ({ ...p, title: event.target.value }))}
              className="w-full rounded-[4px] border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
            />
          </div>
          <div className="flex items-end gap-2">
            <span className="rounded-full bg-brand-blush px-3 py-1.5 text-xs font-semibold uppercase text-brand-navy">
              Status: {current.status} · v{current.version ?? "new"}
            </span>
          </div>
        </div>

        {activeKey === "home" && (
          <div className="space-y-5">
            <div className="space-y-3 rounded-[6px] border border-border-subtle p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-brand-navy">Hero Carousel Slides</h2>
                <button
                  type="button"
                  onClick={() =>
                    updateCurrent((p) => ({
                      ...p,
                      heroSlides: [
                        ...(p.heroSlides || []),
                        {
                          id: `slide-${Date.now()}`,
                          eyebrow: "",
                          title: "",
                          heading: "",
                          description: "",
                          primaryHref: "/products/",
                          secondaryHref: "/contactus/",
                          ctaLabel: "OUR PRODUCTS",
                          ctaHref: "/products/",
                          image: null,
                        },
                      ],
                    }))
                  }
                  className="text-xs font-semibold text-brand-red hover:underline"
                >
                  + Add Slide
                </button>
              </div>
              {(current.heroSlides || []).map((slide, idx) => (
                <div key={slide.id || idx} className="space-y-2 rounded border border-border-subtle bg-brand-blush/40 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-brand-navy">Slide {idx + 1}</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateCurrent((p) => ({
                          ...p,
                          heroSlides: p.heroSlides.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-xs font-semibold text-brand-red"
                    >
                      Remove
                    </button>
                  </div>
                  <input
                    id={idx === 0 ? "home-hero-heading-0" : undefined}
                    type="text"
                    placeholder="Slide heading"
                    value={slide.title || slide.heading || ""}
                    onChange={(event) => {
                      const val = event.target.value;
                      updateCurrent((p) => ({
                        ...p,
                        heroSlides: p.heroSlides.map((s, i) =>
                          i === idx ? { ...s, title: val, heading: val } : s
                        ),
                      }));
                    }}
                    className="w-full rounded border border-border-subtle bg-brand-white px-2.5 py-2 text-sm text-brand-navy"
                  />
                  <input
                    type="text"
                    placeholder="Slide eyebrow"
                    value={slide.eyebrow || ""}
                    onChange={(event) => {
                      const val = event.target.value;
                      updateCurrent((p) => ({
                        ...p,
                        heroSlides: p.heroSlides.map((s, i) => (i === idx ? { ...s, eyebrow: val } : s)),
                      }));
                    }}
                    className="w-full rounded border border-border-subtle bg-brand-white px-2.5 py-1.5 text-sm text-brand-navy"
                  />
                  <textarea
                    rows={2}
                    placeholder="Slide description"
                    value={slide.description || ""}
                    onChange={(event) => {
                      const val = event.target.value;
                      updateCurrent((p) => ({
                        ...p,
                        heroSlides: p.heroSlides.map((s, i) =>
                          i === idx ? { ...s, description: val } : s
                        ),
                      }));
                    }}
                    className="w-full rounded border border-border-subtle bg-brand-white px-2.5 py-1.5 text-sm text-brand-navy"
                  />
                  <MediaPickerField
                    label={`Slide ${idx + 1} Image`}
                    value={slide.image || null}
                    mediaLibrary={mediaLibrary}
                    csrfToken={csrfToken}
                    onChange={(image) =>
                      updateCurrent((p) => ({
                        ...p,
                        heroSlides: p.heroSlides.map((s, i) => (i === idx ? { ...s, image } : s)),
                      }))
                    }
                    onMediaUploaded={(asset) => setMediaLibrary((prev) => [asset, ...prev])}
                  />
                </div>
              ))}
            </div>

            <div className="space-y-3 rounded-[6px] border border-border-subtle p-4">
              <h2 className="text-sm font-bold text-brand-navy">Company Overview & Benefits Headings</h2>
              <input
                type="text"
                placeholder="Company overview heading"
                value={current.companyOverview?.heading || ""}
                onChange={(event) => {
                  const val = event.target.value;
                  updateCurrent((p) => ({
                    ...p,
                    companyOverview: { ...(p.companyOverview || {}), heading: val },
                  }));
                }}
                className="w-full rounded border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
              />
              <textarea
                rows={3}
                placeholder="Company overview body"
                value={current.companyOverview?.body || ""}
                onChange={(event) => {
                  const val = event.target.value;
                  updateCurrent((p) => ({
                    ...p,
                    companyOverview: { ...(p.companyOverview || {}), body: val },
                  }));
                }}
                className="w-full rounded border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
              />
              <input
                type="text"
                placeholder="Featured blog slugs (comma-separated)"
                value={(current.blogPreview?.postSlugs || []).join(", ")}
                onChange={(event) => {
                  const slugs = event.target.value
                    .split(",")
                    .map((s) => s.trim().toLowerCase())
                    .filter(Boolean);
                  updateCurrent((p) => ({
                    ...p,
                    blogPreview: { ...(p.blogPreview || {}), postSlugs: slugs },
                  }));
                }}
                className="w-full rounded border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
              />
            </div>
          </div>
        )}

        {activeKey === "aboutus" && (
          <div className="space-y-4">
            <div className="space-y-3 rounded-[6px] border border-border-subtle p-4">
              <h2 className="text-sm font-bold text-brand-navy">About Intro</h2>
              <input
                type="text"
                placeholder="Intro eyebrow"
                value={current.intro?.eyebrow || ""}
                onChange={(event) => {
                  const val = event.target.value;
                  updateCurrent((p) => ({ ...p, intro: { ...(p.intro || {}), eyebrow: val } }));
                }}
                className="w-full rounded border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
              />
              <input
                id="about-intro-heading-input"
                type="text"
                placeholder="Intro heading"
                value={current.intro?.heading || ""}
                onChange={(event) => {
                  const val = event.target.value;
                  updateCurrent((p) => ({ ...p, intro: { ...(p.intro || {}), heading: val } }));
                }}
                className="w-full rounded border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
              />
              <textarea
                rows={4}
                placeholder="Intro paragraphs (one per line)"
                value={(current.intro?.paragraphs || []).join("\n")}
                onChange={(event) => {
                  const paragraphs = event.target.value
                    .split("\n")
                    .map((line) => line.trim())
                    .filter(Boolean);
                  updateCurrent((p) => ({
                    ...p,
                    intro: { ...(p.intro || {}), paragraphs },
                  }));
                }}
                className="w-full rounded border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
              />
              <MediaPickerField
                label="About Intro Image"
                value={current.intro?.image || null}
                mediaLibrary={mediaLibrary}
                csrfToken={csrfToken}
                onChange={(image) =>
                  updateCurrent((p) => ({ ...p, intro: { ...(p.intro || {}), image } }))
                }
                onMediaUploaded={(asset) => setMediaLibrary((prev) => [asset, ...prev])}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 rounded-[6px] border border-border-subtle p-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-navy">
                  Vision Description
                </label>
                <textarea
                  rows={3}
                  value={current.roadmap?.vision?.description || ""}
                  onChange={(event) => {
                    const val = event.target.value;
                    updateCurrent((p) => ({
                      ...p,
                      roadmap: {
                        ...(p.roadmap || {}),
                        vision: { ...(p.roadmap?.vision || { title: "Vision" }), description: val },
                      },
                    }));
                  }}
                  className="w-full rounded border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-navy">
                  Mission Description
                </label>
                <textarea
                  rows={3}
                  value={current.roadmap?.mission?.description || ""}
                  onChange={(event) => {
                    const val = event.target.value;
                    updateCurrent((p) => ({
                      ...p,
                      roadmap: {
                        ...(p.roadmap || {}),
                        mission: { ...(p.roadmap?.mission || { title: "Mission" }), description: val },
                      },
                    }));
                  }}
                  className="w-full rounded border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
                />
              </div>
            </div>
          </div>
        )}

        {(activeKey === "blogs" || activeKey === "contactus") && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-navy">
                Eyebrow
              </label>
              <input
                type="text"
                value={current.eyebrow || ""}
                onChange={(event) => updateCurrent((p) => ({ ...p, eyebrow: event.target.value }))}
                className="w-full rounded border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-navy">
                Heading
              </label>
              <input
                type="text"
                value={current.heading || ""}
                onChange={(event) => updateCurrent((p) => ({ ...p, heading: event.target.value }))}
                className="w-full rounded border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2 pt-2">
          <button
            type="button"
            data-testid="page-save-draft"
            disabled={busy}
            onClick={() => handleSave("draft")}
            className="rounded-[4px] border border-brand-navy bg-brand-white px-4 py-2 text-xs font-semibold uppercase tracking-wider text-brand-navy hover:bg-brand-blush"
          >
            Save Draft
          </button>
          <button
            type="button"
            data-testid="page-publish"
            disabled={busy}
            onClick={() => handleSave("published")}
            className="rounded-[4px] bg-brand-red px-4 py-2 text-xs font-semibold uppercase tracking-wider text-brand-white hover:bg-brand-red-hover"
          >
            Publish
          </button>
        </div>
      </section>
    </div>
  );
}
