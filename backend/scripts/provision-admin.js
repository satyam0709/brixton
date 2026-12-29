import { connectDatabase, disconnectDatabase } from "../src/config/db.js";
import { getEnv, redactMongoUri } from "../src/config/env.js";
import { runAdminProvision } from "../src/modules/auth/auth.provision.js";
import { createAuthRepository } from "../src/modules/auth/auth.repository.js";

function readStdin() {
  return new Promise((resolve, reject) => {
    let data = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (chunk) => {
      data += chunk;
    });
    process.stdin.on("end", () => resolve(data));
    process.stdin.on("error", reject);
  });
}

async function main() {
  const argv = process.argv.slice(2);
  const needsStdin = argv.includes("--password-stdin");
  const stdinPassword = needsStdin ? await readStdin() : null;

  const env = getEnv(process.env, { requireExplicitMongoUri: true });
  await connectDatabase(env.mongodbUri, {
    connectTimeoutMs: env.dbConnectTimeoutMs,
  });

  try {
    const authRepository = createAuthRepository();
    const result = await runAdminProvision({
      argv,
      env: process.env,
      stdinPassword,
      authRepository,
    });
    console.log(JSON.stringify(result, null, 2));
  } finally {
    await disconnectDatabase();
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Admin provisioning failed: ${redactMongoUri(message)}`);
  process.exit(1);
});
