// Instant feedback while a page renders on the server.
// Having a loading boundary also lets Next prefetch dynamic routes up to here, so a tab click
// switches immediately instead of waiting for the round trip (the VPS is in Frankfurt; Myanmar/Vietnam
// traffic often takes 1-4 s through Cloudflare).
export default function Loading() {
  return (
    <div aria-busy="true" aria-live="polite" className="animate-pulse space-y-6 py-4">
      <span className="sr-only">Loading…</span>
      <div className="mx-auto h-6 w-32 rounded-full bg-panel-2" />
      <div className="mx-auto h-12 w-3/4 max-w-xl rounded-2xl bg-panel-2" />
      <div className="mx-auto h-4 w-1/2 max-w-md rounded-full bg-panel-2" />
      <div className="grid gap-4 pt-6 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-48 rounded-[22px] border border-line bg-panel-2/60" />
        ))}
      </div>
    </div>
  );
}
