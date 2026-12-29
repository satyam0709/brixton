import { Breadcrumbs } from "./Breadcrumbs";

export function InnerBanner({ title, breadcrumbs = [] }) {
  return (
    <section className="relative overflow-hidden bg-brand-navy text-brand-white">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle at 80% 30%, rgba(211, 80, 70, 0.24), transparent 52%), linear-gradient(115deg, rgba(16, 14, 32, 0.96) 0%, rgba(33, 30, 59, 0.92) 60%, rgba(26, 23, 48, 0.97) 100%)",
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-15"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
        aria-hidden="true"
      />
      <div className="site-container relative flex min-h-[240px] flex-col justify-center py-12 sm:min-h-[300px] lg:min-h-[360px] lg:py-16">
        <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight text-brand-white sm:text-5xl lg:text-[54px]">
          {title}
        </h1>
        <Breadcrumbs items={breadcrumbs} />
      </div>
    </section>
  );
}
