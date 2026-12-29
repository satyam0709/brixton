import fs from "node:fs";
import { validateCatalogueDocument } from "./catalogueSchema.js";

function isPublicPublishedRecord(record) {
  return Boolean(record && record.approved === true && record.status === "published");
}

function assertStageIsolation({ document, nodeEnv, allowPreviewContent }) {
  const requiresApproved = nodeEnv === "production" || !allowPreviewContent;
  if (requiresApproved && document.datasetStage !== "approved") {
    throw new Error("Preview catalogue dataset is forbidden outside preview mode");
  }
  if (nodeEnv === "production" && document.datasetStage !== "approved") {
    throw new Error("Production environment requires an approved catalogue dataset");
  }
}

export function createCatalogueStore({
  catalogueFile,
  nodeEnv = "development",
  allowPreviewContent = false,
}) {
  const requiresApproved = nodeEnv === "production" || !allowPreviewContent;
  let cachedDocument = null;
  let cachedMtimeMs = null;
  let cachedSize = null;

  function clearCache() {
    cachedDocument = null;
    cachedMtimeMs = null;
    cachedSize = null;
  }

  function loadAndValidate() {
    if (!catalogueFile) {
      clearCache();
      const error = new Error("Catalogue file is missing");
      error.code = "CATALOGUE_MISSING";
      throw error;
    }

    let stats;
    try {
      stats = fs.statSync(catalogueFile);
    } catch {
      clearCache();
      const error = new Error("Catalogue file is missing");
      error.code = "CATALOGUE_MISSING";
      throw error;
    }

    if (!stats.isFile()) {
      clearCache();
      const error = new Error("Catalogue file is missing");
      error.code = "CATALOGUE_MISSING";
      throw error;
    }

    if (
      cachedDocument &&
      cachedMtimeMs === stats.mtimeMs &&
      cachedSize === stats.size
    ) {
      return cachedDocument;
    }

    let document;
    try {
      document = JSON.parse(fs.readFileSync(catalogueFile, "utf8"));
    } catch {
      clearCache();
      const error = new Error("Catalogue file contains invalid JSON");
      error.code = "CATALOGUE_INVALID_JSON";
      throw error;
    }

    try {
      assertStageIsolation({ document, nodeEnv, allowPreviewContent });
    } catch (isolationError) {
      clearCache();
      throw isolationError;
    }

    const validationErrors = validateCatalogueDocument(document, {
      expectedStage: requiresApproved ? "approved" : null,
    });
    if (validationErrors.length > 0) {
      clearCache();
      const error = new Error("Catalogue document failed contract validation");
      error.code = "CATALOGUE_INVALID_SCHEMA";
      error.fields = validationErrors;
      throw error;
    }

    cachedDocument = document;
    cachedMtimeMs = stats.mtimeMs;
    cachedSize = stats.size;
    return document;
  }

  function checkReadiness() {
    try {
      const document = loadAndValidate();
      return {
        ready: true,
        status: "up",
        stage: document.datasetStage,
        counts: {
          categories: document.categories.length,
          products: document.products.length,
          posts: document.posts.length,
          pages: Object.keys(document.pages).length,
          hasSettings: document.settings !== null,
        },
      };
    } catch (error) {
      return {
        ready: false,
        status: "down",
        reason: error?.code || "catalogue_unavailable",
      };
    }
  }

  function getSnapshot() {
    const document = loadAndValidate();
    if (!requiresApproved) {
      return document;
    }

    const filteredPages = {};
    for (const [key, page] of Object.entries(document.pages)) {
      if (isPublicPublishedRecord(page)) {
        filteredPages[key] = page;
      }
    }

    return {
      ...document,
      settings: isPublicPublishedRecord(document.settings) ? document.settings : null,
      pages: filteredPages,
      categories: document.categories.filter(isPublicPublishedRecord),
      products: document.products.filter(isPublicPublishedRecord),
      posts: document.posts.filter(isPublicPublishedRecord),
    };
  }

  return {
    catalogueFile,
    requiresApproved,
    checkReadiness,
    getSnapshot,
  };
}
