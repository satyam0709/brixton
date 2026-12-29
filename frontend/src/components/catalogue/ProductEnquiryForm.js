"use client";

import { useRef, useState } from "react";
import {
  resolveSubmissionIntent,
  submitEnquiryRequest,
} from "@/lib/api/enquiries-client";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ProductEnquiryForm({ productId, productName, contact }) {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const submittingRef = useRef(false);
  const intentRef = useRef(null);

  async function handleSubmit(event) {
    event.preventDefault();
    if (submittingRef.current) {
      return;
    }

    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();
    const nextErrors = {};

    if (!trimmedEmail) {
      nextErrors.email = "Please enter your email address.";
    } else if (trimmedEmail.length > 254 || !EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = "Please enter a valid email address.";
    }

    if (!trimmedMessage) {
      nextErrors.message = "Please enter your enquiry message.";
    } else if (trimmedMessage.length > 4000) {
      nextErrors.message = "Message must be 4,000 characters or fewer.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setSubmitError(null);
      setReceipt(null);
      return;
    }

    const payload = {
      source: "product",
      productId,
      email: trimmedEmail,
      message: trimmedMessage,
      website,
    };

    const intent = resolveSubmissionIntent(intentRef.current, payload);
    intentRef.current = intent;

    submittingRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);
    setReceipt(null);

    try {
      const result = await submitEnquiryRequest(payload, intent.key);
      if (!result.ok) {
        if (result.resetIntent) {
          intentRef.current = null;
        }
        if (result.fieldErrors && Object.keys(result.fieldErrors).length > 0) {
          setErrors(result.fieldErrors);
        }
        setSubmitError(result.message);
        return;
      }

      intentRef.current = null;
      setErrors({});
      setReceipt(result.data);
      setEmail("");
      setMessage("");
      setWebsite("");
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <section
      id="product-enquiry-form"
      aria-labelledby="product-enquiry-heading"
      className="rounded-[8px] border border-border-subtle bg-brand-white p-5 shadow-[0_6px_22px_rgba(33,30,59,0.06)]"
    >
      <h2
        id="product-enquiry-heading"
        className="text-[16px] font-bold uppercase tracking-wide text-brand-red"
      >
        Contact Us
      </h2>
      <p className="mt-1.5 text-xs font-medium text-brand-gray">
        Enquiry for{" "}
        <strong className="font-semibold text-brand-navy">{productName}</strong>{" "}
        ({productId})
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <input type="hidden" name="productId" value={productId} />
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="product-enquiry-website">Website</label>
          <input
            id="product-enquiry-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
          />
        </div>

        <div>
          <label
            htmlFor="product-enquiry-email"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-brand-navy"
          >
            Email
          </label>
          <input
            id="product-enquiry-email"
            name="email"
            type="email"
            maxLength={254}
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "product-enquiry-email-error" : undefined}
            placeholder="you@company.com"
            className="w-full rounded-[4px] border border-border-subtle bg-brand-blush px-3.5 py-3 text-sm text-brand-navy placeholder:text-brand-gray/80 focus:border-brand-red focus:outline-none"
          />
          {errors.email && (
            <p
              id="product-enquiry-email-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-brand-red"
            >
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="product-enquiry-message"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-brand-navy"
          >
            Write Message
          </label>
          <textarea
            id="product-enquiry-message"
            name="message"
            rows={4}
            maxLength={4000}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={
              errors.message ? "product-enquiry-message-error" : undefined
            }
            placeholder="Share required dimensions, material grade, or quantity."
            className="w-full resize-y rounded-[4px] border border-border-subtle bg-brand-blush px-3.5 py-3 text-sm text-brand-navy placeholder:text-brand-gray/80 focus:border-brand-red focus:outline-none"
          />
          {errors.message && (
            <p
              id="product-enquiry-message-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-brand-red"
            >
              {errors.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          data-testid="enquiry-submit-button"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          className="w-full rounded-[4px] bg-brand-red px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:bg-brand-red-hover focus-on-dark disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting ? "Sending..." : "Send Message"}
        </button>
      </form>

      {submitError && (
        <div
          role="alert"
          data-testid="enquiry-error-banner"
          className="mt-4 rounded-[5px] border border-brand-red/35 bg-brand-blush p-3.5 text-xs leading-5 text-brand-navy"
        >
          <p className="font-bold text-brand-red">Unable to submit enquiry</p>
          <p className="mt-1 text-brand-gray">{submitError}</p>
        </div>
      )}

      {receipt && (
        <div
          role="status"
          data-testid="enquiry-receipt"
          className="mt-4 rounded-[5px] border border-brand-navy/25 bg-brand-blush p-3.5 text-xs leading-5 text-brand-navy"
        >
          <p className="font-bold">Enquiry received</p>
          <p className="mt-1 text-brand-gray">
            Your enquiry for {productName} ({productId}) has been recorded with
            reference{" "}
            <strong
              data-testid="enquiry-reference-id"
              className="font-semibold text-brand-navy"
            >
              {receipt.referenceId}
            </strong>{" "}
            and queued for notification to our team.
          </p>
          {contact && contact.email && contact.phone && (
            <p className="mt-2 text-brand-navy">
              Direct contact:{" "}
              <a
                href={contact.emailHref}
                className="font-semibold text-brand-red underline-offset-2 hover:underline"
              >
                {contact.email}
              </a>
              {" · "}
              <a
                href={contact.phoneHref}
                className="font-semibold text-brand-red underline-offset-2 hover:underline"
              >
                {contact.phone}
              </a>
            </p>
          )}
        </div>
      )}
    </section>
  );
}
