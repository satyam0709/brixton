import { SiteShell } from "@/components/layout/SiteShell";
import { getCategories, getProducts, getSettings } from "@/lib/content";

export const dynamic = "force-dynamic";

const EMPTY_DEPLOYMENT_SETTINGS = {
  brandName: "Brixton Power Pvt Ltd",
  homeHeaderMode: "full",
  logos: {
    light: { src: "/media/brand/1.svg", alt: "Brixton Power Pvt Ltd" },
    dark: { src: "/media/brand/2.svg", alt: "Brixton Power Pvt Ltd" },
  },
  navigation: [
    { label: "Home", href: "/" },
    { label: "About Us", href: "/aboutus/" },
    { label: "Products", href: "/products/", hasMenu: true },
    { label: "Blogs", href: "/blogs/" },
    { label: "Contact Us", href: "/contactus/" },
  ],
  contact: {
    email: "",
    emailHref: "",
    phone: "",
    phoneHref: "",
    address: "",
    whatsappHref: "",
  },
  socials: [],
  footer: {
    aboutText: "",
    quickLinks: [
      { label: "Home", href: "/" },
      { label: "About Us", href: "/aboutus/" },
      { label: "Products", href: "/products/" },
      { label: "Blogs", href: "/blogs/" },
      { label: "Contact Us", href: "/contactus/" },
    ],
    categoryOrder: [],
    copyright: "Brixton Power Pvt Ltd",
    contactStrip: {
      heading: "Get in touch with Brixton Power Pvt Ltd",
      ctaLabel: "Contact Us",
      ctaHref: "/contactus/",
    },
  },
};

export default async function SiteLayout({ children }) {
  const [settingsRes, categoriesRes, productsRes] = await Promise.all([
    getSettings(),
    getCategories(),
    getProducts({ page: 1, limit: 100 }),
  ]);
  const settings = settingsRes?.data || EMPTY_DEPLOYMENT_SETTINGS;
  const categories = categoriesRes?.data || [];
  const products = (productsRes?.data || []).map((product) => ({
    id: product.id,
    name: product.name,
    categorySlug: product.categorySlug,
    legacyPath: product.legacyPath,
  }));

  return (
    <SiteShell settings={settings} categories={categories} products={products}>
      {children}
    </SiteShell>
  );
}
