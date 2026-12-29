import { hashPassword, validatePasswordStrength } from "./password.js";
import { ADMIN_ROLES, isValidAdminRole } from "./roles.js";

const EMAIL_PATTERN =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;

function parseProvisionArgs(argv = []) {
  const options = {
    email: null,
    name: "Administrator",
    role: "admin",
    allowAdditional: false,
    passwordStdin: false,
    deactivateEmail: null,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--password-stdin") {
      options.passwordStdin = true;
    } else if (
      token === "-p" ||
      token.startsWith("-p=") ||
      (token.startsWith("--password") && token !== "--password-stdin")
    ) {
      throw new Error(
        "Passwords must not be passed as command-line arguments. Use ADMIN_BOOTSTRAP_PASSWORD or --password-stdin."
      );
    } else if (token === "--allow-additional") {
      options.allowAdditional = true;
    } else if (token === "--email" && argv[index + 1]) {
      options.email = String(argv[index + 1]).trim().toLowerCase();
      index += 1;
    } else if (token === "--name" && argv[index + 1]) {
      options.name = String(argv[index + 1]).trim();
      index += 1;
    } else if (token === "--role" && argv[index + 1]) {
      options.role = String(argv[index + 1]).trim().toLowerCase();
      index += 1;
    } else if (token === "--deactivate" && argv[index + 1]) {
      options.deactivateEmail = String(argv[index + 1]).trim().toLowerCase();
      index += 1;
    } else {
      throw new Error(`Unknown or incomplete argument: ${token}`);
    }
  }

  return options;
}

export async function runAdminProvision({
  argv = [],
  env = process.env,
  stdinPassword = null,
  authRepository,
}) {
  if (!authRepository) {
    throw new Error("authRepository is required");
  }

  const options = parseProvisionArgs(argv);

  if (options.deactivateEmail) {
    const updatedUser = await authRepository.setUserActiveByEmail(
      options.deactivateEmail,
      false
    );
    if (!updatedUser) {
      throw new Error(`No staff account found for ${options.deactivateEmail}`);
    }
    const revokedSessions = await authRepository.deleteSessionsForUser(updatedUser.id);
    return {
      ok: true,
      action: "deactivated",
      email: updatedUser.email,
      revokedSessions,
    };
  }

  if (!options.email || !EMAIL_PATTERN.test(options.email) || options.email.length > 254) {
    throw new Error("A valid --email address is required");
  }

  if (!options.name || options.name.length > 100) {
    throw new Error("--name must be between 1 and 100 characters");
  }

  if (!isValidAdminRole(options.role)) {
    throw new Error(`--role must be one of: ${ADMIN_ROLES.join(", ")}`);
  }

  let plainPassword = "";
  if (options.passwordStdin) {
    plainPassword = typeof stdinPassword === "string" ? stdinPassword.replace(/[\r\n]+$/, "") : "";
  } else if (typeof env.ADMIN_BOOTSTRAP_PASSWORD === "string") {
    plainPassword = env.ADMIN_BOOTSTRAP_PASSWORD;
    delete env.ADMIN_BOOTSTRAP_PASSWORD;
  }

  if (!plainPassword) {
    throw new Error(
      "Bootstrap password is required via ADMIN_BOOTSTRAP_PASSWORD or --password-stdin; no default password is permitted"
    );
  }

  const strengthErrors = validatePasswordStrength(plainPassword, { email: options.email });
  if (strengthErrors.length > 0) {
    throw new Error(`Password policy rejected: ${strengthErrors.join("; ")}`);
  }

  const activeAdminCount = await authRepository.countActiveAdmins();
  if (activeAdminCount > 0 && !options.allowAdditional) {
    throw new Error(
      "An active administrator already exists. Pass --allow-additional to provision another staff account"
    );
  }

  const existing = await authRepository.findUserByEmailWithHash(options.email);
  if (existing) {
    throw new Error("An account with that email already exists");
  }

  const passwordHash = await hashPassword(plainPassword);
  plainPassword = "";

  const admin = await authRepository.createUser({
    email: options.email,
    name: options.name,
    passwordHash,
    role: options.role,
    active: true,
  });

  return {
    ok: true,
    action: "created",
    admin,
  };
}
