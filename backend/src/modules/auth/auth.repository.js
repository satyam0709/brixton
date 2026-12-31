import crypto from "node:crypto";
import { AdminPasswordResetModel } from "./adminPasswordReset.model.js";
import { AdminSessionModel } from "./adminSession.model.js";
import { AdminUserModel, serializeAdminUser } from "./adminUser.model.js";

export function hashSessionToken(rawToken) {
  return crypto.createHash("sha256").update(String(rawToken || "")).digest("hex");
}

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

export function createAuthRepository({
  UserModel = AdminUserModel,
  SessionModel = AdminSessionModel,
  PasswordResetModel = AdminPasswordResetModel,
} = {}) {
  const ensureUserIndexes = createIndexEnsurer(UserModel);
  const ensureSessionIndexes = createIndexEnsurer(SessionModel);
  const ensurePasswordResetIndexes = createIndexEnsurer(PasswordResetModel);

  async function ensureAllIndexes() {
    await Promise.all([
      ensureUserIndexes(),
      ensureSessionIndexes(),
      ensurePasswordResetIndexes(),
    ]);
  }

  async function countActiveAdmins() {
    await ensureUserIndexes();
    return UserModel.countDocuments({ role: "admin", active: true });
  }

  async function findUserByEmailWithHash(email) {
    await ensureUserIndexes();
    const normalizedEmail = String(email || "").trim().toLowerCase();
    if (!normalizedEmail) {
      return null;
    }
    return UserModel.findOne({ email: normalizedEmail }).lean();
  }

  async function findUserById(id) {
    await ensureUserIndexes();
    const document = await UserModel.findOne({ id }).lean();
    return serializeAdminUser(document);
  }

  async function listUsers() {
    await ensureUserIndexes();
    const documents = await UserModel.find({}).sort({ createdAt: 1 }).lean();
    return documents.map(serializeAdminUser);
  }

  async function createUser({ email, name, passwordHash, role, active = true }) {
    await ensureUserIndexes();
    const created = await UserModel.create({
      email: String(email || "").trim().toLowerCase(),
      name: String(name || "").trim(),
      passwordHash,
      role,
      active: Boolean(active),
    });
    return serializeAdminUser(created);
  }

  async function updateUserLastLogin(id, at) {
    await ensureUserIndexes();
    await UserModel.updateOne({ id }, { $set: { lastLoginAt: at } });
  }

  async function setUserActiveByEmail(email, active) {
    await ensureUserIndexes();
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const updated = await UserModel.findOneAndUpdate(
      { email: normalizedEmail },
      { $set: { active: Boolean(active) } },
      { returnDocument: "after" }
    ).lean();
    return serializeAdminUser(updated);
  }

  async function createSession({
    userId,
    tokenHash,
    csrfNonce,
    expiresAt,
    idleExpiresAt,
    lastSeenAt,
    userAgentHint = null,
  }) {
    await ensureSessionIndexes();
    const created = await SessionModel.create({
      userId,
      tokenHash,
      csrfNonce,
      expiresAt,
      idleExpiresAt,
      lastSeenAt,
      userAgentHint,
    });
    return created.toObject();
  }

  async function findSessionByTokenHash(tokenHash) {
    await ensureSessionIndexes();
    return SessionModel.findOne({ tokenHash }).lean();
  }

  async function touchSession(id, { lastSeenAt, idleExpiresAt }) {
    await ensureSessionIndexes();
    await SessionModel.updateOne(
      { id },
      { $set: { lastSeenAt, idleExpiresAt } }
    );
  }

  async function deleteSessionById(id) {
    await ensureSessionIndexes();
    const result = await SessionModel.deleteOne({ id });
    return result.deletedCount ?? 0;
  }

  async function deleteSessionsForUser(userId) {
    await ensureSessionIndexes();
    const result = await SessionModel.deleteMany({ userId });
    return result.deletedCount ?? 0;
  }

  async function updateUserPasswordHash(id, passwordHash) {
    await ensureUserIndexes();
    const updated = await UserModel.findOneAndUpdate(
      { id },
      { $set: { passwordHash } },
      { returnDocument: "after" }
    ).lean();
    return serializeAdminUser(updated);
  }

  async function invalidatePasswordResetsForUser(userId, at) {
    await ensurePasswordResetIndexes();
    await PasswordResetModel.updateMany(
      { userId, usedAt: null },
      { $set: { usedAt: at } }
    );
  }

  async function createPasswordReset({
    userId,
    tokenHash,
    expiresAt,
    requestedIpHint = null,
  }) {
    await ensurePasswordResetIndexes();
    const created = await PasswordResetModel.create({
      userId,
      tokenHash,
      expiresAt,
      requestedIpHint,
    });
    return created.toObject();
  }

  async function findActivePasswordResetByTokenHash(tokenHash, now) {
    await ensurePasswordResetIndexes();
    return PasswordResetModel.findOne({
      tokenHash,
      usedAt: null,
      expiresAt: { $gt: now },
    }).lean();
  }

  async function consumePasswordResetByTokenHash(tokenHash, now) {
    await ensurePasswordResetIndexes();
    return PasswordResetModel.findOneAndUpdate(
      {
        tokenHash,
        usedAt: null,
        expiresAt: { $gt: now },
      },
      { $set: { usedAt: now } },
      { returnDocument: "after" }
    ).lean();
  }

  return {
    ensureAllIndexes,
    countActiveAdmins,
    findUserByEmailWithHash,
    findUserById,
    listUsers,
    createUser,
    updateUserLastLogin,
    updateUserPasswordHash,
    setUserActiveByEmail,
    createSession,
    findSessionByTokenHash,
    touchSession,
    deleteSessionById,
    deleteSessionsForUser,
    invalidatePasswordResetsForUser,
    createPasswordReset,
    findActivePasswordResetByTokenHash,
    consumePasswordResetByTokenHash,
  };
}
