"use client";

import { useState } from "react";
import { adminApiRequest } from "@/lib/api/admin-client";
import { AdminSubNav } from "./AdminSubNav";
import { useAdminToast } from "./AdminToastProvider";

function createDefaultSettings(existing) {
  if (existing) {
    return {
      brandName: existing.brandName || "Brixton Power Pvt Ltd",
      homeHeaderMode: existing.homeHeaderMode || "minimal",
      logos: existing.logos || {
        light: { src: "/media/brand/1.svg", alt: "Brixton Power Pvt Ltd", width: 175, height: 52 },
        dark: { src: "/media/brand/2.svg", alt: "Brixton Power Pvt Ltd", width: 156, height: 47 },
      },
      contact: {
        email: existing.contact?.email || "",
        phone: existing.contact?.phone || "",
        address: existing.contact?.address || "",
        whatsappNumber: existing.contact?.whatsappNumber || "",
      },
      socials: Array.isArray(existing.socials) ? existing.socials : [],
      navigation: Array.isArray(existing.navigation) ? existing.navigation : [],
      footer: {
        brandName: existing.footer?.brandName || "Brixton Power Pvt Ltd",
        aboutText: existing.footer?.aboutText || "",
        quickLinks: Array.isArray(existing.footer?.quickLinks) ? existing.footer.quickLinks : [],
        links: Array.isArray(existing.footer?.links) ? existing.footer.links : [],
        categoryOrder: Array.isArray(existing.footer?.categoryOrder)
          ? existing.footer.categoryOrder
          : [],
        copyright: existing.footer?.copyright || "Brixton Power Pvt Ltd",
        contactStrip: existing.footer?.contactStrip || {
          heading: "Get in touch with Brixton Power Pvt Ltd",
          ctaLabel: "Contact Us",
          ctaHref: "/contactus/",
        },
      },
      status: existing.status || "draft",
      version: existing.version ?? null,
    };
  }
  return {
    brandName: "Brixton Power Pvt Ltd",
    homeHeaderMode: "minimal",
    logos: {
      light: { src: "/media/brand/1.svg", alt: "Brixton Power Pvt Ltd", width: 175, height: 52 },
      dark: { src: "/media/brand/2.svg", alt: "Brixton Power Pvt Ltd", width: 156, height: 47 },
    },
    contact: { email: "", phone: "", address: "", whatsappNumber: "" },
    socials: [],
    navigation: [
      { label: "Home", href: "/" },
      { label: "About Us", href: "/aboutus/" },
      { label: "Products", href: "/products/", hasMenu: true },
      { label: "Blogs", href: "/blogs/" },
      { label: "Contact Us", href: "/contactus/" },
    ],
    footer: {
      brandName: "Brixton Power Pvt Ltd",
      aboutText: "",
      quickLinks: [
        { label: "Home", href: "/" },
        { label: "About Us", href: "/aboutus/" },
        { label: "Products", href: "/products/" },
        { label: "Blogs", href: "/blogs/" },
        { label: "Contact Us", href: "/contactus/" },
      ],
      links: [],
      categoryOrder: [],
      copyright: "Brixton Power Pvt Ltd",
      contactStrip: {
        heading: "Get in touch with Brixton Power Pvt Ltd",
        ctaLabel: "Contact Us",
        ctaHref: "/contactus/",
      },
    },
    status: "draft",
    version: null,
  };
}

