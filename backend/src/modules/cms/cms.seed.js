import fs from "node:fs";
import {
  DEFAULT_APPROVED_TARGET,
  DEFAULT_PREVIEW_TARGET,
} from "../catalogue/importer.js";
import { packPageDocument } from "./cms.repository.js";

function deriveRoutePrefix(legacyPath) {
  if (typeof legacyPath === "string" && legacyPath.startsWith("/products/")) {
    return "products";
  }
  return "service";
}

function parseSeedArgs(argv = []) {
  const options = {
    dryRun: false,
    stage: "approved",
    file: null,
    publishAll: false,
    allowTestPublish: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--dry-run") {
      options.dryRun = true;
    } else if (token === "--stage" && argv[index + 1]) {
      options.stage = String(argv[index + 1]).trim().toLowerCase();
      index += 1;
    } else if (token === "--file" && argv[index + 1]) {
      options.file = String(argv[index + 1]).trim();
      index += 1;
    } else if (token === "--publish-all") {
      options.publishAll = true;
    } else if (token === "--allow-test-publish") {
      options.allowTestPublish = true;
    } else {
      throw new Error(`Unknown or incomplete argument: ${token}`);
    }
  }

  return options;
}

export async function runCmsSeed({
  argv = [],
  nodeEnv = "development",
  cmsRepository,
  catalogueStore = null,
}) {
  if (!cmsRepository) {
    throw new Error("cmsRepository is required");
  }
  const options = parseSeedArgs(argv);

  if (options.stage !== "approved" && options.stage !== "preview") {
    throw new Error('--stage must be "approved" or "preview"');
  }
  if (nodeEnv === "production" && options.stage === "preview") {
    throw new Error("Preview stage seeding is forbidden in production");
  }
  if (options.publishAll && (nodeEnv === "production" || !options.allowTestPublish)) {
    throw new Error(
      "--publish-all requires non-production NODE_ENV and explicit --allow-test-publish"
    );
  }

  const sourceFile =
    options.file ||
    (options.stage === "preview" ? DEFAULT_PREVIEW_TARGET : DEFAULT_APPROVED_TARGET);
  if (!fs.existsSync(sourceFile)) {
    throw new Error(`Seed file does not exist: ${sourceFile}`);
  }

  const document = JSON.parse(fs.readFileSync(sourceFile, "utf8"));
  if (nodeEnv === "production" && document.datasetStage !== "approved") {
    throw new Error("Production CMS seed requires datasetStage=approved");
  }

  const counts = {
    created: { settings: 0, pages: 0, categories: 0, products: 0, posts: 0 },
    skippedExisting: { settings: 0, pages: 0, categories: 0, products: 0, posts: 0 },
  };

  const applyPub = (record) => {
    if (options.publishAll) {
      return {
        status: "published",
        approved: true,
        approvalFlags: [],
        everPublished: true,
      };
    }
    const isPub = record.status === "published" && record.approved === true;
    return {
      status: isPub ? "published" : "draft",
      approved: isPub,
      approvalFlags: Array.isArray(record.approvalFlags) ? record.approvalFlags : [],
      everPublished: isPub,
    };
  };

  if (document.settings && typeof document.settings === "object") {
    const existing = await cmsRepository.findSettings();
    if (existing) {
      counts.skippedExisting.settings += 1;
    } else {
      counts.created.settings += 1;
      if (!options.dryRun) {
        const pub = applyPub(document.settings);
        await cmsRepository.upsertSettingsWithVersion(null, {
          brandName: document.settings.brandName,
          logos: document.settings.logos || {},
          homeHeaderMode: document.settings.homeHeaderMode || "minimal",
          contact: document.settings.contact || {},
          socials: Array.isArray(document.settings.socials) ? document.settings.socials : [],
          navigation: Array.isArray(document.settings.navigation) ? document.settings.navigation : [],
          footer: document.settings.footer || {},
          status: pub.status,
          approved: pub.approved,
          approvalFlags: pub.approvalFlags,
        });
      }
    }
  }

  if (document.pages && typeof document.pages === "object") {
    for (const [key, page] of Object.entries(document.pages)) {
      if (!["home", "aboutus", "contactus", "blogs"].includes(key)) {
        continue;
      }
      const existing = await cmsRepository.findPageByKey(key);
      if (existing) {
        counts.skippedExisting.pages += 1;
      } else {
        counts.created.pages += 1;
        if (!options.dryRun) {
          const pub = applyPub(page);
          await cmsRepository.upsertPageWithVersion(
            key,
            null,
            packPageDocument({
              ...page,
              key,
              status: pub.status,
              approved: pub.approved,
              approvalFlags: pub.approvalFlags,
            })
          );
        }
      }
    }
  }

  for (const category of Array.isArray(document.categories) ? document.categories : []) {
    const existing = await cmsRepository.findCategoryById(category.id);
    if (existing) {
      counts.skippedExisting.categories += 1;
    } else {
      counts.created.categories += 1;
      if (!options.dryRun) {
        const pub = applyPub(category);
        await cmsRepository.createCategory({
          id: category.id,
          name: category.name,
          slug: category.slug,
          legacyPath: category.legacyPath,
          sortOrder: category.sortOrder,
          image: category.image ?? null,
          ...pub,
        });
      }
    }
  }

  for (const product of Array.isArray(document.products) ? document.products : []) {
    const existing = await cmsRepository.findProductById(product.id);
    if (existing) {
      counts.skippedExisting.products += 1;
    } else {
      counts.created.products += 1;
      if (!options.dryRun) {
        const pub = applyPub(product);
        await cmsRepository.createProduct({
          id: product.id,
          slug: product.slug,
          routePrefix: deriveRoutePrefix(product.legacyPath),
          legacyPath: product.legacyPath,
          categorySlug: product.categorySlug,
          name: product.name,
          sortOrder: product.sortOrder,
          thumbnail: product.thumbnail ?? null,
          featuredImage: product.featuredImage ?? null,
          overview: product.overview || "",
          types: Array.isArray(product.types) ? product.types : [],
          sections: Array.isArray(product.sections) ? product.sections : [],
          provisionalName: Boolean(product.provisionalName),
          detailStatus: product.detailStatus || "Empty",
          imageStatus: product.thumbnail || product.featuredImage ? "Matched" : "Missing",
          seo: product.seo || {},
          ...pub,
        });
      }
    }
  }

  for (const post of Array.isArray(document.posts) ? document.posts : []) {
    const existing = await cmsRepository.findPostById(post.id);
    if (existing) {
      counts.skippedExisting.posts += 1;
    } else {
      counts.created.posts += 1;
      if (!options.dryRun) {
        const pub = applyPub(post);
        await cmsRepository.createPost({
          id: post.id,
          title: post.title,
          slug: post.slug,
          legacyPath: post.legacyPath,
          cover: post.cover ?? null,
          excerpt: post.excerpt || "",
          bodyBlocks: Array.isArray(post.bodyBlocks) ? post.bodyBlocks : [],
          publishedAt: post.publishedAt ?? (options.publishAll ? new Date().toISOString() : null),
          seo: post.seo || {},
          ...pub,
        });
      }
    }
  }

  if (!options.dryRun && catalogueStore && typeof catalogueStore.invalidatePublicationCache === "function") {
    catalogueStore.invalidatePublicationCache();
  }

  if (!options.dryRun) {
    await cmsRepository.appendRevision({
      entityType: "settings",
      entityId: "cms-seed",
      action: "seed",
      version: 1,
      actor: { id: "cli", email: "cli@local", role: "admin" },
      summary: `CMS seed (${options.stage}${options.publishAll ? ", publish-all" : ""})`,
      changedFields: Object.keys(counts.created).filter((key) => counts.created[key] > 0),
    });
  }

  return {
    ok: true,
    dryRun: options.dryRun,
    stage: options.stage,
    sourceFile,
    counts,
  };
}
