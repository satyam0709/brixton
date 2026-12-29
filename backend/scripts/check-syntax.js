import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(scriptDir, "..");
const targetDirs = ["src", "scripts", "tests"];

function collectFiles(directory, results = []) {
  if (!fs.existsSync(directory)) {
    return results;
  }
  const entries = fs.readdirSync(directory, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      collectFiles(fullPath, results);
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

function findCodeComment(source) {
  let state = "code";
  let line = 1;
  let lastNonSpaceChar = "";

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];

    if (char === "\n") {
      line += 1;
      if (state === "line-comment") {
        state = "code";
      }
      continue;
    }

    if (state === "code") {
      if (char === "'" || char === '"') {
        state = char;
        lastNonSpaceChar = char;
        continue;
      }
      if (char === "`") {
        state = "template";
        lastNonSpaceChar = char;
        continue;
      }
      if (char === "/" && next === "/") {
        return { line, kind: "single-line" };
      }
      if (char === "/" && next === "*") {
        return { line, kind: "block" };
      }
      if (
        char === "/" &&
        (lastNonSpaceChar === "" || "([{:;,=!?&|+-*~^%<>".includes(lastNonSpaceChar))
      ) {
        state = "regex";
        continue;
      }
      if (!/\s/.test(char)) {
        lastNonSpaceChar = char;
      }
      continue;
    }

    if (state === "'" || state === '"') {
      if (char === "\\") {
        index += 1;
      } else if (char === state) {
        state = "code";
      }
      continue;
    }

    if (state === "template") {
      if (char === "\\") {
        index += 1;
      } else if (char === "`") {
        state = "code";
      }
      continue;
    }

    if (state === "regex") {
      if (char === "\\") {
        index += 1;
      } else if (char === "[") {
        state = "regex-class";
      } else if (char === "/") {
        state = "code";
        lastNonSpaceChar = "/";
      }
      continue;
    }

    if (state === "regex-class") {
      if (char === "\\") {
        index += 1;
      } else if (char === "]") {
        state = "regex";
      }
    }
  }

  return null;
}

const files = targetDirs.flatMap((dir) => collectFiles(path.join(backendRoot, dir)));
const tsFiles = files.filter((filePath) => /\.(?:ts|tsx|mts|cts)$/i.test(filePath));
if (tsFiles.length > 0) {
  console.error("Unexpected TypeScript files found:", tsFiles);
  process.exit(1);
}

const jsFiles = files
  .filter((filePath) => /\.(?:js|mjs|cjs)$/i.test(filePath))
  .sort();

const commentViolations = [];
for (const filePath of jsFiles) {
  execFileSync(process.execPath, ["--check", filePath], { stdio: "inherit" });
  const source = fs.readFileSync(filePath, "utf8");
  const found = findCodeComment(source);
  if (found) {
    commentViolations.push({
      file: path.relative(backendRoot, filePath),
      ...found,
    });
  }
}

if (commentViolations.length > 0) {
  console.error("Code comment violations found:", commentViolations);
  process.exit(1);
}

console.log(`Syntax and zero-comment checks passed on ${jsFiles.length} JS files.`);
