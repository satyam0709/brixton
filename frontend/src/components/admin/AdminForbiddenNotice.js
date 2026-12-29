import Link from "next/link";

export function AdminForbiddenNotice({ role, requiredPermission, moduleLabel }) {
  return (
    <section
      data-testid="admin-forbidden-notice"
      className="mx-auto max-w-xl rounded-[8px] border border-brand-red/35 bg-brand-white p-8 text-center shadow-[0_6px_22px_rgba(33,30,59,0.06)]"
    >
      <p className="inline-block rounded-full bg-brand-red px-4 py-1 text-xs font-semibold uppercase tracking-wider text-brand-white">
        403 Restricted
      </p>
      <h1 className="mt-4 text-2xl font-bold text-brand-navy">
        Access restricted for your role
      </h1>
      <p className="mt-3 text-sm leading-6 text-brand-gray">
        Your role (<strong className="text-brand-navy">{role}</strong>) does not
        have{" "}
        <code className="rounded bg-brand-blush px-1.5 py-0.5 text-xs font-semibold text-brand-navy">
          {requiredPermission}
        </code>{" "}
        permission to access {moduleLabel}.
      </p>
      <Link
        href="/admin/"
        className="mt-6 inline-flex items-center rounded-[4px] bg-brand-navy px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-brand-white transition-colors hover:bg-brand-red"
      >
        Back to Overview
      </Link>
    </section>
  );
}
