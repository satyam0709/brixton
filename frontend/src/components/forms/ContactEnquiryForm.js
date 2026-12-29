"use client";

import { useRef, useState } from "react";
import {
  resolveSubmissionIntent,
  submitEnquiryRequest,
} from "@/lib/api/enquiries-client";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+\d\s()\-]{6,32}$/;

export function ContactEnquiryForm({ eyebrow, heading, contact }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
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

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();
    const nextErrors = {};

    if (!trimmedName) {
      nextErrors.name = "Please enter your full name.";
    } else if (trimmedName.length > 100) {
      nextErrors.name = "Full name must be 100 characters or fewer.";
    }

    if (!trimmedEmail) {
      nextErrors.email = "Please enter your email address.";
    } else if (trimmedEmail.length > 254 || !EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = "Please enter a valid email address.";
    }

    if (trimmedPhone && !PHONE_PATTERN.test(trimmedPhone)) {
      nextErrors.phone =
        "Please enter a valid phone number (6–32 digits or symbols + - ( )).";
    }

    if (!trimmedSubject) {
      nextErrors.subject = "Please enter a subject.";
    } else if (trimmedSubject.length > 160) {
      nextErrors.subject = "Subject must be 160 characters or fewer.";
    }

    if (!trimmedMessage) {
      nextErrors.message = "Please enter your message.";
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
      source: "contact",
      name: trimmedName,
      email: trimmedEmail,
      subject: trimmedSubject,
      message: trimmedMessage,
      website,
    };
    if (trimmedPhone) {
      payload.phone = trimmedPhone;
    }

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
      setName("");
      setEmail("");
      setPhone("");
      setSubject("");
      setMessage("");
      setWebsite("");
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <div className="rounded-[8px] border border-border-subtle bg-brand-white p-6 shadow-[0_10px_30px_rgba(33,30,59,0.06)] sm:p-10">
      <div className="text-center">
        <p className="inline-block rounded-full bg-brand-red px-5 py-2 text-xs font-semibold uppercase tracking-wider text-brand-white">
          {eyebrow}
        </p>
        <h2
          id="contact-form-heading"
          className="mt-4 text-2xl font-bold text-brand-navy sm:text-3xl lg:text-[36px]"
        >
          {heading}
        </h2>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="contact-website">Website</label>
          <input
            id="contact-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="contact-name"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-brand-navy"
            >
              Full name <span className="text-brand-red">*</span>
            </label>
            <input
              id="contact-name"
              name="name"
              type="text"
              autoComplete="name"
              maxLength={100}
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "contact-name-error" : undefined}
              placeholder="Your full name"
              className="w-full rounded-[4px] border border-border-subtle bg-brand-blush px-4 py-3.5 text-sm text-brand-navy placeholder:text-brand-gray/80 focus:border-brand-red focus:outline-none"
            />
            {errors.name && (
              <p
                id="contact-name-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-brand-red"
              >
                {errors.name}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="contact-email"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-brand-navy"
            >
              Email Address <span className="text-brand-red">*</span>
            </label>
            <input
              id="contact-email"
              name="email"
              type="email"
              autoComplete="email"
              maxLength={254}
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={
                errors.email ? "contact-email-error" : undefined
              }
              placeholder="you@company.com"
              className="w-full rounded-[4px] border border-border-subtle bg-brand-blush px-4 py-3.5 text-sm text-brand-navy placeholder:text-brand-gray/80 focus:border-brand-red focus:outline-none"
            />
            {errors.email && (
              <p
                id="contact-email-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-brand-red"
              >
                {errors.email}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="contact-phone"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-brand-navy"
            >
              Phone Number{" "}
              <span className="font-normal normal-case tracking-normal text-brand-gray">
                (optional)
              </span>
            </label>
            <input
              id="contact-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              maxLength={32}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={
                errors.phone ? "contact-phone-error" : undefined
              }
              placeholder="+91 98989 67165"
              className="w-full rounded-[4px] border border-border-subtle bg-brand-blush px-4 py-3.5 text-sm text-brand-navy placeholder:text-brand-gray/80 focus:border-brand-red focus:outline-none"
            />
            {errors.phone && (
              <p
                id="contact-phone-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-brand-red"
              >
                {errors.phone}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="contact-subject"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-brand-navy"
            >
              Subject <span className="text-brand-red">*</span>
            </label>
            <input
              id="contact-subject"
              name="subject"
              type="text"
              maxLength={160}
              required
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              aria-invalid={Boolean(errors.subject)}
              aria-describedby={
                errors.subject ? "contact-subject-error" : undefined
              }
              placeholder="Enquiry subject"
              className="w-full rounded-[4px] border border-border-subtle bg-brand-blush px-4 py-3.5 text-sm text-brand-navy placeholder:text-brand-gray/80 focus:border-brand-red focus:outline-none"
            />
            {errors.subject && (
              <p
                id="contact-subject-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-brand-red"
              >
                {errors.subject}
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="contact-message"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-brand-navy"
          >
            Message <span className="text-brand-red">*</span>
          </label>
          <textarea
            id="contact-message"
            name="message"
            rows={5}
            maxLength={4000}
            required
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={
              errors.message ? "contact-message-error" : undefined
            }
            placeholder="Share your component specifications, required quantity, or enquiry details."
            className="w-full resize-y rounded-[4px] border border-border-subtle bg-brand-blush px-4 py-3.5 text-sm text-brand-navy placeholder:text-brand-gray/80 focus:border-brand-red focus:outline-none"
          />
          {errors.message && (
            <p
              id="contact-message-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-brand-red"
            >
              {errors.message}
            </p>
          )}
        </div>

        <div className="pt-1">
          <button
            type="submit"
            data-testid="contact-submit-button"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            className="w-full rounded-[4px] bg-brand-red px-8 py-4 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:bg-brand-red-hover focus-on-dark disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
          >
            {isSubmitting ? "Sending..." : "Send Message"}
          </button>
        </div>
      </form>

      {submitError && (
        <div
          role="alert"
          data-testid="contact-error-banner"
          className="mt-6 rounded-[6px] border border-brand-red/35 bg-brand-blush p-4 text-sm leading-6 text-brand-navy"
        >
          <p className="font-bold text-brand-red">Unable to submit enquiry</p>
          <p className="mt-1 text-brand-gray">{submitError}</p>
        </div>
      )}

      {receipt && (
        <div
          role="status"
          data-testid="contact-enquiry-receipt"
          className="mt-6 rounded-[6px] border border-brand-navy/25 bg-brand-blush p-4 text-sm leading-6 text-brand-navy"
        >
          <p className="font-bold">Enquiry received</p>
          <p className="mt-1 text-brand-gray">
            Your message has been recorded with reference{" "}
            <strong
              data-testid="contact-reference-id"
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
    </div>
  );
}
