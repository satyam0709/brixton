const LIST_SECTION_PATTERN =
  /^(applications|installation tips|maintenance|advantages|comparison)/i;
const COMMON_TYPES_PATTERN = /^common\s+types/i;
const OVERVIEW_PATTERN = /^overview$/i;
const HEADING_TAGS = new Set(["h1", "h2", "h3", "h4", "h5", "h6"]);

function normalizeText(value) {
  return String(value ?? "").trim();
}

function finalizeSection(section) {
  const result = { heading: section.heading };
  if (section.items.length > 0) {
    result.items = section.items;
  }
  if (section.paragraphs.length > 0) {
    result.paragraphs = section.paragraphs;
  }
  return result;
}

export function parseProductBlocks(product) {
  const blocks = Array.isArray(product?.sourceBlocks) ? product.sourceBlocks : [];
  const productNameLower = normalizeText(product?.name).toLowerCase();

  const overviewParagraphs = [];
  const types = [];
  const sections = [];
  const unmatchedBlocks = [];
  const structuralNotes = [];

  let mode = "idle";
  let currentType = null;
  let currentSection = null;
  let skippedTitleHeading = false;

  const flushType = () => {
    if (currentType) {
      types.push(currentType);
      currentType = null;
    }
  };

  const flushSection = () => {
    if (
      currentSection &&
      (currentSection.items.length > 0 || currentSection.paragraphs.length > 0)
    ) {
      sections.push(finalizeSection(currentSection));
    }
    currentSection = null;
  };

  for (let index = 0; index < blocks.length; index += 1) {
    const rawBlock = blocks[index];
    const tag = normalizeText(rawBlock?.tag).toLowerCase();
    const text = normalizeText(rawBlock?.text);
    const nextTag = normalizeText(blocks[index + 1]?.tag).toLowerCase();

    if (!tag || !text) {
      unmatchedBlocks.push({ index, tag, text, mode, reason: "empty-block" });
      continue;
    }

    if (
      !skippedTitleHeading &&
      tag === "h2" &&
      mode === "idle" &&
      text.toLowerCase() === productNameLower
    ) {
      skippedTitleHeading = true;
      continue;
    }

    if (tag === "h2" && OVERVIEW_PATTERN.test(text)) {
      flushType();
      flushSection();
      mode = "overview";
      continue;
    }

    if (tag === "h2" && COMMON_TYPES_PATTERN.test(text)) {
      flushType();
      flushSection();
      mode = "types";
      continue;
    }

    if (mode === "overview") {
      if (tag === "p") {
        overviewParagraphs.push(text);
        continue;
      }

      if (tag === "h3") {
        if (LIST_SECTION_PATTERN.test(text) || nextTag === "span" || nextTag === "li") {
          mode = "section";
          currentSection = { heading: text, items: [], paragraphs: [] };
          structuralNotes.push("entered-section-from-overview");
          continue;
        }

        if (nextTag === "p") {
          mode = "types";
          structuralNotes.push("missing-common-types-heading");
          currentType = { name: text, description: "", image: null };
          continue;
        }
      }

      unmatchedBlocks.push({ index, tag, text, mode, reason: "unexpected-in-overview" });
      continue;
    }

    if (mode === "types") {
      if (tag === "h3") {
        if (LIST_SECTION_PATTERN.test(text) || nextTag === "span" || nextTag === "li") {
          flushType();
          mode = "section";
          currentSection = { heading: text, items: [], paragraphs: [] };
          continue;
        }

        flushType();
        currentType = { name: text, description: "", image: null };
        continue;
      }

      if (tag === "p" && currentType) {
        currentType.description = currentType.description
          ? `${currentType.description}\n\n${text}`
          : text;
        continue;
      }

      if (tag === "h2") {
        flushType();
        mode = "section";
        currentSection = { heading: text, items: [], paragraphs: [] };
        continue;
      }

      unmatchedBlocks.push({ index, tag, text, mode, reason: "unexpected-in-types" });
      continue;
    }

    if (mode === "section") {
      if (HEADING_TAGS.has(tag)) {
        flushSection();
        currentSection = { heading: text, items: [], paragraphs: [] };
        continue;
      }

      if ((tag === "span" || tag === "li") && currentSection) {
        currentSection.items.push(text);
        continue;
      }

      if (tag === "p" && currentSection) {
        currentSection.paragraphs.push(text);
        continue;
      }

      unmatchedBlocks.push({ index, tag, text, mode, reason: "unexpected-in-section" });
      continue;
    }

    unmatchedBlocks.push({ index, tag, text, mode, reason: "before-known-heading" });
  }

  flushType();
  flushSection();

  return {
    overview: overviewParagraphs.join("\n\n"),
    types,
    sections,
    unmatchedBlocks,
    structuralNotes,
  };
}
