export function RouteAnalysisSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-label="Analyzing routes">
      <div className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-3">
            <div className="h-5 w-40 rounded-full bg-slate-200" />
            <div className="h-7 w-72 rounded bg-slate-200" />
            <div className="h-4 w-96 rounded bg-slate-100" />
          </div>
          <div className="flex gap-4">
            <div className="h-14 w-28 rounded-lg bg-slate-100" />
            <div className="h-14 w-28 rounded-lg bg-slate-100" />
            <div className="h-14 w-28 rounded-lg bg-slate-100" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm space-y-4"
          >
            <div className="flex justify-between">
              <div className="h-5 w-40 rounded bg-slate-200" />
              <div className="h-5 w-20 rounded-full bg-slate-100" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="h-12 rounded-lg bg-slate-100" />
              <div className="h-12 rounded-lg bg-slate-100" />
            </div>
            <div className="h-3 w-full rounded-full bg-slate-200" />
            <div className="space-y-2">
              <div className="h-4 w-full rounded bg-slate-100" />
              <div className="h-4 w-4/5 rounded bg-slate-100" />
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl bg-white border border-slate-200 p-4 shadow-sm">
        <div className="h-[420px] w-full rounded-lg bg-slate-100 flex items-center justify-center">
          <div className="text-center space-y-2">
            <div className="mx-auto h-8 w-8 rounded-full border-2 border-[#14B8A6] border-t-transparent animate-spin" />
            <p className="text-sm font-medium text-slate-500">
              Sampling corridor weather checkpoints & computing risk vectors...
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
