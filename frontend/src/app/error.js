"use client";

import Link from "next/link";

export default function ErrorBoundary({ reset }) {
  return (
    <section
      role="alert"
      data-testid="api-error-state"
      className="flex min-h-[60vh] items-center justify-center bg-brand-blush px-6 py-20"
    >
      <div className="mx-auto max-w-xl rounded-[8px] border border-border-subtle bg-brand-white p-8 text-center shadow-[0_10px_30px_rgba(33,30,59,0.06)] sm:p-10">
        <p className="inline-block rounded-full bg-brand-red px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-brand-white">
          Service Unavailable
        </p>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-brand-navy sm:text-3xl">
          Unable to load this page
        </h1>
        <p className="mt-3 text-sm leading-6 text-brand-gray sm:text-base">
          We could not retrieve live content from the server right now. Please
          try again in a moment.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center rounded-[4px] bg-brand-red px-6 py-3 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:bg-brand-red-hover"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="inline-flex items-center rounded-[4px] border border-brand-navy/25 bg-brand-white px-6 py-3 text-xs font-semibold uppercase tracking-wider text-brand-navy transition-colors hover:border-brand-red hover:text-brand-red"
          >
            Go Home
          </Link>
        </div>
      </div>
    </section>
  );
}
