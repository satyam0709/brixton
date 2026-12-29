const BASE_PAGE_KEYS = ["key", "title", "sections", "seo", "status"];

const PAGE_SPECIFIC_KEYS = {
  home: [
    "heroSlides",
    "featuredCategories",
    "companyOverview",
    "benefits",
    "industries",
    "blogPreview",
  ],
  aboutus: [
    "intro",
    "roadmap",
    "coreValues",
    "recognition",
    "legacy",
    "benefits",
    "teamApproved",
  ],
  contactus: ["eyebrow", "heading", "mapEmbedUrl"],
  blogs: ["eyebrow", "heading"],
};

export function projectPublicImage(image) {
  if (!image || typeof image !== "object") {
    return null;
  }
  return {
    src: image.src,
    alt: image.alt,
    width: image.width,
    height: image.height,
  };
}

export function projectPublicSettings(settings) {
  if (!settings || typeof settings !== "object") {
    return null;
  }
  const contact = settings.contact || {};
  const footer = settings.footer || {};
  return {
    brandName: settings.brandName,
    logos: {
      light: projectPublicImage(settings.logos?.light),
      dark: projectPublicImage(settings.logos?.dark),
    },
    homeHeaderMode: settings.homeHeaderMode || "minimal",
    contact: {
      email: contact.email,
      emailHref: contact.emailHref,
      phone: contact.phone,
      phoneHref: contact.phoneHref,
      address: contact.address,
      whatsappNumber: contact.whatsappNumber,
      whatsappHref: contact.whatsappHref,
    },
    socials: Array.isArray(settings.socials)
      ? settings.socials.map((item) => ({
          id: item.id,
          label: item.label,
          href: item.href ?? null,
        }))
      : [],
    navigation: Array.isArray(settings.navigation)
      ? settings.navigation.map((item) => ({
          label: item.label,
          href: item.href,
          ...(item.hasMenu ? { hasMenu: true } : {}),
        }))
      : [],
    footer: {
      brandName: footer.brandName,
      aboutText: footer.aboutText,
      quickLinks: Array.isArray(footer.quickLinks)
        ? footer.quickLinks.map((item) => ({ label: item.label, href: item.href }))
        : [],
      links: Array.isArray(footer.links)
        ? footer.links.map((item) => ({ label: item.label, href: item.href }))
        : [],
      categoryOrder: Array.isArray(footer.categoryOrder)
        ? [...footer.categoryOrder]
        : [],
      copyright: footer.copyright,
      contactStrip: footer.contactStrip
        ? {
            heading: footer.contactStrip.heading,
            ctaLabel: footer.contactStrip.ctaLabel,
            ctaHref: footer.contactStrip.ctaHref,
          }
        : null,
    },
    status: settings.status,
  };
}

export function projectPublicPage(page) {
  if (!page || typeof page !== "object") {
    return null;
  }
  const extraKeys = PAGE_SPECIFIC_KEYS[page.key] || [];
  const allowedKeys = [...BASE_PAGE_KEYS, ...extraKeys];
  const projected = {};
  for (const key of allowedKeys) {
    if (key in page) {
      projected[key] = page[key];
    }
  }
  return projected;
}

export function projectPublicCategory(category, productCount) {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    legacyPath: category.legacyPath,
    sortOrder: category.sortOrder,
    image: projectPublicImage(category.image),
    productCount,
    status: category.status,
  };
}

export function projectPublicProductSummary(product) {
  return {
    id: product.id,
    slug: product.slug,
    legacyPath: product.legacyPath,
    categorySlug: product.categorySlug,
    name: product.name,
    sortOrder: product.sortOrder,
    thumbnail: projectPublicImage(product.thumbnail),
    featuredImage: projectPublicImage(product.featuredImage),
    provisionalName: Boolean(product.provisionalName),
    detailStatus: product.detailStatus,
    imageStatus: product.imageStatus,
    status: product.status,
    seo: product.seo || {},
  };
}

export function projectPublicProductDetail(product) {
  return {
    id: product.id,
    slug: product.slug,
    legacyPath: product.legacyPath,
    categorySlug: product.categorySlug,
    name: product.name,
    sortOrder: product.sortOrder,
    thumbnail: projectPublicImage(product.thumbnail),
    featuredImage: projectPublicImage(product.featuredImage),
    overview: product.overview || "",
    types: Array.isArray(product.types)
      ? product.types.map((item) => ({
          name: item.name,
          description: item.description,
          image: projectPublicImage(item.image),
        }))
      : [],
    sections: Array.isArray(product.sections)
      ? product.sections.map((section) => {
          const projectedSection = { heading: section.heading };
          if (Array.isArray(section.items)) {
            projectedSection.items = [...section.items];
          }
          if (Array.isArray(section.paragraphs)) {
            projectedSection.paragraphs = [...section.paragraphs];
          }
          return projectedSection;
        })
      : [],
    provisionalName: Boolean(product.provisionalName),
    detailStatus: product.detailStatus,
    imageStatus: product.imageStatus,
    status: product.status,
    seo: product.seo || {},
  };
}

export function projectPublicPostSummary(post) {
  return {
    id: post.id,
    title: post.title,
    slug: post.slug,
    legacyPath: post.legacyPath,
    cover: projectPublicImage(post.cover),
    excerpt: post.excerpt || "",
    publishedAt: post.publishedAt ?? null,
    status: post.status,
    seo: post.seo || {},
  };
}

export function projectPublicPostDetail(post) {
  return {
    id: post.id,
    title: post.title,
    slug: post.slug,
    legacyPath: post.legacyPath,
    cover: projectPublicImage(post.cover),
    excerpt: post.excerpt || "",
    bodyBlocks: Array.isArray(post.bodyBlocks)
      ? post.bodyBlocks.map((block) => ({
          tag: block.tag,
          text: block.text,
        }))
      : [],
    publishedAt: post.publishedAt ?? null,
    status: post.status,
    seo: post.seo || {},
  };
}

export function projectPublicTeamMember(member) {
  return {
    id: member.id,
    slug: member.slug,
    legacyPath: member.legacyPath,
    name: member.name,
    role: member.role || "",
    bio: member.bio || "",
    photo: projectPublicImage(member.photo),
    sortOrder: member.sortOrder ?? 1,
    status: member.status,
    seo: member.seo || {},
  };
}
