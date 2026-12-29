import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCsv, stringifyCsv } from "../src/lib/content/csv.js";
import { parseProductBlocks } from "../src/lib/content/parse-product-blocks.js";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(scriptDir, "..");
const repoRoot = path.resolve(frontendRoot, "..");
const kitRoot =
  process.env.BRIXTON_KIT_DIR ||
  path.resolve(repoRoot, "..", "Brixton-Build-Kit", "BrixtonPower");

const fixturesDir = path.join(kitRoot, "fixtures");
const referenceDir = path.join(kitRoot, "reference");
const recoveredDir = path.join(referenceDir, "Recovered");

const publicMediaRoot = path.join(frontendRoot, "public", "media");
const generatedDir = path.join(frontendRoot, "src", "lib", "content", "generated");
const artifactsDir = path.join(repoRoot, "artifacts", "phase-02");

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function ensureCleanDir(dirPath) {
  fs.rmSync(dirPath, { recursive: true, force: true });
  fs.mkdirSync(dirPath, { recursive: true });
}

function buildRecoveredLookup(imagesRows) {
  const dimensionsByRecoveredPath = new Map();
  for (const row of imagesRows) {
    const recoveredPath = (row["Recovered path"] || "").trim();
    const width = Number(row.Width);
    const height = Number(row.Height);
    if (
      recoveredPath &&
      Number.isInteger(width) &&
      width > 0 &&
      Number.isInteger(height) &&
      height > 0 &&
      !dimensionsByRecoveredPath.has(recoveredPath)
    ) {
      dimensionsByRecoveredPath.set(recoveredPath, {
        width,
        height,
        format: (row.Status || "").trim() || null,
      });
    }
  }
  return dimensionsByRecoveredPath;
}

function resolveReviewedAsset({
  recoveredRef,
  folder,
  alt,
  ownerId,
  ownerType,
  imageStatus,
  exactRecoveredFiles,
  dimensionsByRecoveredPath,
}) {
  const normalizedRef = String(recoveredRef || "").replaceAll("\\", "/").trim();
  if (!normalizedRef.startsWith("Recovered/")) {
    throw new Error(`Unexpected recovered asset path for ${ownerId}: ${normalizedRef}`);
  }

  const fileName = normalizedRef.slice("Recovered/".length);
  if (fileName.includes("/")) {
    throw new Error(`Nested recovered asset path not expected for ${ownerId}: ${normalizedRef}`);
  }

  if (!exactRecoveredFiles.has(fileName)) {
    throw new Error(
      `Case-sensitive file match failed in Recovered/ for ${ownerId}: ${fileName}`
    );
  }

  const dimensions = dimensionsByRecoveredPath.get(normalizedRef);
  if (!dimensions) {
    throw new Error(`Missing positive dimensions in Images.csv for ${normalizedRef}`);
  }

  const sourcePath = path.join(recoveredDir, fileName);
  const destinationDir = path.join(publicMediaRoot, folder);
  const destinationPath = path.join(destinationDir, fileName);
  const stats = fs.statSync(sourcePath);
  if (!stats.isFile() || stats.size <= 0) {
    throw new Error(`Source image file is missing or empty: ${fileName}`);
  }

  fs.mkdirSync(destinationDir, { recursive: true });
  fs.copyFileSync(sourcePath, destinationPath);

  const src = `/media/${folder}/${fileName}`;
  return {
    image: {
      src,
      alt,
      width: dimensions.width,
      height: dimensions.height,
    },
    manifestEntry: {
      ownerType,
      ownerId,
      fileName,
      folder,
      src,
      alt,
      width: dimensions.width,
      height: dimensions.height,
      format: dimensions.format,
      sizeBytes: stats.size,
      imageStatus,
      caseExactMatch: true,
    },
  };
}

function buildPostRecord(slug, index, titleFromIndex, rawBlocks) {
  const blocks = Array.isArray(rawBlocks) ? rawBlocks : [];
  let title = titleFromIndex;
  const bodyBlocks = [];

  for (let blockIndex = 0; blockIndex < blocks.length; blockIndex += 1) {
    const tag = String(blocks[blockIndex]?.tag || "").trim().toLowerCase();
    const text = String(blocks[blockIndex]?.text || "").trim();
    if (!text) {
      continue;
    }
    if (blockIndex === 0 && tag === "h2") {
      title = text;
      continue;
    }
    if (tag === "h2" && /^recent posts$/i.test(text)) {
      continue;
    }
    bodyBlocks.push({ tag, text });
  }

  const firstParagraph = bodyBlocks.find((block) => block.tag === "p")?.text || "";
  const excerpt = firstParagraph.replace(/^Introduction:\s*/i, "").slice(0, 220);

  return {
    id: `post-${String(index + 1).padStart(2, "0")}`,
    title,
    slug,
    legacyPath: `/${slug}/`,
    cover: null,
    excerpt,
    bodyBlocks,
    publishedAt: null,
    status: "draft",
    seo: {
      title: `${title} | Brixton Power`,
      description: excerpt.slice(0, 160),
    },
  };
}

