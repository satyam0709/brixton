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

export function buildPasswordResetEmail({
  toEmail,
  userName,
  resetUrl,
  resetToken,
  expiresInMinutes = 15,
  mailFrom,
}) {
  const from = assertSafeAddressHeader(mailFrom, "from");
  const to = assertSafeAddressHeader(toEmail, "to");
  const subject = assertSafeHeaderValue(
    "Reset your Brixton Power staff password",
    "subject"
  );

  const safeName = escapeHtml(userName || toEmail);
  const safeUrl = escapeHtml(resetUrl);
  const safeToken = escapeHtml(resetToken);
  const safeMinutes = escapeHtml(String(expiresInMinutes));

  const text = [
    `Hello ${userName || toEmail},`,
    "",
    "We received a request to reset your Brixton Power staff portal password.",
    "",
    `Reset Link (valid for ${expiresInMinutes} minutes):`,
    resetUrl,
    "",
    "Or paste this one-time reset token on the sign-in page:",
    resetToken,
    "",
    "If you did not request a password reset, you can safely ignore this email. Your current password will remain unchanged.",
    "",
    "Brixton Power Pvt Ltd",
  ].join("\n");

  const html = [
    "<!doctype html>",
    '<html lang="en"><body style="margin:0;padding:24px;background:#f6f4f3;font-family:Arial,Helvetica,sans-serif;color:#211e3b;">',
    '<div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e5e1df;border-radius:10px;overflow:hidden;">',
    '<div style="background:#211e3b;padding:22px 28px;color:#ffffff;">',
    '<p style="margin:0;font-size:18px;font-weight:700;letter-spacing:0.04em;">BRIXTON POWER</p>',
    '<p style="margin:4px 0 0;font-size:12px;color:#d6d3e3;">Staff Account Security</p>',
    "</div>",
    '<div style="padding:28px;">',
    `<p style="margin:0 0 14px;font-size:15px;">Hello <strong>${safeName}</strong>,</p>`,
    '<p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#555169;">We received a request to reset your Brixton Power staff portal password. Click the button below to choose a new password:</p>',
    `<p style="margin:0 0 22px;"><a href="${safeUrl}" style="display:inline-block;background:#d35046;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;padding:12px 22px;border-radius:6px;">Reset Password</a></p>`,
    `<p style="margin:0 0 10px;font-size:12px;color:#555169;">This link expires in <strong>${safeMinutes} minutes</strong> and can only be used once. If the button does not open, paste this one-time token on the Reset Password screen:</p>`,
    `<p style="margin:0 0 20px;padding:10px 12px;background:#fbf4f3;border:1px solid #ead8d6;border-radius:6px;font-family:monospace;font-size:12px;word-break:break-all;color:#211e3b;">${safeToken}</p>`,
    '<p style="margin:0;font-size:12px;line-height:1.6;color:#6e6a80;">If you did not request this reset, you can safely ignore this email. Your existing password will stay unchanged.</p>',
    "</div></div></body></html>",
  ].join("");

  return {
    from,
    to,
    subject,
    text,
    html,
  };
}
