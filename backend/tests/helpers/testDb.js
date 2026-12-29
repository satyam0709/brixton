import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { MongoMemoryServer } from "mongodb-memory-server";
import {
  assertTestDatabaseUri,
  connectDatabase,
  disconnectDatabase,
} from "../../src/config/db.js";

function compareVersions(a, b) {
  const partsA = a.split(".").map(Number);
  const partsB = b.split(".").map(Number);
  for (let index = 0; index < 3; index += 1) {
    const diff = (partsB[index] || 0) - (partsA[index] || 0);
    if (diff !== 0) {
      return diff;
    }
  }
  return 0;
}

function detectWorkingCachedMongoVersion() {
  const cacheDir = path.join(os.homedir(), ".cache", "mongodb-binaries");
  if (!fs.existsSync(cacheDir)) {
    return "7.0.16";
  }

  const candidates = [];
  for (const fileName of fs.readdirSync(cacheDir)) {
    const match = fileName.match(/^mongod-.+-(\d+\.\d+\.\d+)\.exe$/i);
    if (match && match[1]) {
      candidates.push({
        version: match[1],
        fullPath: path.join(cacheDir, fileName),
      });
    }
  }

  candidates.sort((a, b) => {
    if (a.version === "7.0.16" && b.version !== "7.0.16") {
      return -1;
    }
    if (b.version === "7.0.16" && a.version !== "7.0.16") {
      return 1;
    }
    return compareVersions(a.version, b.version);
  });

  for (const candidate of candidates) {
    const check = spawnSync(candidate.fullPath, ["--version"], {
      windowsHide: true,
      timeout: 5000,
    });
    if (check.status === 0) {
      return candidate.version;
    }
  }

  return "7.0.16";
}

export async function startIsolatedTestDatabase(dbName = "brixton_phase11_test") {
  const externalTestUri = process.env.MONGODB_TEST_URI;
  if (externalTestUri && externalTestUri.trim() !== "") {
    const uri = externalTestUri.trim();
    assertTestDatabaseUri(uri);
    await connectDatabase(uri, { connectTimeoutMs: 5000 });
    return {
      uri,
      dbName,
      async clearCollections(mongooseConnection) {
        const collections = mongooseConnection.collections;
        for (const key of Object.keys(collections)) {
          await collections[key].deleteMany({});
        }
      },
      async stop() {
        await disconnectDatabase();
      },
    };
  }

  const selectedVersion = detectWorkingCachedMongoVersion();
  const memoryServer = await MongoMemoryServer.create({
    instance: {
      dbName,
    },
    binary: {
      version: selectedVersion,
    },
  });

  const uri = memoryServer.getUri(dbName);
  assertTestDatabaseUri(uri);
  await connectDatabase(uri, { connectTimeoutMs: 5000 });

  return {
    uri,
    dbName,
    async clearCollections(mongooseConnection) {
      const collections = mongooseConnection.collections;
      for (const key of Object.keys(collections)) {
        await collections[key].deleteMany({});
      }
    },
    async stop() {
      await disconnectDatabase();
      await memoryServer.stop();
    },
  };
}
