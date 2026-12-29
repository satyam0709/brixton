export const ADMIN_ROLES = Object.freeze(["admin", "editor", "enquiry_reviewer"]);

export const PERMISSIONS = Object.freeze({
  SESSION_READ: "session:read",
  CATALOGUE_READ: "catalogue:read",
  CATALOGUE_WRITE: "catalogue:write",
  ENQUIRIES_READ: "enquiries:read",
  ENQUIRIES_WRITE: "enquiries:write",
  SETTINGS_WRITE: "settings:write",
  USERS_MANAGE: "users:manage",
});

const ROLE_PERMISSIONS = Object.freeze({
  admin: Object.freeze([
    PERMISSIONS.SESSION_READ,
    PERMISSIONS.CATALOGUE_READ,
    PERMISSIONS.CATALOGUE_WRITE,
    PERMISSIONS.ENQUIRIES_READ,
    PERMISSIONS.ENQUIRIES_WRITE,
    PERMISSIONS.SETTINGS_WRITE,
    PERMISSIONS.USERS_MANAGE,
  ]),
  editor: Object.freeze([
    PERMISSIONS.SESSION_READ,
    PERMISSIONS.CATALOGUE_READ,
    PERMISSIONS.CATALOGUE_WRITE,
  ]),
  enquiry_reviewer: Object.freeze([
    PERMISSIONS.SESSION_READ,
    PERMISSIONS.ENQUIRIES_READ,
    PERMISSIONS.ENQUIRIES_WRITE,
  ]),
});

const ADMIN_ROLE_SET = new Set(ADMIN_ROLES);

export function isValidAdminRole(role) {
  return typeof role === "string" && ADMIN_ROLE_SET.has(role);
}

export function getPermissionsForRole(role) {
  if (!isValidAdminRole(role)) {
    return [];
  }
  return [...ROLE_PERMISSIONS[role]];
}

export function roleHasPermission(role, permission) {
  if (!isValidAdminRole(role) || typeof permission !== "string") {
    return false;
  }
  return ROLE_PERMISSIONS[role].includes(permission);
}