function buildReconciliationRows({ products, productMetaById, pagesRows }) {
  const rows = [];

  for (const pageRow of pagesRows) {
    if ((pageRow["In grid"] || "").trim() === "Yes") {
      continue;
    }
    const route = (pageRow.Route || "").trim();
    const htmlStatus = (pageRow.HTML || "").trim() || "Unknown";
    const title = (pageRow.Title || "").trim();
    const flags = ["non-grid-legacy-route"];

    if (htmlStatus === "Empty") {
      flags.push("empty-html");
    } else if (htmlStatus === "Redirect") {
      flags.push("legacy-redirect");
    }
    if (/enginerring|brass-pecised|proudcts/i.test(route)) {
      flags.push("legacy-path-typo");
    }
    if ((pageRow["Local page links to missing or empty files"] || "").trim()) {
      flags.push("has-broken-local-links");
    }
    if ((pageRow["Image references without a match except logos"] || "").trim()) {
      flags.push("unmatched-image-references");
    }

    rows.push({
      record_type: "non-grid-route",
      route_or_id: route,
      name: title,
      in_grid: "No",
      html_status: htmlStatus,
      image_status: "Not mapped",
      provisional_name: "false",
      approved_status: "unapproved-not-added",
      flags: flags.join("|"),
      recommended_action: "Confirm retention, redirect, or archive before release",
    });
  }

  for (const product of products) {
    const meta = productMetaById.get(product.id);
    const flags = [];
    if (product.provisionalName) {
      flags.push("provisional-name");
    }
    if (product.detailStatus === "Empty") {
      flags.push("missing-detail-html");
    }
    if (product.imageStatus === "Missing") {
      flags.push("missing-image");
    } else if (product.imageStatus === "No image tag") {
      flags.push("no-image-tag");
    } else if (product.imageStatus === "Thumbnail only") {
      flags.push("thumbnail-only");
    }
    if (/terminsal/i.test(product.name) || /terminsal/i.test(product.slug)) {
      flags.push("spelling-review");
    }
    if (
      product.categorySlug === "brass-auto-parts" &&
      /electric terminals/i.test(product.name)
    ) {
      flags.push("category-review");
    }
    if (meta?.structuralNotes.includes("missing-common-types-heading")) {
      flags.push("rivets-missing-types-heading");
    }

    rows.push({
      record_type: "grid-product",
      route_or_id: product.id,
      name: product.name,
      in_grid: "Yes",
      html_status: product.detailStatus,
      image_status: product.imageStatus,
      provisional_name: String(product.provisionalName),
      approved_status: "draft-unapproved",
      flags: flags.join("|") || "none",
      recommended_action:
        flags.length > 0
          ? `Review ${product.legacyPath} before publishing`
          : "Approve copy and media before publishing",
    });
  }

  return rows;
}

