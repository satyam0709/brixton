"use client";

import { useRef, useState } from "react";
import { ArrowUpRightIcon } from "@/components/layout/Icons";
import {
  resolveSubmissionIntent,
  submitEnquiryRequest,
} from "@/lib/api/enquiries-client";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function CategoryEnquiryForm({
  categorySlug,
  categoryName,
  categoryExistsInApi = false,
}) {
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

    const payload = categoryExistsInApi
      ? {
          source: "category",
          categorySlug,
          email: trimmedEmail,
          message: trimmedMessage,
          website,
        }
      : {
          source: "contact",
          name: `${categoryName} Visitor`,
          subject: `${categoryName} Enquiry`,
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
      id="category-enquiry-form"
      aria-labelledby="category-enquiry-heading"
    >
      <h2
        id="category-enquiry-heading"
        className="text-[22px] font-bold tracking-tight text-brand-navy"
      >
        Contact Us
      </h2>

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="category-enquiry-website">Website</label>
          <input
            id="category-enquiry-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
          />
        </div>

        <div>
          <label htmlFor="category-enquiry-email" className="sr-only">
            Email
          </label>
          <input
            id="category-enquiry-email"
            name="email"
            type="email"
            maxLength={254}
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "category-enquiry-email-error" : undefined}
            placeholder="Email"
            className="w-full rounded-[4px] border border-border-subtle bg-brand-blush px-4 py-3.5 text-sm text-brand-navy placeholder:text-brand-gray/85 focus:border-brand-red focus:outline-none"
          />
          {errors.email && (
            <p
              id="category-enquiry-email-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-brand-red"
            >
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="category-enquiry-message" className="sr-only">
            Write Message
          </label>
          <textarea
            id="category-enquiry-message"
            name="message"
            rows={5}
            maxLength={4000}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={
              errors.message ? "category-enquiry-message-error" : undefined
            }
            placeholder="Write Message"
            className="w-full resize-y rounded-[4px] border border-border-subtle bg-brand-blush px-4 py-3.5 text-sm text-brand-navy placeholder:text-brand-gray/85 focus:border-brand-red focus:outline-none"
          />
          {errors.message && (
            <p
              id="category-enquiry-message-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-brand-red"
            >
              {errors.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          data-testid="category-enquiry-submit"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-[4px] bg-brand-red px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:bg-brand-red-hover focus-on-dark disabled:cursor-not-allowed disabled:opacity-70"
        >
          <span>{isSubmitting ? "Sending..." : "Send Message"}</span>
          <ArrowUpRightIcon className="h-3.5 w-3.5" />
        </button>
      </form>

      {submitError && (
        <div
          role="alert"
          data-testid="category-enquiry-error"
          className="mt-4 rounded-[5px] border border-brand-red/35 bg-brand-blush p-3.5 text-xs leading-5 text-brand-navy"
        >
          <p className="font-bold text-brand-red">Unable to submit enquiry</p>
          <p className="mt-1 text-brand-gray">{submitError}</p>
        </div>
      )}

      {receipt && (
        <div
          role="status"
          data-testid="category-enquiry-receipt"
          className="mt-4 rounded-[5px] border border-brand-navy/25 bg-brand-blush p-3.5 text-xs leading-5 text-brand-navy"
        >
          <p className="font-bold">Enquiry received</p>
          <p className="mt-1 text-brand-gray">
            Your enquiry for {categoryName} has been recorded with reference{" "}
            <strong className="font-semibold text-brand-navy">
              {receipt.referenceId}
            </strong>
            .
          </p>
        </div>
      )}
    </section>
  );
}
