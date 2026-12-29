import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { AppError } from "../../middleware/errors.js";
import { inspectRasterImageBuffer } from "./imageInspector.js";

const SAFE_UPLOAD_FILE_PATTERN = /^med_[a-f0-9]{32}\.(?:webp|png|jpg)$/;

export function resolveSafeUploadPath(uploadDir, fileName) {
  if (!SAFE_UPLOAD_FILE_PATTERN.test(String(fileName || ""))) {
    return null;
  }
  const resolvedRoot = path.resolve(uploadDir);
  const candidate = path.resolve(resolvedRoot, fileName);
  if (!candidate.startsWith(`${resolvedRoot}${path.sep}`)) {
    return null;
  }
  return candidate;
}

export function createMediaService({
  cmsRepository,
  uploadDir,
  maxBytes = 5242880,
  databaseConnection,
}) {
  function assertDbReady() {
    if (!databaseConnection || databaseConnection.readyState !== 1) {
      throw new AppError({
        statusCode: 503,
        code: "SERVICE_UNAVAILABLE",
        message: "Media database is currently unavailable",
      });
    }
  }

  async function uploadMedia({ buffer, contentType, alt = "", actor }) {
    assertDbReady();
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
      throw new AppError({
        statusCode: 422,
        code: "INVALID_MEDIA_FORMAT",
        message: "Image binary payload is required",
      });
    }
    if (buffer.length > maxBytes) {
      throw new AppError({
        statusCode: 413,
        code: "PAYLOAD_TOO_LARGE",
        message: `Uploaded image exceeds max size of ${maxBytes} bytes`,
      });
    }

    const inspected = inspectRasterImageBuffer(buffer, contentType);
    const id = `med_${crypto.randomUUID().replaceAll("-", "")}`;
    const fileName = `${id}.${inspected.extension}`;
    const targetPath = resolveSafeUploadPath(uploadDir, fileName);
    if (!targetPath) {
      throw new AppError({
        statusCode: 500,
        code: "MEDIA_STORAGE_ERROR",
        message: "Unable to resolve safe upload path",
      });
    }

    fs.mkdirSync(uploadDir, { recursive: true });
    const tempPath = `${targetPath}.tmp`;
    fs.writeFileSync(tempPath, buffer);
    fs.renameSync(tempPath, targetPath);

    const safeAlt = String(alt || "").replace(/[\x00-\x1F\x7F]/g, "").trim().slice(0, 240);
    let created;
    try {
      created = await cmsRepository.createMedia({
        id,
        fileName,
        src: `/media/uploads/${fileName}`,
        mimeType: inspected.mimeType,
        extension: inspected.extension,
        byteSize: inspected.byteSize,
        width: inspected.width,
        height: inspected.height,
        alt: safeAlt,
        sha256: inspected.sha256,
        uploadedBy: actor?.id ?? null,
      });
    } catch (error) {
      if (fs.existsSync(targetPath)) {
        fs.unlinkSync(targetPath);
      }
      throw error;
    }

    await cmsRepository.appendRevision({
      entityType: "media",
      entityId: created.id,
      action: "upload",
      version: created.version,
      actor,
      summary: `Uploaded ${created.mimeType} (${created.width}x${created.height})`,
      changedFields: ["file", "alt"],
    });

    return {
      data: {
        ...created,
        referenceCount: 0,
        references: [],
      },
    };
  }

  async function listMedia({ page = 1, limit = 50 } = {}) {
    assertDbReady();
    const [listing, refMap] = await Promise.all([
      cmsRepository.listMedia({ page, limit }),
      cmsRepository.collectAllMediaReferenceMap(),
    ]);
    const data = listing.items.map((item) => {
      const refs = refMap.get(item.src) || [];
      return {
        ...item,
        referenceCount: refs.length,
        references: refs,
      };
    });
    return {
      data,
      meta: {
        total: listing.total,
        page: listing.page,
        limit: listing.limit,
      },
    };
  }

  async function updateMediaAlt({ id, alt, expectedVersion, actor }) {
    assertDbReady();
    const existing = await cmsRepository.findMediaById(id);
    if (!existing) {
      throw new AppError({
        statusCode: 404,
        code: "NOT_FOUND",
        message: "Media asset not found",
      });
    }
    if (existing.version !== expectedVersion) {
      throw new AppError({
        statusCode: 409,
        code: "VERSION_CONFLICT",
        message: "Media asset was modified by another session. Reload and retry.",
      });
    }
    const updated = await cmsRepository.updateMediaAltWithVersion(id, expectedVersion, alt);
    if (!updated) {
      throw new AppError({
        statusCode: 409,
        code: "VERSION_CONFLICT",
        message: "Media asset was modified by another session. Reload and retry.",
      });
    }
    await cmsRepository.appendRevision({
      entityType: "media",
      entityId: updated.id,
      action: "update",
      version: updated.version,
      actor,
      summary: `Updated alt text for ${updated.fileName}`,
      changedFields: ["alt"],
    });
    return { data: updated };
  }

  async function deleteMedia({ id, actor }) {
    assertDbReady();
    const existing = await cmsRepository.findMediaById(id);
    if (!existing) {
      throw new AppError({
        statusCode: 404,
        code: "NOT_FOUND",
        message: "Media asset not found",
      });
    }
    const refMap = await cmsRepository.collectAllMediaReferenceMap();
    const references = refMap.get(existing.src) || [];
    if (references.length > 0) {
      throw new AppError({
        statusCode: 409,
        code: "MEDIA_IN_USE",
        message: `Cannot delete media asset while referenced by ${references.length} content field(s)`,
        details: { references },
      });
    }

    await cmsRepository.deleteMediaById(existing.id);
    const filePath = resolveSafeUploadPath(uploadDir, existing.fileName);
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    await cmsRepository.appendRevision({
      entityType: "media",
      entityId: existing.id,
      action: "delete",
      version: existing.version,
      actor,
      summary: `Deleted unreferenced media asset ${existing.fileName}`,
      changedFields: ["deleted"],
    });
    return { data: { deleted: true, id: existing.id } };
  }

  return {
    uploadMedia,
    listMedia,
    updateMediaAlt,
    deleteMedia,
  };
}
