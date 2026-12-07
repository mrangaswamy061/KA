export default function Loading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading page"
      className="pt-28 pb-20 bg-[#F4F5F2] min-h-[70vh]"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-10 animate-pulse">
        <div className="max-w-2xl space-y-3">
          <div className="h-3.5 w-36 rounded bg-[#CBD5CE]/70" />
          <div className="h-10 w-72 sm:w-96 rounded bg-[#CBD5CE]/70" />
          <div className="h-4 w-full max-w-xl rounded bg-[#CBD5CE]/70" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[0, 1, 2].map((card) => (
            <div
              key={card}
              className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] overflow-hidden"
            >
              <div className="aspect-[16/10] w-full bg-[#CBD5CE]/60" />
              <div className="p-5 space-y-3">
                <div className="h-3 w-24 rounded bg-[#CBD5CE]/60" />
                <div className="h-6 w-3/4 rounded bg-[#CBD5CE]/60" />
                <div className="h-4 w-1/2 rounded bg-[#CBD5CE]/60" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
