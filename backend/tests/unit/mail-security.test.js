import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertSafeAddressHeader,
  assertSafeHeaderValue,
  buildEnquiryNotificationEmail,
  escapeHtml,
} from "../../src/modules/mail/mailTemplates.js";
import {
  createCaptureTransport,
  createSmtpTransport,
} from "../../src/modules/mail/mailTransport.js";
import { redactMailError } from "../../src/modules/mail/redactMailError.js";

describe("mail templates, header injection, redaction, and transport guards", () => {
  it("HTML-escapes all untrusted content in enquiry notification templates", () => {
    assert.equal(
      escapeHtml(`<script>alert("x" & 'y')</script>`),
      "&lt;script&gt;alert(&quot;x&quot; &amp; &#39;y&#39;)&lt;/script&gt;"
    );

    const email = buildEnquiryNotificationEmail(
      {
        id: "enq_escape01",
        source: "contact",
        email: "buyer@example.test",
        name: `<img src=x onerror=alert(1)>`,
        phone: "+91 90000 00000",
        subject: `Quote for "Brass" & <Nut>`,
        message: "Line 1 <script>alert('xss')</script>\nLine 2 & more",
        productId: null,
        categorySlug: null,
        productNameSnapshot: null,
        createdAt: "2026-12-28T06:00:00.000Z",
      },
      {
        mailFrom: "noreply@brixton.test",
        enquiryTo: "sales@brixton.test",
      }
    );

    assert.equal(email.from, "noreply@brixton.test");
    assert.equal(email.to, "sales@brixton.test");
    assert.equal(email.replyTo, "buyer@example.test");
    assert.equal(email.html.includes("<script>"), false);
    assert.equal(email.html.includes("<img"), false);
    assert.ok(email.html.includes("&lt;script&gt;alert(&#39;xss&#39;)&lt;/script&gt;"));
    assert.ok(email.html.includes("&lt;img src=x onerror=alert(1)&gt;"));
    assert.ok(email.html.includes("Line 1 "));
    assert.ok(email.html.includes("<br>Line 2 &amp; more"));
  });

  it("blocks header injection characters across address and subject headers", async () => {
    for (const unsafeValue of [
      "buyer@example.test\r\nBcc:evil@example.test",
      "buyer@example.test\n",
      "buyer@example.test\0",
      "buyer@example.test\u2028X-Injected: yes",
      "a@example.test, b@example.test",
      "Name <buyer@example.test>",
    ]) {
      assert.throws(
        () => assertSafeAddressHeader(unsafeValue, "replyTo"),
        (error) => error?.code === "HEADER_INJECTION_BLOCKED"
      );
    }

    assert.throws(
      () => assertSafeHeaderValue("Hello\r\nBcc: evil@example.test", "subject"),
      (error) => error?.code === "HEADER_INJECTION_BLOCKED"
    );

    const capture = createCaptureTransport();
    await assert.rejects(
      () =>
        capture.sendMail({
          from: "noreply@brixton.test",
          to: "sales@brixton.test",
          replyTo: "buyer@example.test",
          subject: "Bad\nHeader",
          text: "body",
          html: "<p>body</p>",
        }),
      (error) => error?.code === "HEADER_INJECTION_BLOCKED"
    );
  });

  it("redacts SMTP secrets, URI credentials, and email addresses from errors", () => {
    const error = new Error(
      "AUTH failed for smtps://svcuser:MySuperSecret@smtp.host.test with user admin@brixton.test and pass MySuperSecret\r\nnext line"
    );
    error.code = "EAUTH";
    const redacted = redactMailError(error, { secrets: ["MySuperSecret", "svcuser"] });

    assert.equal(redacted.includes("MySuperSecret"), false);
    assert.equal(redacted.includes("svcuser"), false);
    assert.equal(redacted.includes("admin@brixton.test"), false);
    assert.equal(redacted.includes("\n"), false);
    assert.ok(redacted.includes("<redacted-secret>"));
    assert.ok(redacted.includes("<redacted-email>"));
    assert.ok(redacted.startsWith("[EAUTH]"));
    assert.ok(redacted.length <= 240);
  });

  it("forbids creating a real SMTP transport when NODE_ENV is test", () => {
    assert.throws(
      () =>
        createSmtpTransport({
          nodeEnv: "test",
          smtpHost: "127.0.0.1",
          smtpPort: 1025,
          smtpUser: "",
          smtpPass: "",
        }),
      /forbidden in test/i
    );
  });
});
