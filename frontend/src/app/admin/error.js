"use client";

import Link from "next/link";

export default function AdminErrorBoundary({ reset }) {
  return (
    <section
      role="alert"
      data-testid="admin-error-state"
      className="mx-auto max-w-lg rounded-[8px] border border-border-subtle bg-brand-white p-8 text-center shadow-[0_10px_30px_rgba(33,30,59,0.08)]"
    >
      <p className="inline-block rounded-full bg-brand-red px-4 py-1 text-xs font-semibold uppercase tracking-wider text-brand-white">
        Admin Service Error
      </p>
      <h1 className="mt-4 text-2xl font-bold text-brand-navy">
        Unable to load administration view
      </h1>
      <p className="mt-3 text-sm leading-6 text-brand-gray">
        The authentication service could not be reached right now. Please try
        again or return to the sign-in screen.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center rounded-[4px] bg-brand-red px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:bg-brand-red-hover"
        >
          Try Again
        </button>
        <Link
          href="/admin/login/"
          className="inline-flex items-center rounded-[4px] border border-brand-navy/25 bg-brand-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-brand-navy transition-colors hover:border-brand-red hover:text-brand-red"
        >
          Back to Sign In
        </Link>
      </div>
    </section>
  );
}
