"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { loginAdminRequest } from "@/lib/api/admin-client";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AdminLoginForm({ sessionExpired = false }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (submittingRef.current) {
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();
    const nextErrors = {};
    if (!trimmedEmail) {
      nextErrors.email = "Please enter your staff email address.";
    } else if (trimmedEmail.length > 254 || !EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = "Please enter a valid email address.";
    }
    if (!password) {
      nextErrors.password = "Please enter your password.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setSubmitError(null);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const result = await loginAdminRequest({
        email: trimmedEmail,
        password,
      });

      if (!result.ok) {
        if (result.fieldErrors && Object.keys(result.fieldErrors).length > 0) {
          setErrors(result.fieldErrors);
        }
        if (result.status === 401 || result.status === 429) {
          setPassword("");
        }
        setSubmitError(result.message);
        return;
      }

      setPassword("");
      setErrors({});
      router.replace("/admin/");
      router.refresh();
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="admin-login-heading"
      className="mx-auto w-full max-w-md rounded-[8px] border border-border-subtle bg-brand-white p-6 shadow-[0_12px_32px_rgba(33,30,59,0.08)] sm:p-8"
    >
      <div className="text-center">
        <p className="inline-block rounded-full bg-brand-navy px-4 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-white">
          Restricted Access
        </p>
        <h1
          id="admin-login-heading"
          className="mt-4 text-2xl font-bold tracking-tight text-brand-navy"
        >
          Staff Sign In
        </h1>
        <p className="mt-2 text-sm leading-6 text-brand-gray">
          Sign in with your provisioned Brixton Power staff account.
        </p>
      </div>

      {sessionExpired && (
        <div
          role="status"
          data-testid="admin-session-expired-notice"
          className="mt-5 rounded-[5px] border border-brand-navy/20 bg-brand-blush px-4 py-3 text-xs font-medium leading-5 text-brand-navy"
        >
          Your previous session has expired or was invalidated. Please sign in
          again.
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        <div>
          <label
            htmlFor="admin-email"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-brand-navy"
          >
            Staff Email
          </label>
          <input
            id="admin-email"
            name="email"
            type="email"
            autoComplete="username"
            maxLength={254}
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "admin-email-error" : undefined}
            placeholder="staff@company.com"
            className="w-full rounded-[4px] border border-border-subtle bg-brand-blush px-4 py-3 text-sm text-brand-navy placeholder:text-brand-gray/80 focus:border-brand-red focus:outline-none"
          />
          {errors.email && (
            <p
              id="admin-email-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-brand-red"
            >
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="admin-password"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-brand-navy"
          >
            Password
          </label>
          <input
            id="admin-password"
            name="password"
            type="password"
            autoComplete="current-password"
            maxLength={128}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "admin-password-error" : undefined}
            className="w-full rounded-[4px] border border-border-subtle bg-brand-blush px-4 py-3 text-sm text-brand-navy placeholder:text-brand-gray/80 focus:border-brand-red focus:outline-none"
          />
          {errors.password && (
            <p
              id="admin-password-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-brand-red"
            >
              {errors.password}
            </p>
          )}
        </div>

        <button
          type="submit"
          data-testid="admin-login-submit"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          className="w-full rounded-[4px] bg-brand-red px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:bg-brand-red-hover focus-on-dark disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting ? "Signing in..." : "Sign In"}
        </button>
      </form>

      {submitError && (
        <div
          role="alert"
          data-testid="admin-login-error"
          className="mt-5 rounded-[5px] border border-brand-red/35 bg-brand-blush px-4 py-3 text-xs leading-5 text-brand-navy"
        >
          <p className="font-bold text-brand-red">Sign-in failed</p>
          <p className="mt-1 text-brand-gray">{submitError}</p>
        </div>
      )}

      <p className="mt-6 border-t border-border-subtle pt-4 text-center text-xs leading-5 text-brand-gray">
        Staff accounts are provisioned privately. Public registration is
        disabled.
      </p>
    </section>
  );
}
