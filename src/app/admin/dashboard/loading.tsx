export default function AdminDashboardLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading admin dashboard"
      className="min-h-screen bg-[#FAF9F6] text-[#1A241F]"
    >
      <div className="bg-[#0f291e] border-b border-[#0f291e]/40 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="h-5 w-36 rounded bg-white/15 animate-pulse" />
        <div className="flex items-center gap-3">
          <div className="h-4 w-24 rounded bg-white/15 animate-pulse" />
          <div className="h-7 w-20 rounded-full bg-[#b8431d]/50 animate-pulse" />
        </div>
      </div>
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 animate-pulse">
        <aside className="lg:col-span-3 space-y-2">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div key={item} className="h-10 w-full rounded-xl bg-[#E3E6E2]/70" />
          ))}
        </aside>
        <section className="lg:col-span-9 space-y-6">
          <div className="h-9 w-64 rounded-lg bg-[#E3E6E2]/70" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[0, 1, 2, 3, 4, 5].map((card) => (
              <div
                key={card}
                className="h-24 rounded-2xl bg-[#FFFFFF] border border-black/5"
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
