import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { createApp } from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/db.js";
import { getEnv, redactMongoUri } from "./config/env.js";
import {
  processDueEnquiryMailJobs,
  startEnquiryMailWorker,
} from "./jobs/sendEnquiries.js";
import { createCatalogueStore } from "./modules/catalogue/catalogueStore.js";
import { createCmsRepository } from "./modules/cms/cms.repository.js";
import { createMongoCatalogueStore } from "./modules/cms/mongoCatalogueStore.js";
import { createPublicContentService } from "./modules/content/publicContent.service.js";
import { createEnquiryRepository } from "./modules/enquiries/enquiry.repository.js";
import { createMailTransport } from "./modules/mail/mailTransport.js";

function closeHttpServer(httpServer, sockets, shutdownTimeoutMs) {
  return new Promise((resolve, reject) => {
    if (!httpServer.listening) {
      resolve();
      return;
    }

    let settled = false;
    const finish = (error) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(forceTimer);
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    };

    const forceTimer = setTimeout(() => {
      if (typeof httpServer.closeAllConnections === "function") {
        httpServer.closeAllConnections();
      }
      for (const socket of sockets) {
        socket.destroy();
      }
      finish(null);
    }, shutdownTimeoutMs);

    if (typeof forceTimer.unref === "function") {
      forceTimer.unref();
    }

    httpServer.close((error) => finish(error));
    if (typeof httpServer.closeIdleConnections === "function") {
      httpServer.closeIdleConnections();
    }
  });
}

export async function startServer({
  envSource = process.env,
  envOverrides = {},
  signalTarget = process,
  exitOnSignal = false,
  logger = console,
} = {}) {
  const validatedEnv = getEnv(envSource, { requireExplicitMongoUri: true });
  const env = { ...validatedEnv, ...envOverrides };

  await connectDatabase(env.mongodbUri, {
    connectTimeoutMs: env.dbConnectTimeoutMs,
  });

  const cmsRepository = createCmsRepository();
  const catalogueStore =
    env.contentStoreMode === "file"
      ? createCatalogueStore({
          catalogueFile: env.catalogueFile,
          nodeEnv: env.nodeEnv,
          allowPreviewContent: env.allowPreviewContent,
        })
      : createMongoCatalogueStore({
          cmsRepository,
          databaseConnection: mongoose.connection,
        });
  const contentService = createPublicContentService({
    catalogueStore,
    cmsRepository,
    nodeEnv: env.nodeEnv,
    allowPreviewContent: env.allowPreviewContent,
  });
  const enquiryRepository = createEnquiryRepository();
  const mailTransport = createMailTransport(env);
  const mailWorker = startEnquiryMailWorker({
    intervalMs: env.mailWorkerIntervalMs,
    runBatch: () =>
      processDueEnquiryMailJobs({
        enquiryRepository,
        contentService,
        mailTransport,
        env,
        logger,
      }),
    logger,
  });

  const app = createApp({
    ...env,
    cmsRepository,
    catalogueStore,
    enquiryRepository,
    mailTransport,
    onEnquiryCreated: () => mailWorker.trigger(),
  });
  const sockets = new Set();
  const httpServer = await new Promise((resolve, reject) => {
    const serverInstance = app.listen(env.port);
    const onError = (error) => {
      serverInstance.removeListener("listening", onListening);
      reject(error);
    };
    const onListening = () => {
      serverInstance.removeListener("error", onError);
      resolve(serverInstance);
    };
    serverInstance.once("error", onError);
    serverInstance.once("listening", onListening);
  });

  httpServer.on("connection", (socket) => {
    sockets.add(socket);
    socket.on("close", () => {
      sockets.delete(socket);
    });
  });

  const address = httpServer.address();
  const activePort = typeof address === "object" && address ? address.port : env.port;

  let shutdownPromise = null;

  const onSigint = () => {
    void shutdown("SIGINT");
  };
  const onSigterm = () => {
    void shutdown("SIGTERM");
  };

  function cleanupSignalListeners() {
    if (signalTarget && typeof signalTarget.removeListener === "function") {
      signalTarget.removeListener("SIGINT", onSigint);
      signalTarget.removeListener("SIGTERM", onSigterm);
    }
  }

  function shutdown(signal = "SIGTERM") {
    if (shutdownPromise) {
      return shutdownPromise;
    }
    cleanupSignalListeners();
    shutdownPromise = (async () => {
      let exitCode = 0;
      try {
        logger.log?.(`Shutting down Brixton Power backend (${signal})`);
        await closeHttpServer(httpServer, sockets, env.shutdownTimeoutMs);
        await mailWorker.stop();
        if (typeof mailTransport.close === "function") {
          mailTransport.close();
        }
        await disconnectDatabase();
        logger.log?.("Brixton Power backend shutdown complete");
      } catch (error) {
        exitCode = 1;
        const message = error instanceof Error ? error.message : String(error);
        logger.error?.(`Error during backend shutdown: ${redactMongoUri(message)}`);
      }
      if (exitOnSignal) {
        process.exit(exitCode);
      }
    })();
    return shutdownPromise;
  }

  if (signalTarget && typeof signalTarget.once === "function") {
    signalTarget.once("SIGINT", onSigint);
    signalTarget.once("SIGTERM", onSigterm);
  }

  logger.log?.(`Brixton Power backend listening on http://localhost:${activePort}`);

  return {
    app,
    httpServer,
    env,
    port: activePort,
    mailTransport,
    mailWorker,
    shutdown,
  };
}

const isDirectExecution =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  startServer({ exitOnSignal: true }).catch((error) => {
    const rawMessage = error instanceof Error ? error.message : String(error);
    console.error(`Backend startup failed: ${redactMongoUri(rawMessage)}`);
    process.exit(1);
  });
}
