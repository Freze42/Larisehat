export default function DashboardLoading() {
  return (
    <main className="min-h-screen bg-slate-950 p-4 text-white md:p-6">
      <div className="mx-auto flex max-w-7xl gap-6">
        <aside className="hidden h-[calc(100vh-3rem)] w-72 rounded-[2rem] bg-white/10 p-5 md:block">
          <div className="h-12 w-40 animate-pulse rounded-2xl bg-white/10" />
          <div className="mt-10 space-y-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="h-12 animate-pulse rounded-2xl bg-white/10" />
            ))}
          </div>
        </aside>
        <section className="flex-1 space-y-5">
          <div className="h-40 animate-pulse rounded-[2rem] bg-white/10" />
          <div className="grid gap-4 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-32 animate-pulse rounded-[2rem] bg-white/10" />
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-72 animate-pulse rounded-[2rem] bg-white/10" />
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