export function SettingsManager({ session, initialSettings = null }) {
  const toast = useAdminToast();
  const [form, setForm] = useState(createDefaultSettings(initialSettings));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const csrfToken = session?.csrfToken || "";

  async function handleSave(targetStatus) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await adminApiRequest("/api/v1/admin/settings/", {
        method: "PATCH",
        csrfToken,
        body: {
          expectedVersion: form.version,
          brandName: form.brandName,
          homeHeaderMode: form.homeHeaderMode,
          logos: form.logos,
          contact: form.contact,
          socials: form.socials,
          navigation: form.navigation,
          footer: form.footer,
          status: targetStatus,
        },
      });
      if (!res.ok) {
        const msg = res.message || "Unable to save settings.";
        setError(msg);
        toast.error(msg);
        return;
      }
      setForm(createDefaultSettings(res.data));
      const successMsg = `Saved site settings (${res.data.status}) successfully.`;
      setNotice(successMsg);
      toast.success(successMsg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div data-testid="admin-settings-manager" className="space-y-6">
      <AdminSubNav permissions={session?.user?.permissions || []} />

      <div>
        <h1 className="text-2xl font-bold text-brand-navy">Site & Contact Settings</h1>
        <p className="mt-1 text-sm text-brand-gray">
          Configure company contact details, social links, navigation, and footer.
        </p>
      </div>

      {error && (
        <div role="alert" data-testid="settings-error-banner" className="rounded-[6px] border border-brand-red/40 bg-brand-white px-4 py-3 text-sm font-medium text-brand-red">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" data-testid="settings-success-banner" className="rounded-[6px] border border-brand-navy/20 bg-brand-white px-4 py-3 text-sm font-medium text-brand-navy">
          {notice}
        </div>
      )}

      <section className="space-y-5 rounded-[8px] border border-border-subtle bg-brand-white p-6 shadow-sm">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="settings-brand" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-navy">
              Brand Name
            </label>
            <input
              id="settings-brand"
              type="text"
              value={form.brandName}
              onChange={(event) => setForm((p) => ({ ...p, brandName: event.target.value }))}
              className="w-full rounded border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
            />
          </div>
          <div>
            <label htmlFor="settings-header-mode" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-navy">
              Home Header Mode
            </label>
            <select
              id="settings-header-mode"
              value={form.homeHeaderMode}
              onChange={(event) => setForm((p) => ({ ...p, homeHeaderMode: event.target.value }))}
              className="w-full rounded border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
            >
              <option value="minimal">Minimal</option>
              <option value="full">Full</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 rounded-[6px] border border-border-subtle p-4 sm:grid-cols-2">
          <div>
            <label htmlFor="settings-email" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-navy">
              Contact Email
            </label>
            <input
              id="settings-email"
              type="email"
              value={form.contact.email}
              onChange={(event) =>
                setForm((p) => ({ ...p, contact: { ...p.contact, email: event.target.value } }))
              }
              className="w-full rounded border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
            />
          </div>
          <div>
            <label htmlFor="settings-phone" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-navy">
              Contact Phone
            </label>
            <input
              id="settings-phone"
              type="text"
              value={form.contact.phone}
              onChange={(event) =>
                setForm((p) => ({ ...p, contact: { ...p.contact, phone: event.target.value } }))
              }
              className="w-full rounded border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
            />
          </div>
          <div>
            <label htmlFor="settings-whatsapp" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-navy">
              WhatsApp Number
            </label>
            <input
              id="settings-whatsapp"
              type="text"
              value={form.contact.whatsappNumber}
              onChange={(event) =>
                setForm((p) => ({
                  ...p,
                  contact: { ...p.contact, whatsappNumber: event.target.value },
                }))
              }
              className="w-full rounded border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
            />
          </div>
          <div>
            <label htmlFor="settings-address" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-navy">
              Office Address
            </label>
            <input
              id="settings-address"
              type="text"
              value={form.contact.address}
              onChange={(event) =>
                setForm((p) => ({ ...p, contact: { ...p.contact, address: event.target.value } }))
              }
              className="w-full rounded border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
            />
          </div>
        </div>

        <div className="space-y-2 rounded-[6px] border border-border-subtle p-4">
          <h2 className="text-sm font-bold text-brand-navy">Public Navigation</h2>
          {form.navigation.map((item, idx) => (
            <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Label"
                value={item.label}
                onChange={(event) => {
                  const val = event.target.value;
                  setForm((p) => ({
                    ...p,
                    navigation: p.navigation.map((n, i) => (i === idx ? { ...n, label: val } : n)),
                  }));
                }}
                className="rounded border border-border-subtle bg-brand-blush px-3 py-1.5 text-sm text-brand-navy"
              />
              <input
                type="text"
                placeholder="Path (/products/)"
                value={item.href}
                onChange={(event) => {
                  const val = event.target.value;
                  setForm((p) => ({
                    ...p,
                    navigation: p.navigation.map((n, i) => (i === idx ? { ...n, href: val } : n)),
                  }));
                }}
                className="rounded border border-border-subtle bg-brand-blush px-3 py-1.5 text-sm text-brand-navy"
              />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 rounded-[6px] border border-border-subtle p-4 sm:grid-cols-2">
          <div>
            <label htmlFor="settings-strip-heading" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-navy">
              Footer Contact Strip Heading
            </label>
            <input
              id="settings-strip-heading"
              type="text"
              value={form.footer.contactStrip?.heading || ""}
              onChange={(event) =>
                setForm((p) => ({
                  ...p,
                  footer: {
                    ...p.footer,
                    contactStrip: {
                      ...(p.footer.contactStrip || { ctaLabel: "Contact Us", ctaHref: "/contactus/" }),
                      heading: event.target.value,
                    },
                  },
                }))
              }
              className="w-full rounded border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
            />
          </div>
          <div>
            <label htmlFor="settings-copyright" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-navy">
              Footer Copyright
            </label>
            <input
              id="settings-copyright"
              type="text"
              value={form.footer.copyright || ""}
              onChange={(event) =>
                setForm((p) => ({
                  ...p,
                  footer: { ...p.footer, copyright: event.target.value },
                }))
              }
              className="w-full rounded border border-border-subtle bg-brand-blush px-3 py-2 text-sm text-brand-navy"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          <button
            type="button"
            data-testid="settings-save-draft"
            disabled={busy}
            onClick={() => handleSave("draft")}
            className="rounded-[4px] border border-brand-navy bg-brand-white px-4 py-2 text-xs font-semibold uppercase tracking-wider text-brand-navy hover:bg-brand-blush"
          >
            Save Draft
          </button>
          <button
            type="button"
            data-testid="settings-publish"
            disabled={busy}
            onClick={() => handleSave("published")}
            className="rounded-[4px] bg-brand-red px-4 py-2 text-xs font-semibold uppercase tracking-wider text-brand-white hover:bg-brand-red-hover"
          >
            Publish Settings
          </button>
        </div>
      </section>
    </div>
  );
}
