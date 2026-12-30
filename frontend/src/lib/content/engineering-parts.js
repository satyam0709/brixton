export const ENGINEERING_PARTS_SLUG = "enginerring-parts";

export const ENGINEERING_PARTS_CATEGORY = {
  id: "cat-enginerring-parts",
  slug: ENGINEERING_PARTS_SLUG,
  name: "Engineering Parts",
  legacyPath: "/product-category/enginerring-parts/",
  sortOrder: 9,
  image: null,
  productCount: 0,
};

export const PRODUCTS_MENU_CATEGORY_ORDER = [
  "brass-electric-parts",
  "sanitary-parts",
  "fasteners-nuts",
  "gas-parts",
  "enginerring-parts",
  "brass-auto-parts",
  "brass-hardware-parts",
  "bolts",
  "agro-parts",
];

export const SIDEBAR_CATEGORY_ORDER = [
  "brass-electric-parts",
  "brass-auto-parts",
  "sanitary-parts",
  "brass-hardware-parts",
  "fasteners-nuts",
  "bolts",
  "gas-parts",
  "agro-parts",
  "enginerring-parts",
];

export const ENGINEERING_PARTS_CONTENT = {
  heading: "Engineering Parts",
  introParts: {
    prefix: "At ",
    company: "Brixton Power Pvt. Ltd.",
    middle: ", our ",
    product: "Engineering Parts",
    suffix:
      " are precision-manufactured components designed to meet the exacting requirements of industrial, mechanical, electrical, and automotive applications. Produced using high-quality raw materials and advanced machining processes, these parts deliver excellent strength, dimensional accuracy, and long-term reliability. They are suitable for both standard applications and specialized engineering assemblies.",
  },
  technicalFeatures: [
    "Material: Brass, Mild Steel, Stainless Steel, Aluminum, or as per customer requirement",
    "Manufacturing Process: CNC Machining, Turning, Milling, Forging, Casting",
    "Dimensional Accuracy: High precision with tight tolerances",
    "Mechanical Strength: Designed for load-bearing and high-performance applications",
    "Surface Finish Options: Natural, Nickel Plated, Zinc Plated, Chrome Plated, or Custom Finish",
  ],
  applications: [
    "Industrial machinery and equipment",
    "Automotive and engineering assemblies",
    "Electrical and mechanical systems",
    "Construction, fabrication, and infrastructure projects",
  ],
  whyChooseUs: [
    "Precision manufacturing with consistent quality output",
    "Capability to produce standard as well as complex custom parts",
    "Competitive pricing with dependable delivery schedules",
    "Strict quality inspection at every production stage",
  ],
  complianceParagraphs: [
    "We offer complete customization of engineering parts based on customer drawings, samples, or technical specifications. Customization options include material selection, size, shape, tolerance, surface finish, and packaging. Our experienced engineering team ensures that each component meets functional, dimensional, and performance requirements specific to its application.",
    "All engineering parts are manufactured in compliance with national and international standards such as IS, ASTM, DIN, and BS. Stringent quality control procedures are followed throughout the manufacturing process, including raw material testing, in-process inspection, and final quality checks. Compliance with environmental and safety regulations, including RoHS where required, can be provided on request, making our engineering parts suitable for both domestic and global markets.",
  ],
};

function normalizeCategoryLabel(category) {
  if (
    category &&
    category.slug === ENGINEERING_PARTS_SLUG &&
    typeof category.name === "string" &&
    category.name.trim().toLowerCase() === "enginerring parts"
  ) {
    return { ...category, name: "Engineering Parts" };
  }
  return category;
}

export function withEngineeringCategory(categories = []) {
  const list = Array.isArray(categories)
    ? categories.map(normalizeCategoryLabel)
    : [];
  const hasEngineering = list.some(
    (category) =>
      category?.slug === ENGINEERING_PARTS_SLUG ||
      category?.slug === "engineering-parts"
  );
  if (hasEngineering) {
    return list;
  }
  return [...list, ENGINEERING_PARTS_CATEGORY];
}

export function orderCategoriesBySlugs(categories = [], slugOrder = []) {
  const bySlug = new Map();
  const extras = [];
  const orderSet = new Set(slugOrder);

  for (const category of categories) {
    if (!category?.slug) {
      continue;
    }
    if (orderSet.has(category.slug)) {
      bySlug.set(category.slug, category);
    } else {
      extras.push(category);
    }
  }

  const ordered = [];
  for (const slug of slugOrder) {
    const match = bySlug.get(slug);
    if (match) {
      ordered.push(match);
    }
  }

  return [...ordered, ...extras];
}
