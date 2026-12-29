import mongoose from "mongoose";
import { extractDatabaseName, redactMongoUri } from "./env.js";

mongoose.set("strictQuery", true);
mongoose.set("bufferCommands", false);

const TEST_DB_NAME_PATTERN = /(?:_test$|^brixton_test)/i;

export function assertTestDatabaseUri(mongoUri) {
  const databaseName = extractDatabaseName(mongoUri);
  if (!databaseName || !TEST_DB_NAME_PATTERN.test(databaseName)) {
    throw new Error(
      `Refusing to run integration tests against non-test database: ${databaseName || "unknown"}`
    );
  }
  return databaseName;
}

export async function connectDatabase(
  mongoUri,
  { connectTimeoutMs = 5000, connection = mongoose.connection } = {}
) {
  const safeUri = redactMongoUri(mongoUri);
  try {
    if (connection === mongoose.connection) {
      await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: connectTimeoutMs,
        connectTimeoutMS: connectTimeoutMs,
        autoIndex: true,
      });
    } else {
      await connection.openUri(mongoUri, {
        serverSelectionTimeoutMS: connectTimeoutMs,
        connectTimeoutMS: connectTimeoutMs,
        autoIndex: true,
      });
    }
    return connection;
  } catch (error) {
    const rawMessage = error instanceof Error ? error.message : String(error);
    const sanitizedMessage = rawMessage.replaceAll(mongoUri, safeUri);
    const wrappedError = new Error(
      `Database connection failed for ${safeUri}: ${sanitizedMessage}`
    );
    wrappedError.code = "DB_CONNECTION_FAILED";
    throw wrappedError;
  }
}

export async function disconnectDatabase(connection = mongoose.connection) {
  if (!connection || connection.readyState === 0) {
    return;
  }
  await connection.close();
}

export async function checkDatabaseReadiness(
  connection = mongoose.connection,
  { timeoutMs = 1500 } = {}
) {
  if (!connection || connection.readyState !== 1 || !connection.db) {
    return {
      ready: false,
      status: "down",
      reason: "disconnected",
    };
  }

  let timerId;
  try {
    const pingPromise = connection.db.admin().ping();
    const timeoutPromise = new Promise((_, reject) => {
      timerId = setTimeout(() => {
        reject(new Error("Database ping timed out"));
      }, timeoutMs);
      if (typeof timerId.unref === "function") {
        timerId.unref();
      }
    });

    const result = await Promise.race([pingPromise, timeoutPromise]);
    if (result && result.ok === 1) {
      return {
        ready: true,
        status: "up",
      };
    }

    return {
      ready: false,
      status: "down",
      reason: "ping_failed",
    };
  } catch {
    return {
      ready: false,
      status: "down",
      reason: "ping_failed",
    };
  } finally {
    if (timerId !== undefined) {
      clearTimeout(timerId);
    }
  }
}
