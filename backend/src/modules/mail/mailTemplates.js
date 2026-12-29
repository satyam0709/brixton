const HEADER_UNSAFE_PATTERN = /[\x00-\x1F\x7F\u2028\u2029]/;
const BARE_EMAIL_PATTERN =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;

const HTML_ESCAPE_MAP = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
  "`": "&#96;",
};

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"'`]/g, (char) => HTML_ESCAPE_MAP[char]);
}

export function assertSafeHeaderValue(value, fieldName) {
  if (typeof value !== "string" || value.length === 0 || HEADER_UNSAFE_PATTERN.test(value)) {
    const error = new Error(`Unsafe email header value detected in ${fieldName}`);
    error.code = "HEADER_INJECTION_BLOCKED";
    throw error;
  }
  return value;
}

export function assertSafeAddressHeader(address, fieldName) {
  const safeValue = assertSafeHeaderValue(address, fieldName);
  if (
    /[<>,;"'\s]/.test(safeValue) ||
    !BARE_EMAIL_PATTERN.test(safeValue) ||
    safeValue.length > 254
  ) {
    const error = new Error(`Invalid or unsafe email address header in ${fieldName}`);
    error.code = "HEADER_INJECTION_BLOCKED";
    throw error;
  }
  return safeValue;
}

export function buildEnquiryNotificationEmail(
  enquiry,
  { mailFrom, enquiryTo, categoryName = null }
) {
  const from = assertSafeAddressHeader(mailFrom, "from");
  const to = assertSafeAddressHeader(enquiryTo, "to");
  const replyTo = assertSafeAddressHeader(enquiry.email, "replyTo");

  let rawSubject;
  if (enquiry.source === "product") {
    const label = enquiry.productNameSnapshot || enquiry.productId || "Product";
    rawSubject = `[Brixton Power Enquiry] Product: ${label} (${enquiry.id})`;
  } else if (enquiry.source === "category") {
    const label = categoryName || enquiry.categorySlug || "Category";
    rawSubject = `[Brixton Power Enquiry] Category: ${label} (${enquiry.id})`;
  } else {
    rawSubject = `[Brixton Power Enquiry] ${enquiry.subject || "Contact"} (${enquiry.id})`;
  }

  const subject = assertSafeHeaderValue(rawSubject, "subject");

  const detailRows = [
    ["Reference ID", enquiry.id],
    ["Source", enquiry.source],
    ["Visitor Email", enquiry.email],
    ...(enquiry.name ? [["Name", enquiry.name]] : []),
    ...(enquiry.phone ? [["Phone", enquiry.phone]] : []),
    ...(enquiry.subject ? [["Subject", enquiry.subject]] : []),
    ...(enquiry.productId
      ? [["Product", `${enquiry.productNameSnapshot || enquiry.productId} (${enquiry.productId})`]]
      : []),
    ...(enquiry.categorySlug
      ? [["Category", `${categoryName || enquiry.categorySlug} (${enquiry.categorySlug})`]]
      : []),
    ["Received At (UTC)", enquiry.createdAt],
  ];

  const textLines = [
    "New B2B enquiry received on Brixton Power.",
    "",
    ...detailRows.map(([label, value]) => `${label}: ${value}`),
    "",
    "Message:",
    String(enquiry.message || ""),
  ];

  const htmlRows = detailRows
    .map(
      ([label, value]) =>
        `<tr><th align="left" style="padding:6px 12px 6px 0;color:#211E3B;">${escapeHtml(
          label
        )}</th><td style="padding:6px 0;color:#333333;">${escapeHtml(value)}</td></tr>`
    )
    .join("");

  const escapedMessage = escapeHtml(enquiry.message).replaceAll("\n", "<br>");

  const html = [
    "<!doctype html>",
    '<html lang="en"><body style="font-family:Arial,sans-serif;color:#211E3B;">',
    '<h2 style="margin:0 0 12px 0;color:#D35046;">New Brixton Power Enquiry</h2>',
    `<table style="border-collapse:collapse;margin-bottom:16px;">${htmlRows}</table>`,
    '<h3 style="margin:12px 0 6px 0;color:#211E3B;">Message</h3>',
    `<div style="padding:12px;border:1px solid #EAE3E1;background:#FBF1EF;line-height:1.5;">${escapedMessage}</div>`,
    "</body></html>",
  ].join("");

  return {
    from,
    to,
    replyTo,
    subject,
    text: textLines.join("\n"),
    html,
  };
}