function main() {
  const rawCategories = readJson(path.join(fixturesDir, "categories.json"));
  const rawHero = readJson(path.join(fixturesDir, "hero.json"));
  const rawPages = readJson(path.join(fixturesDir, "pages.json"));
  const rawProducts = readJson(path.join(fixturesDir, "products.json"));

  const gridRows = parseCsv(fs.readFileSync(path.join(referenceDir, "Grid.csv"), "utf8"));
  const imagesRows = parseCsv(fs.readFileSync(path.join(referenceDir, "Images.csv"), "utf8"));
  const pagesRows = parseCsv(fs.readFileSync(path.join(referenceDir, "Pages.csv"), "utf8"));

  const exactRecoveredFiles = new Set(fs.readdirSync(recoveredDir));
  const dimensionsByRecoveredPath = buildRecoveredLookup(imagesRows);
  const gridByRoute = new Map(
    gridRows.map((row) => [(row.Route || "").trim(), row])
  );

  ensureCleanDir(path.join(publicMediaRoot, "brand"));
  ensureCleanDir(path.join(publicMediaRoot, "home"));
  ensureCleanDir(path.join(publicMediaRoot, "products"));
  ensureCleanDir(path.join(publicMediaRoot, "industries"));
  ensureCleanDir(path.join(publicMediaRoot, "blog"));
  ensureCleanDir(path.join(publicMediaRoot, "about"));

  const brandAssetNames = ["1.svg", "2.svg"];
  const brandAssets = brandAssetNames.map((fileName) => {
    if (!exactRecoveredFiles.has(fileName)) {
      throw new Error(`Case-sensitive brand asset missing in Recovered/: ${fileName}`);
    }
    const sourcePath = path.join(recoveredDir, fileName);
    const stats = fs.statSync(sourcePath);
    if (!stats.isFile() || stats.size <= 0) {
      throw new Error(`Brand asset is missing or empty: ${fileName}`);
    }
    const destinationPath = path.join(publicMediaRoot, "brand", fileName);
    fs.copyFileSync(sourcePath, destinationPath);
    return {
      fileName,
      src: `/media/brand/${fileName}`,
      width: 1000,
      height: 300,
      sizeBytes: stats.size,
      caseExactMatch: true,
    };
  });

  const manifestAssets = [];

  const heroSlides = rawHero.map((slide, index) => {
    const resolved = resolveReviewedAsset({
      recoveredRef: slide.image,
      folder: "home",
      alt: slide.title,
      ownerId: `hero-${String(index + 1).padStart(2, "0")}`,
      ownerType: "hero",
      imageStatus: "Reviewed hero slide",
      exactRecoveredFiles,
      dimensionsByRecoveredPath,
    });
    manifestAssets.push(resolved.manifestEntry);
    return {
      id: `hero-${String(index + 1).padStart(2, "0")}`,
      title: slide.title,
      description: slide.description,
      image: resolved.image,
      primaryHref: slide.primary,
      secondaryHref: slide.secondary,
      sortOrder: index + 1,
    };
  });

  const sortedRawProducts = [...rawProducts].sort((a, b) => a.sortOrder - b.sortOrder);
  const productMetaById = new Map();
  const structuralVariants = [];
  const productsWithUnmatchedBlocks = [];
  let totalUnmatchedBlocks = 0;

  const products = sortedRawProducts.map((rawProduct) => {
    const gridRow = gridByRoute.get(rawProduct.legacyPath);
    if (!gridRow) {
      throw new Error(`Missing Grid.csv row for ${rawProduct.legacyPath}`);
    }

    let thumbnail = null;
    let featuredImage = null;

    if (rawProduct.image) {
      const resolved = resolveReviewedAsset({
        recoveredRef: rawProduct.image,
        folder: "products",
        alt: rawProduct.name,
        ownerId: rawProduct.id,
        ownerType: "product",
        imageStatus: rawProduct.imageStatus,
        exactRecoveredFiles,
        dimensionsByRecoveredPath,
      });
      manifestAssets.push(resolved.manifestEntry);
      thumbnail = resolved.image;
      featuredImage =
        rawProduct.imageStatus === "Larger available" ? { ...resolved.image } : null;
    }

    const parsed = parseProductBlocks(rawProduct);
    productMetaById.set(rawProduct.id, {
      structuralNotes: parsed.structuralNotes,
      unmatchedBlocks: parsed.unmatchedBlocks,
    });

    if (parsed.structuralNotes.length > 0) {
      structuralVariants.push({
        id: rawProduct.id,
        slug: rawProduct.slug,
        legacyPath: rawProduct.legacyPath,
        name: rawProduct.name,
        notes: parsed.structuralNotes,
        typesCount: parsed.types.length,
        sectionsCount: parsed.sections.length,
      });
    }

    if (parsed.unmatchedBlocks.length > 0) {
      totalUnmatchedBlocks += parsed.unmatchedBlocks.length;
      productsWithUnmatchedBlocks.push({
        id: rawProduct.id,
        slug: rawProduct.slug,
        legacyPath: rawProduct.legacyPath,
        unmatchedBlocks: parsed.unmatchedBlocks,
      });
    }

    return {
      id: rawProduct.id,
      slug: rawProduct.slug,
      legacyPath: rawProduct.legacyPath,
      categorySlug: rawProduct.categorySlug,
      name: rawProduct.name,
      sortOrder: rawProduct.sortOrder,
      thumbnail,
      featuredImage,
      overview: parsed.overview,
      types: parsed.types,
      sections: parsed.sections,
      provisionalName: Boolean(rawProduct.nameFromSlug),
      detailStatus: rawProduct.detailStatus,
      imageStatus: rawProduct.imageStatus,
      status: "draft",
      seo: {
        title: `${rawProduct.name} | Brixton Power`,
        description: parsed.overview.slice(0, 160),
      },
    };
  });

  const productCountByCategory = new Map();
  for (const product of products) {
    productCountByCategory.set(
      product.categorySlug,
      (productCountByCategory.get(product.categorySlug) || 0) + 1
    );
  }

  const categories = [...rawCategories]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((category) => ({
      id: `cat-${category.slug}`,
      name: category.name,
      slug: category.slug,
      legacyPath: category.legacyPath,
      sortOrder: category.sortOrder,
      image: null,
      productCount: productCountByCategory.get(category.slug) || 0,
      status: "draft",
    }));

  const postKeys = [
    "innovations-in-brass-manufacturing-from-foundry-to-global-markets",
    "5-reasons-to-choose-brixton-power-for-your-brass-metal-needs",
    "how-brass-components-are-revolutionizing-global-industries",
    "the-legacy-of-excellence-in-brass-and-metal-manufacturing",
  ];
  const blogHeadingTitles = (rawPages.blogs || [])
    .filter((block) => block.tag === "h3")
    .map((block) => block.text.trim());

  const homeFinishAssets = [];

  const blogCoverBySlug = {
    "the-legacy-of-excellence-in-brass-and-metal-manufacturing":
      "Recovered/blog1-1024x481.webp",
    "how-brass-components-are-revolutionizing-global-industries":
      "Recovered/blog3-1024x481.webp",
    "5-reasons-to-choose-brixton-power-for-your-brass-metal-needs":
      "Recovered/blog2-1024x481.webp",
    "innovations-in-brass-manufacturing-from-foundry-to-global-markets":
      "Recovered/blog4-768x361.webp",
  };

  const posts = postKeys.map((slug, index) => {
    if (!rawPages[slug]) {
      throw new Error(`Missing blog fixture key in pages.json: ${slug}`);
    }
    const post = buildPostRecord(slug, index, blogHeadingTitles[index] || slug, rawPages[slug]);
    const coverRef = blogCoverBySlug[slug];
    if (coverRef) {
      const resolvedCover = resolveReviewedAsset({
        recoveredRef: coverRef,
        folder: "blog",
        alt: post.title,
        ownerId: post.id,
        ownerType: "blog-cover",
        imageStatus:
          slug === "innovations-in-brass-manufacturing-from-foundry-to-global-markets"
            ? "Reviewed blog cover (baked-in text banner flagged for review)"
            : "Reviewed blog cover",
        exactRecoveredFiles,
        dimensionsByRecoveredPath,
      });
      homeFinishAssets.push(resolvedCover.manifestEntry);
      post.cover = resolvedCover.image;
    }
    return post;
  });

  const featuredCategorySpecs = [
    {
      slug: "brass-electric-parts",
      recoveredRef: "Recovered/32595-1_converted.webp",
      imageStatus: "Reviewed featured category tile (subject mismatch flagged for review)",
    },
    {
      slug: "sanitary-parts",
      recoveredRef: "Recovered/132625-1_converted.webp",
      imageStatus: "Reviewed featured category tile",
    },
    {
      slug: "fasteners-nuts",
      recoveredRef: "Recovered/2148816428-1_converted.webp",
      imageStatus: "Reviewed featured category tile (subject mismatch flagged for review)",
    },
    {
      slug: "brass-hardware-parts",
      recoveredRef: "Recovered/image-106_converted.webp",
      imageStatus: "Reviewed featured category tile (RMS watermark flagged for review)",
    },
    {
      slug: "gas-parts",
      recoveredRef: "Recovered/image-107_converted.webp",
      imageStatus: "Reviewed featured category tile",
    },
  ];
  const categoryBySlug = new Map(categories.map((category) => [category.slug, category]));
  const featuredCategoryAssets = [];
  const featuredCategoryItems = featuredCategorySpecs.map((spec) => {
    const category = categoryBySlug.get(spec.slug);
    if (!category) {
      throw new Error(`Missing category for featured tile: ${spec.slug}`);
    }
    const resolved = resolveReviewedAsset({
      recoveredRef: spec.recoveredRef,
      folder: "home",
      alt: category.name,
      ownerId: `featured-${spec.slug}`,
      ownerType: "featured-category",
      imageStatus: spec.imageStatus,
      exactRecoveredFiles,
      dimensionsByRecoveredPath,
    });
    featuredCategoryAssets.push(resolved.manifestEntry);
    return {
      id: `featured-${category.slug}`,
      slug: category.slug,
      name: category.name,
      href: category.legacyPath,
      image: resolved.image,
    };
  });

  const featuredCategories = {
    eyebrow: "Shaping Metal, Driving Progress.",
    heading: "Trusted Brass Manufacturing & Export Services",
    items: featuredCategoryItems,
  };

  const companyCollageSpecs = [
    {
      key: "main",
      recoveredRef: "Recovered/abI1.webp",
      alt: "Precision metal cutting operation with sparks in workshop",
    },
    {
      key: "secondary",
      recoveredRef: "Recovered/abI2.webp",
      alt: "Row of finished brass fasteners",
    },
    {
      key: "accent",
      recoveredRef: "Recovered/abI3.webp",
      alt: "Cluster of precision-machined metal components",
    },
  ];
  const companyCollageAssets = [];
  const companyImages = {};
  for (const spec of companyCollageSpecs) {
    const resolved = resolveReviewedAsset({
      recoveredRef: spec.recoveredRef,
      folder: "home",
      alt: spec.alt,
      ownerId: `company-${spec.key}`,
      ownerType: "company-collage",
      imageStatus: "Reviewed company collage image",
      exactRecoveredFiles,
      dimensionsByRecoveredPath,
    });
    companyCollageAssets.push(resolved.manifestEntry);
    companyImages[spec.key] = resolved.image;
  }

  const companyOverview = {
    eyebrow: "About Brixton Power Pvt Ltd",
    heading: "Precision for Global Industries",
    body:
      "Incorporated on 14th August 2025, Brixton Power Pvt Ltd brings 60+ years of combined industrial expertise. We produce 1000+ precision-engineered brass and metal components and serve industries in 20+ countries, delivering 100% quality and reliable solutions globally.",
    bodySegments: [
      { text: "Incorporated on 14th August 2025, Brixton Power Pvt Ltd", bold: true },
      { text: " brings ", bold: false },
      { text: "60+ years of combined industrial expertise", bold: true },
      { text: ". We produce ", bold: false },
      { text: "1000+ precision-engineered brass and metal components", bold: true },
      { text: " and serve ", bold: false },
      { text: "industries in 20+ countries", bold: true },
      { text: ", delivering ", bold: false },
      { text: "100% quality", bold: true },
      { text: " and ", bold: false },
      { text: "reliable solutions", bold: true },
      { text: " globally.", bold: false },
    ],
    ctaLabel: "KNOW US MORE",
    ctaHref: "/aboutus/",
    video: {
      videoId: "vVoMe8oYPsw",
      title: "Brass Extrusion Process | Brass Rods & Wires Manufacturing | Brixton Power Pvt Ltd",
      embedUrl: "https://www.youtube-nocookie.com/embed/vVoMe8oYPsw?autoplay=1&rel=0",
      watchUrl: "https://www.youtube.com/watch?v=vVoMe8oYPsw",
    },
    counters: [
      { id: "years", target: 60, suffix: "+", label: "Years of Expertise" },
      { id: "products", target: 1000, suffix: "+", label: "Products Manufactured" },
      { id: "countries", target: 20, suffix: "+", label: "Countries Served" },
    ],
    images: companyImages,
    status: "draft",
  };

  const benefitsImage = resolveReviewedAsset({
    recoveredRef: "Recovered/YBPL.webp",
    folder: "home",
    alt: "Assortment of precision-turned brass components on workshop table",
    ownerId: "home-benefits-image",
    ownerType: "home-benefits",
    imageStatus: "Reviewed benefits section photo",
    exactRecoveredFiles,
    dimensionsByRecoveredPath,
  });
  homeFinishAssets.push(benefitsImage.manifestEntry);

  const benefits = {
    eyebrow: "Why Brixton Power?",
    heading: "Decades of Expertise, Global Excellence",
    ctaLabel: "LEARN MORE",
    ctaHref: "/aboutus/",
    image: benefitsImage.image,
    items: [
      {
        id: "legacy",
        icon: "legacy",
        title: "Legacy with Innovation",
        description:
          "With over 60+ years of combined expertise, we blend traditional craftsmanship with modern technology to deliver the best in brass and metal solutions.",
      },
      {
        id: "quality",
        icon: "quality",
        title: "Quality Without Compromise",
        description:
          "Every product undergoes strict quality checks, ensuring durability, precision, and performance that meets international standards.",
      },
      {
        id: "global",
        icon: "global",
        title: "Global Reach & Reliability",
        description:
          "Supplying to 20+ countries, we are trusted worldwide for our reliable manufacturing and timely delivery.",
      },
      {
        id: "customer",
        icon: "customer",
        title: "Customer-Centric Approach",
        description:
          "We believe in building long-term partnerships by understanding client needs and delivering tailor-made solutions.",
      },
    ],
    status: "draft",
  };

  const industrySpecs = [
    {
      id: "custom-manufacturing",
      name: "Custom Manufacturing",
      recoveredRef: "Recovered/Custom-Manufacturing.webp",
      alt: "Custom manufactured brass and metal fasteners",
    },
    {
      id: "sanitary-plumbing",
      name: "Sanitary & Plumbing",
      recoveredRef: "Recovered/Sanitary-Plumbing.webp",
      alt: "Sanitary and plumbing assembly fittings",
    },
    {
      id: "automotive",
      name: "Automotive",
      recoveredRef: "Recovered/Automotive.webp",
      alt: "Automotive assembly manufacturing line",
    },
    {
      id: "industrial-fasteners",
      name: "Industrial Fasteners",
      recoveredRef: "Recovered/Industrial-Fasteners.webp",
      alt: "Industrial brass and metal fasteners",
    },
    {
      id: "electrical-electronics",
      name: "Electrical & Electronics",
      recoveredRef: "Recovered/Electrical-Electronics.webp",
      alt: "Electrical and electronic component hardware",
    },
  ];

  const industryItems = industrySpecs.map((spec) => {
    const resolved = resolveReviewedAsset({
      recoveredRef: spec.recoveredRef,
      folder: "industries",
      alt: spec.alt,
      ownerId: `industry-${spec.id}`,
      ownerType: "home-industry",
      imageStatus: "Reviewed industry strip image",
      exactRecoveredFiles,
      dimensionsByRecoveredPath,
    });
    homeFinishAssets.push(resolved.manifestEntry);
    return {
      id: spec.id,
      name: spec.name,
      image: resolved.image,
    };
  });

  const industries = {
    eyebrow: "Industries We Serve",
    heading: "Precision Solutions Across Industries",
    items: industryItems,
    status: "draft",
  };

  const blogPreview = {
    eyebrow: "OUR BLOGS",
    heading: "Get Every Single Updates",
    postSlugs: [
      "the-legacy-of-excellence-in-brass-and-metal-manufacturing",
      "how-brass-components-are-revolutionizing-global-industries",
      "5-reasons-to-choose-brixton-power-for-your-brass-metal-needs",
    ],
    status: "draft",
  };

  const aboutIntroImage = resolveReviewedAsset({
    recoveredRef: "Recovered/About-us-section.webp",
    folder: "about",
    alt: "Extruded brass rods and precision metal bars manufactured by Brixton Power Pvt Ltd",
    ownerId: "about-intro",
    ownerType: "about-page",
    imageStatus: "Reviewed About Us intro image",
    exactRecoveredFiles,
    dimensionsByRecoveredPath,
  });
  const aboutCertificateImage = resolveReviewedAsset({
    recoveredRef: "Recovered/BRIXTON-POWER-PRIVATE-LIMITED_page-0001.webp",
    folder: "about",
    alt: "DPIIT Startup India Certificate of Recognition DIPP223243 issued to Brixton Power Private Limited",
    ownerId: "about-certificate-dpiit",
    ownerType: "about-page",
    imageStatus: "Verified DPIIT Startup India certificate",
    exactRecoveredFiles,
    dimensionsByRecoveredPath,
  });
  const aboutAssets = [
    aboutIntroImage.manifestEntry,
    aboutCertificateImage.manifestEntry,
  ];

  const aboutBlocks = rawPages.aboutus || [];
  const contactBlocks = rawPages.contactus || [];
  const blogsBlocks = rawPages.blogs || [];

  const pages = {
    home: {
      key: "home",
      title: "Home",
      heroSlides,
      featuredCategories,
      companyOverview,
      benefits,
      industries,
      blogPreview,
      sections: [
        {
          heading: "Home Source Blocks",
          blocks: rawPages[""] || [],
        },
      ],
      seo: {
        title: "Brixton Power | Brass Manufacturing & Export",
        description:
          "Precision-engineered brass and metal components from Brixton Power Pvt Ltd.",
      },
      status: "draft",
    },
    aboutus: {
      key: "aboutus",
      title: "About Us",
      intro: {
        eyebrow: "Company Overview",
        heading: "Brixton Power Pvt Ltd",
        paragraphs: [
          "Incorporated on 14th August 2025, Brixton Power Pvt Ltd is a modern, forward-looking company rooted in the brass and metal industry. Though newly established, our directors bring over six decades of combined expertise through multiple successful ventures.",
          "We are committed to precision, innovation, and trust, leveraging generational knowledge in casting, foundry, manufacturing, trading, and global supply chains. Brixton Power Pvt Ltd manufactures and exports high-quality brass and metal components for diverse industries worldwide.",
        ],
        image: aboutIntroImage.image,
      },
      roadmap: {
        eyebrow: "Why Brixton Power?",
        heading: "Our roadmap to success.",
        vision: {
          title: "Vision",
          description:
            "To establish Brixton Power Pvt Ltd as a global leader in brass and metal manufacturing, carrying forward decades-long excellence and innovation.",
        },
        mission: {
          title: "Mission",
          description:
            "To deliver high-quality, precision-engineered products that meet world-class standards, reinforcing India’s position in the global brass and metal export market.",
        },
      },
      coreValues: {
        eyebrow: "Core Values",
        heading: "Excellence, trust, innovation.",
        description:
          "At Brixton Power Pvt Ltd, our core values define who we are and guide every decision we make. They form the foundation of our business and reflect our commitment to excellence, trust, and innovation.",
        items: [
          { id: "value-01", title: "Legacy with Innovation" },
          { id: "value-02", title: "Integrity and Transparency" },
          { id: "value-03", title: "Quality without Compromise" },
          { id: "value-04", title: "Long-term Partnerships" },
        ],
      },
      recognition: {
        eyebrow: "Certificate",
        heading: "Startup India Recognition – Certificate of Recognition",
        description:
          "Brixton Power Pvt. Ltd. is a DPIIT-recognized Startup under the Government of India’s Startup India initiative, certified for innovation in Technology Hardware & Electronics.",
        certificateImage: aboutCertificateImage.image,
        verifiedDetails: {
          certificateNumber: "DIPP223243",
          incorporatedOn: "14-08-2025",
          issuedOn: "26-09-2025",
          validUntil: "13-08-2035",
          issuer:
            "Department for Promotion of Industry and Internal Trade (DPIIT), Government of India",
        },
      },
      legacy: {
        eyebrow: "Our Legacy",
        heading: "Decades of expertise shaping the future.",
        intro:
          "Brixton Power Pvt Ltd is built on a rich heritage of excellence across multiple industries. Our foundation combines decades of expertise, innovation, and trust, forming the backbone of everything we do today. This legacy of excellence and innovation guides Brixton Power Pvt Ltd as we continue to deliver high-quality brass and metal components for global industries.",
        subheading:
          "Over the years, our family of companies has made significant contributions in various sectors:",
        companies: [
          {
            id: "legacy-atul-casting",
            name: "Atul Casting Works",
            since: "Since 1959",
            description:
              "A pioneer in brass casting and foundry business in Jamnagar.",
          },
          {
            id: "legacy-bd-enterprise",
            name: "B D Enterprise",
            since: "Since 1996",
            description:
              "Manufacturer and exporter of precision brass components.",
          },
          {
            id: "legacy-nexfox",
            name: "Nexfox Venture Pvt Ltd",
            since: "Since 2017",
            description: "Engaged in food and defence supply and trading.",
          },
          {
            id: "legacy-binal-shah",
            name: "Binal Shah Design Studio",
            since: null,
            description: "Interior design and creative solutions firm.",
          },
          {
            id: "legacy-sastavala",
            name: "Sastavala",
            since: "Since 2015",
            description:
              "Food and e-commerce business with a growing online presence.",
          },
        ],
      },
      benefits: {
        eyebrow: "Our Advantage",
        heading: "Why Choose Brixton Power Pvt Ltd",
        items: [
          {
            id: "adv-expertise",
            title: "Expertise",
            description:
              "Over six decades of cumulative experience in brass and metal manufacturing.",
          },
          {
            id: "adv-infrastructure",
            title: "Modern Infrastructure",
            description:
              "Advanced machinery and skilled workforce for precision production.",
          },
          {
            id: "adv-quality",
            title: "Quality Assurance",
            description:
              "Strict quality control to meet international standards.",
          },
          {
            id: "adv-customization",
            title: "Customization",
            description: "Solutions tailored to exact client requirements.",
          },
          {
            id: "adv-global-reach",
            title: "Global Reach",
            description:
              "Export-ready and compliant with international norms.",
          },
          {
            id: "adv-trust",
            title: "Trust",
            description:
              "Transparent operations with long-term partnerships.",
          },
        ],
      },
      teamApproved: false,
      sections: [
        {
          heading: "About Us Source Blocks",
          blocks: aboutBlocks,
        },
      ],
      seo: {
        title: "About Us | Brixton Power",
        description:
          "Company overview, values, legacy, and recognition for Brixton Power Pvt Ltd.",
      },
      status: "draft",
    },
    contactus: {
      key: "contactus",
      title: "Contact Us",
      eyebrow: "Send Us a Message",
      heading: "We’re Here to Assist You Anytime",
      mapEmbedUrl: null,
      sections: [
        {
          heading: "Contact Us Source Blocks",
          blocks: contactBlocks,
        },
      ],
      seo: {
        title: "Contact Us | Brixton Power",
        description: "Contact Brixton Power Pvt Ltd for B2B brass component enquiries.",
      },
      status: "draft",
    },
    blogs: {
      key: "blogs",
      title: "Blogs",
      eyebrow: "Our Insights",
      heading: "Latest Articles & Industry Insights",
      sections: [
        {
          heading: "Blogs Source Blocks",
          blocks: blogsBlocks,
        },
      ],
      seo: {
        title: "Blogs | Brixton Power",
        description: "Articles from Brixton Power Pvt Ltd.",
      },
      status: "draft",
    },
  };

  const settings = {
    brandName: "Brixton Power Pvt Ltd",
    logos: {
      light: {
        src: "/media/brand/1.svg",
        alt: "Brixton Power",
        width: 1000,
        height: 300,
      },
      dark: {
        src: "/media/brand/2.svg",
        alt: "Brixton Power",
        width: 1000,
        height: 300,
      },
    },
    homeHeaderMode: "minimal",
    contact: {
      email: "info@brixtonpower.in",
      emailHref: "mailto:info@brixtonpower.in",
      phone: "+91 98989 67165",
      phoneHref: "tel:+919898967165",
      address:
        "Second House, Street No. 47/48, Digvijay Plot, Jamnagar – 361005, Gujarat, India",
      whatsappNumber: "+919898967165",
      whatsappHref: "https://wa.me/919898967165",
    },
    socials: [
      { id: "instagram", label: "Instagram", href: null },
      { id: "linkedin", label: "LinkedIn", href: null },
      { id: "youtube", label: "YouTube", href: null },
    ],
    navigation: [
      { label: "Home", href: "/" },
      { label: "About Us", href: "/aboutus/" },
      { label: "Products", href: "/products/", hasMenu: true },
      { label: "Blogs", href: "/blogs/" },
      { label: "Contact Us", href: "/contactus/" },
    ],
    footer: {
      brandName: "Brixton Power Pvt Ltd",
      aboutText:
        "Brixton Power Pvt Ltd – A trusted manufacturer and exporter of precision brass and metal components, delivering quality, innovation, and reliability to global industries.",
      quickLinks: [
        { label: "Home", href: "/" },
        { label: "About Us", href: "/aboutus/" },
        { label: "Products", href: "/products/" },
        { label: "Blogs", href: "/blogs/" },
        { label: "Contact Us", href: "/contactus/" },
      ],
      links: [
        { label: "About Us", href: "/aboutus/" },
        { label: "Products", href: "/products/" },
        { label: "Blogs", href: "/blogs/" },
        { label: "Contact Us", href: "/contactus/" },
      ],
      categoryOrder: [
        "brass-electric-parts",
        "brass-hardware-parts",
        "sanitary-parts",
        "fasteners-nuts",
        "gas-parts",
        "bolts",
        "agro-parts",
        "brass-auto-parts",
      ],
      copyright: "© 2026 All Rights Reserved by Brixton Power Pvt Ltd.",
      contactStrip: {
        heading: "Looking for Reliable Brass & Metal Manufacturing Solutions?",
        ctaLabel: "Contact us",
        ctaHref: "/contactus/",
      },
    },
    status: "draft",
  };

  const mediaManifest = {
    generatedFrom: "fixtures + Images.csv",
    totalAssets: manifestAssets.length,
    heroCount: heroSlides.length,
    productCount: products.filter((product) => product.thumbnail !== null).length,
    brandAssets,
    featuredCategoryAssets,
    companyCollageAssets,
    homeFinishAssets,
    aboutAssets,
    assets: manifestAssets,
  };

  const catalogueFixture = {
    settings,
    pages,
    categories,
    products,
    posts,
  };

  const unmatchedReport = {
    totalProducts: products.length,
    populatedProducts: products.filter((product) => product.detailStatus === "Present").length,
    missingDetailProducts: products.filter((product) => product.detailStatus === "Empty").length,
    totalUnmatchedBlocks,
    structuralVariants,
    productsWithUnmatchedBlocks,
  };

  const reconciliationHeaders = [
    "record_type",
    "route_or_id",
    "name",
    "in_grid",
    "html_status",
    "image_status",
    "provisional_name",
    "approved_status",
    "flags",
    "recommended_action",
  ];
  const reconciliationRows = buildReconciliationRows({
    products,
    productMetaById,
    pagesRows,
  });

  writeJson(path.join(generatedDir, "media-manifest.json"), mediaManifest);
  writeJson(path.join(generatedDir, "catalogue-fixture.json"), catalogueFixture);
  writeJson(path.join(artifactsDir, "unmatched-blocks-report.json"), unmatchedReport);
  fs.mkdirSync(artifactsDir, { recursive: true });
  fs.writeFileSync(
    path.join(artifactsDir, "reconciliation.csv"),
    stringifyCsv(reconciliationHeaders, reconciliationRows),
    "utf8"
  );

  console.log(
    `Prepared ${products.length} products (${unmatchedReport.populatedProducts} populated, ${unmatchedReport.missingDetailProducts} empty), ${categories.length} categories, ${posts.length} posts, ${manifestAssets.length} reviewed media files (${mediaManifest.heroCount} hero, ${mediaManifest.productCount} product), ${reconciliationRows.length} reconciliation rows, ${totalUnmatchedBlocks} unmatched blocks.`
  );
}

main();
