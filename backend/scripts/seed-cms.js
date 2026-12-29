import { connectDatabase, disconnectDatabase } from "../src/config/db.js";
import { getEnv, redactMongoUri } from "../src/config/env.js";
import { createCmsRepository } from "../src/modules/cms/cms.repository.js";
import { runCmsSeed } from "../src/modules/cms/cms.seed.js";

async function main() {
  const env = getEnv(process.env, { requireExplicitMongoUri: true });
  await connectDatabase(env.mongodbUri, {
    connectTimeoutMs: env.dbConnectTimeoutMs,
  });

  try {
    const cmsRepository = createCmsRepository();
    const report = await runCmsSeed({
      argv: process.argv.slice(2),
      nodeEnv: env.nodeEnv,
      cmsRepository,
    });
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await disconnectDatabase();
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`CMS seed failed: ${redactMongoUri(message)}`);
  process.exit(1);
});
