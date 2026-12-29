import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_MEDIA_ROOT,
  DEFAULT_SOURCE_PATH,
  runCatalogueImport,
} from "../src/modules/catalogue/importer.js";

function parseArgs(argv) {
  const options = {
    apply: false,
    stage: "approved",
    sourcePath: DEFAULT_SOURCE_PATH,
    targetFile: null,
    mediaRoot: DEFAULT_MEDIA_ROOT,
    reportPath: null,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--apply") {
      options.apply = true;
    } else if (token === "--dry-run") {
      options.apply = false;
    } else if (token === "--stage" && argv[index + 1]) {
      options.stage = argv[index + 1];
      index += 1;
    } else if (token === "--source" && argv[index + 1]) {
      options.sourcePath = path.resolve(argv[index + 1]);
      index += 1;
    } else if (token === "--target" && argv[index + 1]) {
      options.targetFile = path.resolve(argv[index + 1]);
      index += 1;
    } else if (token === "--media-root" && argv[index + 1]) {
      options.mediaRoot = path.resolve(argv[index + 1]);
      index += 1;
    } else if (token === "--report" && argv[index + 1]) {
      options.reportPath = path.resolve(argv[index + 1]);
      index += 1;
    } else {
      throw new Error(`Unknown or incomplete argument: ${token}`);
    }
  }

  return options;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const report = runCatalogueImport(options);

  if (options.reportPath) {
    fs.mkdirSync(path.dirname(options.reportPath), { recursive: true });
    fs.writeFileSync(
      options.reportPath,
      `${JSON.stringify(report, null, 2)}\n`,
      "utf8"
    );
  }

  const summary = {
    ok: report.ok,
    mode: report.mode,
    stage: report.stage,
    wroteTarget: report.wroteTarget,
    targetFile: report.targetFile,
    sourceCounts: report.sourceCounts,
    operations: report.operations,
    withheldUnapproved: report.withheldUnapproved,
    fatalErrorCount: report.fatalErrors.length,
    duplicateErrorCount: report.duplicateErrors.length,
    categoryErrorCount: report.categoryErrors.length,
    unresolvedCount: report.unresolvedCount,
    missingMedia: {
      missingFilesOnDisk: report.missingMediaReport.missingFilesOnDisk.length,
      productsMissingPrimaryImage:
        report.missingMediaReport.productsMissingPrimaryImageCount,
      productsThumbnailOnly:
        report.missingMediaReport.productsThumbnailOnlyCount,
      productsMissingVariantImages:
        report.missingMediaReport.productsMissingVariantImages.count,
      postsMissingCover: report.missingMediaReport.postsMissingCoverCount,
      flaggedMedia: report.missingMediaReport.flaggedMediaCount,
    },
  };

  console.log(JSON.stringify(summary, null, 2));

  if (!report.ok) {
    console.error("Catalogue import failed with fatal errors:");
    for (const err of report.fatalErrors) {
      console.error(`- [${err.code}] ${err.message}`);
    }
    process.exit(1);
  }
}

try {
  main();
} catch (error) {
  console.error(
    `Importer error [${error?.code || "ERROR"}]: ${error instanceof Error ? error.message : String(error)}`
  );
  process.exit(1);
}
