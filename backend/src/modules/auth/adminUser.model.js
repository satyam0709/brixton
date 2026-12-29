import crypto from "node:crypto";
import mongoose from "mongoose";
import { ADMIN_ROLES, getPermissionsForRole } from "./roles.js";

const adminUserSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      default: () => `adm_${crypto.randomUUID().replaceAll("-", "")}`,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      required: true,
      enum: ADMIN_ROLES,
    },
    active: {
      type: Boolean,
      required: true,
      default: true,
      index: true,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    collection: "admin_users",
    timestamps: true,
    bufferCommands: false,
    autoCreate: false,
    autoIndex: false,
    versionKey: false,
  }
);

export const AdminUserModel =
  mongoose.models.AdminUser || mongoose.model("AdminUser", adminUserSchema);

export function serializeAdminUser(document) {
  if (!document) {
    return null;
  }
  const plain =
    typeof document.toObject === "function" ? document.toObject() : document;
  return {
    id: plain.id,
    email: plain.email,
    name: plain.name,
    role: plain.role,
    permissions: getPermissionsForRole(plain.role),
    active: Boolean(plain.active),
    lastLoginAt:
      plain.lastLoginAt instanceof Date
        ? plain.lastLoginAt.toISOString()
        : plain.lastLoginAt ?? null,
    createdAt:
      plain.createdAt instanceof Date
        ? plain.createdAt.toISOString()
        : plain.createdAt ?? null,
    updatedAt:
      plain.updatedAt instanceof Date
        ? plain.updatedAt.toISOString()
        : plain.updatedAt ?? null,
  };
}
