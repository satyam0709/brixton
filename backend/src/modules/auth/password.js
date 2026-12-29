import crypto from "node:crypto";

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEY_LENGTH = 64;
const SCRYPT_SALT_LENGTH = 16;
const SCRYPT_MAX_MEM = 32 * 1024 * 1024;
const MAX_PASSWORD_BYTES = 256;
const CONTROL_PATTERN = /[\x00-\x1F\x7F]/;
const WEAK_SUBSTRINGS = [
  "password",
  "admin123",
  "qwerty",
  "brixton",
  "changeme",
  "12345678",
];

let dummyHashPromise = null;

function scryptAsync(passwordBuffer, saltBuffer, keyLength, options) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(passwordBuffer, saltBuffer, keyLength, options, (error, derivedKey) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(derivedKey);
    });
  });
}

export async function hashPassword(plainPassword) {
  if (typeof plainPassword !== "string") {
    throw new Error("Password must be a string");
  }
  const passwordBuffer = Buffer.from(plainPassword, "utf8");
  if (passwordBuffer.length < 1 || passwordBuffer.length > MAX_PASSWORD_BYTES) {
    throw new Error("Password must be between 1 and 256 UTF-8 bytes");
  }

  const saltBuffer = crypto.randomBytes(SCRYPT_SALT_LENGTH);
  const derivedKey = await scryptAsync(passwordBuffer, saltBuffer, SCRYPT_KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: SCRYPT_MAX_MEM,
  });

  return [
    "scrypt",
    String(SCRYPT_N),
    String(SCRYPT_R),
    String(SCRYPT_P),
    saltBuffer.toString("base64url"),
    derivedKey.toString("base64url"),
  ].join("$");
}

function parseScryptHash(storedHash) {
  if (typeof storedHash !== "string") {
    return null;
  }
  const parts = storedHash.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") {
    return null;
  }

  const nValue = Number(parts[1]);
  const rValue = Number(parts[2]);
  const pValue = Number(parts[3]);
  if (
    !Number.isInteger(nValue) ||
    !Number.isInteger(rValue) ||
    !Number.isInteger(pValue) ||
    nValue < 1024 ||
    nValue > 65536 ||
    (nValue & (nValue - 1)) !== 0 ||
    rValue < 1 ||
    rValue > 16 ||
    pValue < 1 ||
    pValue > 4
  ) {
    return null;
  }

  if (!parts[4] || !parts[5]) {
    return null;
  }

  const saltBuffer = Buffer.from(parts[4], "base64url");
  const expectedKey = Buffer.from(parts[5], "base64url");
  if (saltBuffer.length < 8 || expectedKey.length < 16 || expectedKey.length > 128) {
    return null;
  }

  return {
    nValue,
    rValue,
    pValue,
    saltBuffer,
    expectedKey,
  };
}

export async function verifyPassword(plainPassword, storedHash) {
  if (typeof plainPassword !== "string") {
    return false;
  }
  const passwordBuffer = Buffer.from(plainPassword, "utf8");
  if (passwordBuffer.length < 1 || passwordBuffer.length > MAX_PASSWORD_BYTES) {
    return false;
  }

  const parsed = parseScryptHash(storedHash);
  if (!parsed) {
    return false;
  }

  try {
    const derivedKey = await scryptAsync(
      passwordBuffer,
      parsed.saltBuffer,
      parsed.expectedKey.length,
      {
        N: parsed.nValue,
        r: parsed.rValue,
        p: parsed.pValue,
        maxmem: SCRYPT_MAX_MEM,
      }
    );
    if (derivedKey.length !== parsed.expectedKey.length) {
      return false;
    }
    return crypto.timingSafeEqual(derivedKey, parsed.expectedKey);
  } catch {
    return false;
  }
}

export async function verifyDummyPassword(plainPassword) {
  if (!dummyHashPromise) {
    dummyHashPromise = hashPassword(crypto.randomBytes(24).toString("base64url"));
  }
  const dummyHash = await dummyHashPromise;
  await verifyPassword(typeof plainPassword === "string" ? plainPassword : "x", dummyHash);
  return false;
}

export function validatePasswordStrength(plainPassword, { email = "" } = {}) {
  const errors = [];
  if (typeof plainPassword !== "string") {
    return ["Password must be a string"];
  }

  if (CONTROL_PATTERN.test(plainPassword)) {
    errors.push("Password must not contain control characters");
  }
  if (plainPassword.length < 12 || plainPassword.length > 128) {
    errors.push("Password must be between 12 and 128 characters");
  }
  if (Buffer.byteLength(plainPassword, "utf8") > MAX_PASSWORD_BYTES) {
    errors.push("Password must be at most 256 UTF-8 bytes");
  }
  if (!/[A-Za-z]/.test(plainPassword)) {
    errors.push("Password must contain at least one letter");
  }
  if (!/[^A-Za-z\s]/.test(plainPassword)) {
    errors.push("Password must contain at least one digit or symbol");
  }
  if (plainPassword.length > 0 && new Set(plainPassword).size <= 1) {
    errors.push("Password must not repeat a single character");
  }

  const lowerPassword = plainPassword.toLowerCase();
  for (const weakTerm of WEAK_SUBSTRINGS) {
    if (lowerPassword.includes(weakTerm)) {
      errors.push("Password must not contain common weak words or sequences");
      break;
    }
  }

  if (typeof email === "string" && email.includes("@")) {
    const localPart = email.split("@")[0].trim().toLowerCase();
    if (localPart.length >= 3 && lowerPassword.includes(localPart)) {
      errors.push("Password must not contain the account email prefix");
    }
  }

  return errors;
}
