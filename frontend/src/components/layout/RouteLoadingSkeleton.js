export function RouteLoadingSkeleton() {
  return (
    <section
      role="status"
      aria-live="polite"
      data-testid="route-loading-state"
      className="bg-brand-white py-16 lg:py-24"
    >
      <div className="site-container space-y-6">
        <span className="sr-only">Loading content...</span>
        <div className="h-8 w-56 animate-pulse rounded bg-brand-blush motion-reduce:animate-none" />
        <div className="h-4 w-full max-w-2xl animate-pulse rounded bg-brand-blush motion-reduce:animate-none" />
        <div className="grid grid-cols-1 gap-6 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="h-56 animate-pulse rounded-[8px] bg-brand-blush motion-reduce:animate-none" />
          <div className="h-56 animate-pulse rounded-[8px] bg-brand-blush motion-reduce:animate-none" />
          <div className="h-56 animate-pulse rounded-[8px] bg-brand-blush motion-reduce:animate-none" />
        </div>
      </div>
    </section>
  );
}
