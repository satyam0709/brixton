import { collectMediaReferences } from "../catalogue/catalogueSchema.js";
import { EnquiryModel } from "../enquiries/enquiry.model.js";
import { CategoryModel } from "./models/category.model.js";
import { ContentRevisionModel } from "./models/contentRevision.model.js";
import { MediaAssetModel } from "./models/mediaAsset.model.js";
import { PageModel } from "./models/page.model.js";
import { PostModel } from "./models/post.model.js";
import { ProductModel } from "./models/product.model.js";
import { RedirectRuleModel } from "./models/redirectRule.model.js";
import { SiteSettingsModel } from "./models/siteSettings.model.js";

function createIndexEnsurer(Model) {
  const indexPromisesByDb = new WeakMap();
  return function ensureIndexes() {
    const dbHandle = Model.db?.db;
    if (!dbHandle || Model.db?.readyState !== 1) {
      return Promise.resolve();
    }
    if (!indexPromisesByDb.has(dbHandle)) {
      const initPromise = Model.createIndexes().catch((error) => {
        indexPromisesByDb.delete(dbHandle);
        throw error;
      });
      indexPromisesByDb.set(dbHandle, initPromise);
    }
    return indexPromisesByDb.get(dbHandle);
  };
}

function stripMongoMeta(doc) {
  if (!doc) {
    return null;
  }
  const plain = typeof doc.toObject === "function" ? doc.toObject() : { ...doc };
  delete plain._id;
  if (plain.createdAt instanceof Date) {
    plain.createdAt = plain.createdAt.toISOString();
  }
  if (plain.updatedAt instanceof Date) {
    plain.updatedAt = plain.updatedAt.toISOString();
  }
  return plain;
}

export function unwrapPageDocument(doc) {
  if (!doc) {
    return null;
  }
  const plain = stripMongoMeta(doc);
  const payload =
    plain.payload && typeof plain.payload === "object" && !Array.isArray(plain.payload)
      ? plain.payload
      : {};
  return {
    ...payload,
    key: plain.key,
    title: plain.title,
    sections: Array.isArray(plain.sections) ? plain.sections : [],
    seo: plain.seo || {},
    status: plain.status,
    approved: Boolean(plain.approved),
    approvalFlags: Array.isArray(plain.approvalFlags) ? plain.approvalFlags : [],
    version: plain.version ?? 1,
    createdAt: plain.createdAt ?? null,
    updatedAt: plain.updatedAt ?? null,
  };
}

export function packPageDocument(page) {
  const reserved = new Set([
    "_id",
    "key",
    "title",
    "sections",
    "payload",
    "seo",
    "status",
    "approved",
    "approvalFlags",
    "version",
    "createdAt",
    "updatedAt",
  ]);
  const payload = {};
  for (const [k, v] of Object.entries(page || {})) {
    if (!reserved.has(k)) {
      payload[k] = v;
    }
  }
  return {
    key: page.key,
    title: page.title,
    sections: Array.isArray(page.sections) ? page.sections : [],
    payload,
    seo: page.seo || {},
    status: page.status || "draft",
    approved: Boolean(page.approved),
    approvalFlags: Array.isArray(page.approvalFlags) ? page.approvalFlags : [],
  };
}

