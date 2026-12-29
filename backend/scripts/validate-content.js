import fs from "node:fs";
import path from "node:path";
import {
  collectMediaReferences,
  validateCatalogueDocument,
} from "../src/modules/catalogue/catalogueSchema.js";
import {
  DEFAULT_APPROVED_TARGET,
  DEFAULT_MEDIA_ROOT,
  mediaFileExistsCaseExact,
} from "../src/modules/catalogue/importer.js";

function parseArgs(argv) {
  const options = {
    file: DEFAULT_APPROVED_TARGET,
    stage: "approved",
    mediaRoot: DEFAULT_MEDIA_ROOT,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--file" && argv[index + 1]) {
      options.file = path.resolve(argv[index + 1]);
      index += 1;
    } else if (token === "--stage" && argv[index + 1]) {
      options.stage = argv[index + 1];
      index += 1;
    } else if (token === "--media-root" && argv[index + 1]) {
      options.mediaRoot = path.resolve(argv[index + 1]);
      index += 1;
    } else {
      throw new Error(`Unknown or incomplete argument: ${token}`);
    }
  }

  return options;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(options.file)) {
    throw new Error(`Catalogue file not found: ${options.file}`);
  }

  const document = JSON.parse(fs.readFileSync(options.file, "utf8"));
  const errors = validateCatalogueDocument(document, {
    expectedStage: options.stage,
  });

  const mediaReferences = collectMediaReferences(document);
  for (const reference of mediaReferences) {
    if (!mediaFileExistsCaseExact(options.mediaRoot, reference.src)) {
      errors.push({
        field: reference.fieldPath,
        message: `missing media file on disk: ${reference.src}`,
      });
    }
  }

  if (errors.length > 0) {
    console.error(
      JSON.stringify(
        {
          valid: false,
          file: options.file,
          stage: options.stage,
          errorCount: errors.length,
          errors,
        },
        null,
        2
      )
    );
    process.exit(1);
  }

  console.log(
    JSON.stringify(
      {
        valid: true,
        file: options.file,
        stage: document.datasetStage,
        counts: {
          hasSettings: document.settings !== null,
          pages: Object.keys(document.pages).length,
          categories: document.categories.length,
          products: document.products.length,
          posts: document.posts.length,
          mediaReferences: mediaReferences.length,
        },
      },
      null,
      2
    )
  );
}

try {
  main();
} catch (error) {
  console.error(
    `Validation failed: ${error instanceof Error ? error.message : String(error)}`
  );
  process.exit(1);
}
