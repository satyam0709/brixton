import { connectDatabase, disconnectDatabase } from "../src/config/db.js";
import { getEnv, redactMongoUri } from "../src/config/env.js";
import {
  inspectFailedEnquiryJobs,
  requeueFailedEnquiryJob,
} from "../src/modules/enquiries/enquiry.operator.js";
import { createEnquiryRepository } from "../src/modules/enquiries/enquiry.repository.js";

function parseArgs(argv) {
  const options = {
    includeRetrying: false,
    limit: 50,
    requeueId: null,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--include-retrying") {
      options.includeRetrying = true;
    } else if (token === "--limit" && argv[index + 1]) {
      options.limit = Number(argv[index + 1]);
      index += 1;
    } else if (token === "--requeue" && argv[index + 1]) {
      options.requeueId = argv[index + 1].trim();
      index += 1;
    } else {
      throw new Error(`Unknown or incomplete argument: ${token}`);
    }
  }

  return options;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const env = getEnv(process.env, { requireExplicitMongoUri: true });
  await connectDatabase(env.mongodbUri, {
    connectTimeoutMs: env.dbConnectTimeoutMs,
  });

  try {
    const enquiryRepository = createEnquiryRepository();
    if (options.requeueId) {
      const requeued = await requeueFailedEnquiryJob({
        enquiryRepository,
        enquiryId: options.requeueId,
      });
      if (!requeued) {
        console.error(
          JSON.stringify({
            ok: false,
            error: `No failed mail job found for enquiry ${options.requeueId}`,
          })
        );
        process.exitCode = 1;
        return;
      }
      console.log(JSON.stringify({ ok: true, requeued }, null, 2));
      return;
    }

    const report = await inspectFailedEnquiryJobs({
      enquiryRepository,
      includeRetrying: options.includeRetrying,
      limit: options.limit,
    });
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await disconnectDatabase();
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Operator inspection failed: ${redactMongoUri(message)}`);
  process.exit(1);
});