export function createCmsRepository({
  Category = CategoryModel,
  Product = ProductModel,
  Post = PostModel,
  Page = PageModel,
  Settings = SiteSettingsModel,
  Media = MediaAssetModel,
  Redirect = RedirectRuleModel,
  Revision = ContentRevisionModel,
  Enquiry = EnquiryModel,
} = {}) {
  const ensurers = [
    createIndexEnsurer(Category),
    createIndexEnsurer(Product),
    createIndexEnsurer(Post),
    createIndexEnsurer(Page),
    createIndexEnsurer(Settings),
    createIndexEnsurer(Media),
    createIndexEnsurer(Redirect),
    createIndexEnsurer(Revision),
  ];

  async function ensureAllIndexes() {
    await Promise.all(ensurers.map((fn) => fn()));
  }

  async function loadCatalogueSnapshot() {
    await ensureAllIndexes();
    const [settingsDoc, pageDocs, categoryDocs, productDocs, postDocs] =
      await Promise.all([
        Settings.findOne({ key: "default" }).lean(),
        Page.find({}).lean(),
        Category.find({}).sort({ sortOrder: 1, slug: 1 }).lean(),
        Product.find({}).sort({ sortOrder: 1, id: 1 }).lean(),
        Post.find({}).sort({ id: 1 }).lean(),
      ]);

    const pages = {};
    for (const pageDoc of pageDocs) {
      const unwrapped = unwrapPageDocument(pageDoc);
      pages[unwrapped.key] = unwrapped;
    }

    return {
      schemaVersion: 1,
      datasetStage: "approved",
      settings: settingsDoc ? stripMongoMeta(settingsDoc) : null,
      pages,
      categories: categoryDocs.map(stripMongoMeta),
      products: productDocs.map(stripMongoMeta),
      posts: postDocs.map(stripMongoMeta),
    };
  }

  async function listCategories() {
    await ensureAllIndexes();
    const docs = await Category.find({}).sort({ sortOrder: 1, slug: 1 }).lean();
    return docs.map(stripMongoMeta);
  }

  async function findCategoryById(id) {
    await ensureAllIndexes();
    return stripMongoMeta(await Category.findOne({ id }).lean());
  }

  async function findCategoryBySlug(slug) {
    await ensureAllIndexes();
    return stripMongoMeta(await Category.findOne({ slug: String(slug).toLowerCase() }).lean());
  }

  async function createCategory(data) {
    await ensureAllIndexes();
    const created = await Category.create({ ...data, version: 1 });
    return stripMongoMeta(created);
  }

  async function updateCategoryWithVersion(id, expectedVersion, setFields) {
    await ensureAllIndexes();
    const updated = await Category.findOneAndUpdate(
      { id, version: expectedVersion },
      { $set: setFields, $inc: { version: 1 } },
      { returnDocument: "after" }
    ).lean();
    return stripMongoMeta(updated);
  }

  async function deleteCategoryById(id, expectedVersion) {
    await ensureAllIndexes();
    const result = await Category.deleteOne({ id, version: expectedVersion });
    return result.deletedCount ?? 0;
  }

  async function countProductsByCategorySlug(categorySlug) {
    await ensureAllIndexes();
    return Product.countDocuments({ categorySlug });
  }

  async function cascadeCategorySlug(oldSlug, newSlug) {
    await ensureAllIndexes();
    const result = await Product.updateMany(
      { categorySlug: oldSlug },
      { $set: { categorySlug: newSlug }, $inc: { version: 1 } }
    );
    return result.modifiedCount ?? 0;
  }

  async function reorderCategories(orderedIds) {
    await ensureAllIndexes();
    const operations = orderedIds.map((id, index) => ({
      updateOne: {
        filter: { id },
        update: { $set: { sortOrder: index + 1 }, $inc: { version: 1 } },
      },
    }));
    if (operations.length > 0) {
      await Category.bulkWrite(operations);
    }
    return listCategories();
  }

  async function listProducts({ category = null, status = null } = {}) {
    await ensureAllIndexes();
    const filter = {};
    if (category) {
      filter.categorySlug = String(category).trim().toLowerCase();
    }
    if (status) {
      filter.status = status;
    }
    const docs = await Product.find(filter).sort({ sortOrder: 1, id: 1 }).lean();
    return docs.map(stripMongoMeta);
  }

  async function findProductById(id) {
    await ensureAllIndexes();
    return stripMongoMeta(await Product.findOne({ id }).lean());
  }

  async function findProductByLegacyPath(legacyPath) {
    await ensureAllIndexes();
    return stripMongoMeta(await Product.findOne({ legacyPath }).lean());
  }

  async function createProduct(data) {
    await ensureAllIndexes();
    const created = await Product.create({ ...data, version: 1 });
    return stripMongoMeta(created);
  }

  async function updateProductWithVersion(id, expectedVersion, setFields) {
    await ensureAllIndexes();
    const updated = await Product.findOneAndUpdate(
      { id, version: expectedVersion },
      { $set: setFields, $inc: { version: 1 } },
      { returnDocument: "after" }
    ).lean();
    return stripMongoMeta(updated);
  }

  async function deleteProductById(id, expectedVersion) {
    await ensureAllIndexes();
    const result = await Product.deleteOne({ id, version: expectedVersion });
    return result.deletedCount ?? 0;
  }

  async function reorderProducts(orderedIds) {
    await ensureAllIndexes();
    const operations = orderedIds.map((id, index) => ({
      updateOne: {
        filter: { id },
        update: { $set: { sortOrder: index + 1 }, $inc: { version: 1 } },
      },
    }));
    if (operations.length > 0) {
      await Product.bulkWrite(operations);
    }
    return listProducts();
  }

  async function hasEnquiryReferenceForProduct(productId) {
    if (!Enquiry?.db || Enquiry.db.readyState !== 1) {
      return false;
    }
    const existing = await Enquiry.exists({ productId });
    return Boolean(existing);
  }

  async function listPosts({ status = null } = {}) {
    await ensureAllIndexes();
    const filter = status ? { status } : {};
    const docs = await Post.find(filter).sort({ updatedAt: -1, id: 1 }).lean();
    return docs.map(stripMongoMeta);
  }

  async function findPostById(id) {
    await ensureAllIndexes();
    return stripMongoMeta(await Post.findOne({ id }).lean());
  }

  async function findPostBySlug(slug) {
    await ensureAllIndexes();
    return stripMongoMeta(await Post.findOne({ slug: String(slug).toLowerCase() }).lean());
  }

  async function createPost(data) {
    await ensureAllIndexes();
    const created = await Post.create({ ...data, version: 1 });
    return stripMongoMeta(created);
  }

  async function updatePostWithVersion(id, expectedVersion, setFields) {
    await ensureAllIndexes();
    const updated = await Post.findOneAndUpdate(
      { id, version: expectedVersion },
      { $set: setFields, $inc: { version: 1 } },
      { returnDocument: "after" }
    ).lean();
    return stripMongoMeta(updated);
  }

  async function deletePostById(id, expectedVersion) {
    await ensureAllIndexes();
    const result = await Post.deleteOne({ id, version: expectedVersion });
    return result.deletedCount ?? 0;
  }

  async function listPages() {
    await ensureAllIndexes();
    const docs = await Page.find({}).sort({ key: 1 }).lean();
    return docs.map(unwrapPageDocument);
  }

  async function findPageByKey(key) {
    await ensureAllIndexes();
    return unwrapPageDocument(await Page.findOne({ key }).lean());
  }

  async function upsertPageWithVersion(key, expectedVersion, packedFields) {
    await ensureAllIndexes();
    if (expectedVersion === null || expectedVersion === undefined) {
      const existing = await Page.findOne({ key }).lean();
      if (existing) {
        return null;
      }
      const created = await Page.create({ ...packedFields, key, version: 1 });
      return unwrapPageDocument(created);
    }
    const updated = await Page.findOneAndUpdate(
      { key, version: expectedVersion },
      { $set: packedFields, $inc: { version: 1 } },
      { returnDocument: "after" }
    ).lean();
    return unwrapPageDocument(updated);
  }

  async function findSettings() {
    await ensureAllIndexes();
    return stripMongoMeta(await Settings.findOne({ key: "default" }).lean());
  }

  async function upsertSettingsWithVersion(expectedVersion, setFields) {
    await ensureAllIndexes();
    if (expectedVersion === null || expectedVersion === undefined) {
      const existing = await Settings.findOne({ key: "default" }).lean();
      if (existing) {
        return null;
      }
      const created = await Settings.create({ ...setFields, key: "default", version: 1 });
      return stripMongoMeta(created);
    }
    const updated = await Settings.findOneAndUpdate(
      { key: "default", version: expectedVersion },
      { $set: setFields, $inc: { version: 1 } },
      { returnDocument: "after" }
    ).lean();
    return stripMongoMeta(updated);
  }

  async function listMedia({ page = 1, limit = 50 } = {}) {
    await ensureAllIndexes();
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(Math.max(1, Number(limit) || 50), 100);
    const [docs, total] = await Promise.all([
      Media.find({})
        .sort({ createdAt: -1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit)
        .lean(),
      Media.countDocuments({}),
    ]);
    return {
      items: docs.map(stripMongoMeta),
      total,
      page: safePage,
      limit: safeLimit,
    };
  }

  async function findMediaById(id) {
    await ensureAllIndexes();
    return stripMongoMeta(await Media.findOne({ id }).lean());
  }

  async function findMediaBySrc(src) {
    await ensureAllIndexes();
    return stripMongoMeta(await Media.findOne({ src }).lean());
  }

  async function createMedia(data) {
    await ensureAllIndexes();
    const created = await Media.create({ ...data, version: 1 });
    return stripMongoMeta(created);
  }

  async function updateMediaAltWithVersion(id, expectedVersion, alt) {
    await ensureAllIndexes();
    const updated = await Media.findOneAndUpdate(
      { id, version: expectedVersion },
      { $set: { alt }, $inc: { version: 1 } },
      { returnDocument: "after" }
    ).lean();
    return stripMongoMeta(updated);
  }

  async function deleteMediaById(id) {
    await ensureAllIndexes();
    const result = await Media.deleteOne({ id });
    return result.deletedCount ?? 0;
  }

  async function collectAllMediaReferenceMap() {
    const snapshot = await loadCatalogueSnapshot();
    const refs = collectMediaReferences(snapshot);
    const map = new Map();
    for (const ref of refs) {
      if (!map.has(ref.src)) {
        map.set(ref.src, []);
      }
      map.get(ref.src).push({
        ownerType: ref.ownerType,
        ownerId: ref.ownerId,
        fieldPath: ref.fieldPath,
      });
    }
    return map;
  }

  async function listRedirects() {
    await ensureAllIndexes();
    const docs = await Redirect.find({}).sort({ updatedAt: -1 }).lean();
    return docs.map(stripMongoMeta);
  }

  async function findRedirectByFromPath(fromPath) {
    await ensureAllIndexes();
    return stripMongoMeta(await Redirect.findOne({ fromPath }).lean());
  }

  async function recordRedirect({ fromPath, toPath, entityType, entityId }) {
    await ensureAllIndexes();
    if (!fromPath || !toPath || fromPath === toPath) {
      return null;
    }

    await Redirect.deleteOne({ fromPath: toPath });
    await Redirect.updateMany(
      { toPath: fromPath, fromPath: { $ne: toPath } },
      { $set: { toPath, entityType, entityId } }
    );

    const updated = await Redirect.findOneAndUpdate(
      { fromPath },
      {
        $set: {
          toPath,
          entityType,
          entityId,
          statusCode: 308,
        },
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    ).lean();
    return stripMongoMeta(updated);
  }

  async function appendRevision(entry) {
    await ensureAllIndexes();
    const created = await Revision.create({
      entityType: entry.entityType,
      entityId: entry.entityId,
      action: entry.action,
      version: entry.version ?? 1,
      actorId: entry.actor?.id ?? null,
      actorEmail: entry.actor?.email ?? null,
      actorRole: entry.actor?.role ?? null,
      summary: String(entry.summary || "").slice(0, 300),
      changedFields: Array.isArray(entry.changedFields)
        ? entry.changedFields.slice(0, 40)
        : [],
    });
    return stripMongoMeta(created);
  }

  async function listRevisions({ entityTypes = null, entityType = null, entityId = null, page = 1, limit = 50 } = {}) {
    await ensureAllIndexes();
    const filter = {};
    if (Array.isArray(entityTypes)) {
      filter.entityType = { $in: entityTypes };
    }
    if (entityType) {
      filter.entityType =
        Array.isArray(entityTypes) && !entityTypes.includes(entityType)
          ? { $in: [] }
          : entityType;
    }
    if (entityId) {
      filter.entityId = entityId;
    }
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(Math.max(1, Number(limit) || 50), 100);
    const [docs, total] = await Promise.all([
      Revision.find(filter)
        .sort({ createdAt: -1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit)
        .lean(),
      Revision.countDocuments(filter),
    ]);
    return {
      items: docs.map(stripMongoMeta),
      total,
      page: safePage,
      limit: safeLimit,
    };
  }

  async function listAdminEnquiries({ status = null, source = null, search = null, page = 1, limit = 25 } = {}) {
    const filter = {};
    if (status) {
      filter.status = status;
    }
    if (source) {
      filter.source = source;
    }
    if (search && String(search).trim() !== "") {
      const escaped = String(search)
        .trim()
        .slice(0, 80)
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      filter.$or = [
        { id: regex },
        { email: regex },
        { name: regex },
        { subject: regex },
        { productNameSnapshot: regex },
        { productId: regex },
      ];
    }
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(Math.max(1, Number(limit) || 25), 100);
    const [docs, total] = await Promise.all([
      Enquiry.find(filter)
        .sort({ createdAt: -1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit)
        .lean(),
      Enquiry.countDocuments(filter),
    ]);
    return { docs, total, page: safePage, limit: safeLimit };
  }

  async function findAdminEnquiryById(id) {
    return Enquiry.findOne({ id }).lean();
  }

  async function updateEnquiryStatusWithVersion(id, expectedVersion, status) {
    const query =
      expectedVersion === 1
        ? { id, $or: [{ version: 1 }, { version: { $exists: false } }] }
        : { id, version: expectedVersion };
    return Enquiry.findOneAndUpdate(
      query,
      { $set: { status }, $inc: { version: 1 } },
      { returnDocument: "after" }
    ).lean();
  }

  return {
    ensureAllIndexes,
    loadCatalogueSnapshot,
    listCategories,
    findCategoryById,
    findCategoryBySlug,
    createCategory,
    updateCategoryWithVersion,
    deleteCategoryById,
    countProductsByCategorySlug,
    cascadeCategorySlug,
    reorderCategories,
    listProducts,
    findProductById,
    findProductByLegacyPath,
    createProduct,
    updateProductWithVersion,
    deleteProductById,
    reorderProducts,
    hasEnquiryReferenceForProduct,
    listPosts,
    findPostById,
    findPostBySlug,
    createPost,
    updatePostWithVersion,
    deletePostById,
    listPages,
    findPageByKey,
    upsertPageWithVersion,
    findSettings,
    upsertSettingsWithVersion,
    listMedia,
    findMediaById,
    findMediaBySrc,
    createMedia,
    updateMediaAltWithVersion,
    deleteMediaById,
    collectAllMediaReferenceMap,
    listRedirects,
    findRedirectByFromPath,
    recordRedirect,
    appendRevision,
    listRevisions,
    listAdminEnquiries,
    findAdminEnquiryById,
    updateEnquiryStatusWithVersion,
  };
}
