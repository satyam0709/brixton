"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  confirmAdminPasswordReset,
  loginAdminRequest,
  requestAdminPasswordReset,
  verifyAdminPasswordResetToken,
} from "@/lib/api/admin-client";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function evaluatePasswordChecks(password, confirmPassword) {
  return [
    { id: "len", label: "At least 12 characters", met: password.length >= 12 },
    { id: "upper", label: "One uppercase letter (A-Z)", met: /[A-Z]/.test(password) },
    { id: "lower", label: "One lowercase letter (a-z)", met: /[a-z]/.test(password) },
    { id: "digit", label: "One number (0-9)", met: /\d/.test(password) },
    { id: "symbol", label: "One special character (!@#$...)", met: /[^A-Za-z0-9\s]/.test(password) },
    {
      id: "match",
      label: "Passwords match",
      met: password.length > 0 && password === confirmPassword,
    },
  ];
}

export function AdminLoginForm({ sessionExpired = false, initialResetToken = "" }) {
  const router = useRouter();
  const [mode, setMode] = useState(initialResetToken ? "reset" : "login");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [successBanner, setSuccessBanner] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const [resetEmail, setResetEmail] = useState("");
  const [resetSentInfo, setResetSentInfo] = useState(null);

  const [resetToken, setResetToken] = useState(initialResetToken);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [tokenVerifyState, setTokenVerifyState] = useState(
    initialResetToken ? "checking" : "idle"
  );
  const [tokenMeta, setTokenMeta] = useState(null);
  const [tokenVerifyError, setTokenVerifyError] = useState(null);

  useEffect(() => {
    if (!initialResetToken) {
      return undefined;
    }
    let cancelled = false;
    async function verifyInitialToken() {
      setTokenVerifyState("checking");
      setTokenVerifyError(null);
      const res = await verifyAdminPasswordResetToken({ token: initialResetToken });
      if (cancelled) {
        return;
      }
      if (!res.ok) {
        setTokenVerifyState("invalid");
        setTokenMeta(null);
        setTokenVerifyError(
          res.message || "This password reset link is invalid or has expired."
        );
        return;
      }
      setTokenVerifyState("valid");
      setTokenMeta(res.data);
    }
    void verifyInitialToken();
    return () => {
      cancelled = true;
    };
  }, [initialResetToken]);

  function switchMode(nextMode, options = {}) {
    setMode(nextMode);
    setErrors({});
    setSubmitError(null);
    if (!options.keepSuccess) {
      setSuccessBanner(null);
    }
    if (nextMode === "forgot") {
      setResetSentInfo(null);
      if (!resetEmail && email) {
        setResetEmail(email);
      }
    }
    if (nextMode === "login" && initialResetToken) {
      router.replace("/admin/login/");
    }
  }

  async function handleLoginSubmit(event) {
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
    setSuccessBanner(null);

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

  async function handleForgotSubmit(event) {
    event.preventDefault();
    if (submittingRef.current) {
      return;
    }

    const trimmedEmail = resetEmail.trim().toLowerCase();
    const nextErrors = {};
    if (!trimmedEmail) {
      nextErrors.resetEmail = "Please enter your staff email address.";
    } else if (trimmedEmail.length > 254 || !EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.resetEmail = "Please enter a valid email address.";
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
      const result = await requestAdminPasswordReset({ email: trimmedEmail });
      if (!result.ok) {
        setSubmitError(result.message);
        return;
      }
      setResetSentInfo({
        email: trimmedEmail,
        message:
          result.data?.message ||
          "If an active staff account matches that email, a password reset link has been sent.",
        expiresInMinutes: result.data?.expiresInMinutes || 15,
      });
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  async function handleVerifyManualToken() {
    const trimmedToken = resetToken.trim();
    if (!trimmedToken) {
      setErrors({ token: "Please paste your one-time reset token." });
      return;
    }
    setErrors({});
    setTokenVerifyState("checking");
    setTokenVerifyError(null);
    const res = await verifyAdminPasswordResetToken({ token: trimmedToken });
    if (!res.ok) {
      setTokenVerifyState("invalid");
      setTokenMeta(null);
      setTokenVerifyError(
        res.message || "This reset token is invalid or has expired."
      );
      return;
    }
    setTokenVerifyState("valid");
    setTokenMeta(res.data);
  }

  async function handleConfirmResetSubmit(event) {
    event.preventDefault();
    if (submittingRef.current) {
      return;
    }

    const trimmedToken = resetToken.trim();
    const nextErrors = {};
    if (!trimmedToken) {
      nextErrors.token = "Please paste the reset token from your email.";
    }
    if (!newPassword) {
      nextErrors.password = "Please enter a new password.";
    } else if (newPassword !== confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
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
      const result = await confirmAdminPasswordReset({
        token: trimmedToken,
        password: newPassword,
      });

      if (!result.ok) {
        if (result.fieldErrors && Object.keys(result.fieldErrors).length > 0) {
          setErrors(result.fieldErrors);
        }
        setSubmitError(result.message);
        return;
      }

      setNewPassword("");
      setConfirmPassword("");
      setResetToken("");
      setTokenMeta(null);
      setTokenVerifyState("idle");
      setSuccessBanner(
        result.data?.message ||
          "Your password has been updated. Please sign in with your new password."
      );
      switchMode("login", { keepSuccess: true });
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  const passwordChecks = evaluatePasswordChecks(newPassword, confirmPassword);

  if (mode === "forgot") {
    return (
      <section
        aria-labelledby="admin-forgot-heading"
        data-testid="admin-forgot-password-card"
        className="mx-auto w-full max-w-md rounded-[8px] border border-border-subtle bg-brand-white p-6 shadow-[0_12px_32px_rgba(33,30,59,0.08)] sm:p-8"
      >
        <div className="text-center">
          <p className="inline-block rounded-full bg-brand-navy px-4 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-white">
            Account Recovery
          </p>
          <h1
            id="admin-forgot-heading"
            className="mt-4 text-2xl font-bold tracking-tight text-brand-navy"
          >
            Forgot Password
          </h1>
          <p className="mt-2 text-sm leading-6 text-brand-gray">
            Enter your provisioned staff email and we will send you a one-time
            password reset link.
          </p>
        </div>

        {resetSentInfo ? (
          <div className="mt-6 space-y-5">
            <div
              role="status"
              data-testid="admin-reset-sent-notice"
              className="rounded-[6px] border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm leading-6 text-emerald-950"
            >
              <p className="font-semibold">Check your inbox</p>
              <p className="mt-1 text-xs leading-5 text-emerald-900">
                {resetSentInfo.message} Reset links expire after{" "}
                {resetSentInfo.expiresInMinutes} minutes.
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                data-testid="admin-have-token-button"
                onClick={() => switchMode("reset")}
                className="w-full rounded-[4px] bg-brand-red px-5 py-3 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:bg-brand-red-hover focus-on-dark"
              >
                Enter Reset Token
              </button>
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="w-full rounded-[4px] border border-border-subtle bg-brand-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-brand-navy transition-colors hover:bg-brand-blush"
              >
                Back to Sign In
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleForgotSubmit} noValidate className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="admin-reset-email"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-brand-navy"
              >
                Staff Email
              </label>
              <input
                id="admin-reset-email"
                name="email"
                type="email"
                autoComplete="email"
                maxLength={254}
                required
                value={resetEmail}
                onChange={(event) => setResetEmail(event.target.value)}
                aria-invalid={Boolean(errors.resetEmail)}
                placeholder="staff@brixtonpower.in"
                className="w-full rounded-[4px] border border-border-subtle bg-brand-blush px-4 py-3 text-sm text-brand-navy placeholder:text-brand-gray/80 focus:border-brand-red focus:outline-none"
              />
              {errors.resetEmail && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-brand-red">
                  {errors.resetEmail}
                </p>
              )}
            </div>

            {submitError && (
              <div
                role="alert"
                data-testid="admin-forgot-error"
                className="rounded-[4px] border border-brand-red/30 bg-brand-red/10 px-4 py-3 text-xs font-medium leading-5 text-brand-red"
              >
                {submitError}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              data-testid="admin-forgot-submit"
              className="w-full rounded-[4px] bg-brand-red px-5 py-3 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:bg-brand-red-hover focus-on-dark disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? "Sending Reset Link..." : "Send Reset Link"}
            </button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="font-semibold text-brand-navy hover:text-brand-red"
              >
                ← Back to Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode("reset")}
                className="font-semibold text-brand-red hover:text-brand-navy"
              >
                Have a reset token?
              </button>
            </div>
          </form>
        )}
      </section>
    );
  }

  if (mode === "reset") {
    return (
      <section
        aria-labelledby="admin-reset-heading"
        data-testid="admin-reset-password-card"
        className="mx-auto w-full max-w-md rounded-[8px] border border-border-subtle bg-brand-white p-6 shadow-[0_12px_32px_rgba(33,30,59,0.08)] sm:p-8"
      >
        <div className="text-center">
          <p className="inline-block rounded-full bg-brand-navy px-4 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-white">
            Set New Password
          </p>
          <h1
            id="admin-reset-heading"
            className="mt-4 text-2xl font-bold tracking-tight text-brand-navy"
          >
            Reset Password
          </h1>
          <p className="mt-2 text-sm leading-6 text-brand-gray">
            Choose a strong new password. All existing staff sessions will be
            signed out immediately.
          </p>
        </div>

        {tokenVerifyState === "checking" && (
          <div
            role="status"
            className="mt-5 rounded-[5px] border border-border-subtle bg-brand-blush px-4 py-3 text-xs font-medium text-brand-navy"
          >
            Verifying your reset token...
          </div>
        )}

        {tokenVerifyState === "valid" && tokenMeta && (
          <div
            role="status"
            data-testid="admin-token-verified-banner"
            className="mt-5 rounded-[5px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900"
          >
            Verified reset link for{" "}
            <strong className="font-semibold">{tokenMeta.emailHint}</strong>.
          </div>
        )}

        {tokenVerifyState === "invalid" && tokenVerifyError && (
          <div
            role="alert"
            data-testid="admin-token-invalid-banner"
            className="mt-5 rounded-[5px] border border-brand-red/30 bg-brand-red/10 px-4 py-3 text-xs font-medium leading-5 text-brand-red"
          >
            <p>{tokenVerifyError}</p>
            <button
              type="button"
              onClick={() => switchMode("forgot")}
              className="mt-2 font-semibold underline hover:text-brand-navy"
            >
              Request a new reset link
            </button>
          </div>
        )}

        <form onSubmit={handleConfirmResetSubmit} noValidate className="mt-6 space-y-4">
          {!initialResetToken && (
            <div>
              <label
                htmlFor="admin-reset-token"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-brand-navy"
              >
                One-Time Reset Token
              </label>
              <div className="flex gap-2">
                <input
                  id="admin-reset-token"
                  name="token"
                  type="text"
                  autoComplete="one-time-code"
                  required
                  value={resetToken}
                  onChange={(event) => {
                    setResetToken(event.target.value);
                    setTokenVerifyState("idle");
                    setTokenMeta(null);
                  }}
                  placeholder="Paste token from your email"
                  className="min-w-0 flex-1 rounded-[4px] border border-border-subtle bg-brand-blush px-3.5 py-2.5 font-mono text-xs text-brand-navy focus:border-brand-red focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleVerifyManualToken}
                  className="shrink-0 rounded-[4px] border border-brand-navy/25 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-brand-navy hover:bg-brand-blush"
                >
                  Verify
                </button>
              </div>
              {errors.token && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-brand-red">
                  {errors.token}
                </p>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="admin-new-password"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-brand-navy"
            >
              New Password
            </label>
            <input
              id="admin-new-password"
              name="password"
              type="password"
              autoComplete="new-password"
              maxLength={128}
              required
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="Minimum 12 characters"
              className="w-full rounded-[4px] border border-border-subtle bg-brand-blush px-4 py-3 text-sm text-brand-navy placeholder:text-brand-gray/80 focus:border-brand-red focus:outline-none"
            />
            {errors.password && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-brand-red">
                {errors.password}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="admin-confirm-password"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-brand-navy"
            >
              Confirm New Password
            </label>
            <input
              id="admin-confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              maxLength={128}
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Re-enter your new password"
              className="w-full rounded-[4px] border border-border-subtle bg-brand-blush px-4 py-3 text-sm text-brand-navy placeholder:text-brand-gray/80 focus:border-brand-red focus:outline-none"
            />
            {errors.confirmPassword && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-brand-red">
                {errors.confirmPassword}
              </p>
            )}
          </div>

          <ul
            aria-label="Password strength requirements"
            className="grid grid-cols-1 gap-1.5 rounded-[6px] border border-border-subtle bg-[#FAF8F7] p-3 text-xs sm:grid-cols-2"
          >
            {passwordChecks.map((item) => (
              <li
                key={item.id}
                className={`flex items-center gap-1.5 ${
                  item.met ? "font-medium text-emerald-700" : "text-brand-gray"
                }`}
              >
                <span aria-hidden="true">{item.met ? "✓" : "○"}</span>
                <span>{item.label}</span>
              </li>
            ))}
          </ul>

          {submitError && (
            <div
              role="alert"
              data-testid="admin-reset-error"
              className="rounded-[4px] border border-brand-red/30 bg-brand-red/10 px-4 py-3 text-xs font-medium leading-5 text-brand-red"
            >
              {submitError}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || tokenVerifyState === "invalid"}
            aria-busy={isSubmitting}
            data-testid="admin-reset-submit"
            className="w-full rounded-[4px] bg-brand-red px-5 py-3 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:bg-brand-red-hover focus-on-dark disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? "Updating Password..." : "Update Password"}
          </button>

          <div className="pt-1 text-center text-xs">
            <button
              type="button"
              onClick={() => switchMode("login")}
              className="font-semibold text-brand-navy hover:text-brand-red"
            >
              ← Back to Sign In
            </button>
          </div>
        </form>
      </section>
    );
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

      {successBanner && (
        <div
          role="status"
          data-testid="admin-password-reset-success"
          className="mt-5 rounded-[5px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium leading-5 text-emerald-900"
        >
          {successBanner}
        </div>
      )}

      {sessionExpired && !successBanner && (
        <div
          role="status"
          data-testid="admin-session-expired-notice"
          className="mt-5 rounded-[5px] border border-brand-navy/20 bg-brand-blush px-4 py-3 text-xs font-medium leading-5 text-brand-navy"
        >
          Your previous session has expired or was invalidated. Please sign in
          again.
        </div>
      )}

      <form onSubmit={handleLoginSubmit} noValidate className="mt-6 space-y-5">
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
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold uppercase tracking-wider text-brand-navy"
            >
              Password
            </label>
            <button
              type="button"
              data-testid="admin-forgot-password-link"
              onClick={() => switchMode("forgot")}
              className="text-xs font-semibold text-brand-red transition-colors hover:text-brand-navy"
            >
              Forgot password?
            </button>
          </div>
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
            placeholder="Enter your password"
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

        {submitError && (
          <div
            role="alert"
            data-testid="admin-login-error"
            className="rounded-[4px] border border-brand-red/30 bg-brand-red/10 px-4 py-3 text-xs font-medium leading-5 text-brand-red"
          >
            {submitError}
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          data-testid="admin-login-submit"
          className="w-full rounded-[4px] bg-brand-red px-5 py-3 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:bg-brand-red-hover focus-on-dark disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting ? "Signing In..." : "Sign In"}
        </button>
      </form>

      <p className="mt-6 border-t border-border-subtle pt-4 text-center text-xs leading-5 text-brand-gray">
        Staff accounts are provisioned privately. Public registration is
        disabled.
      </p>
    </section>
  );
}
