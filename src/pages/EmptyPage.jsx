import { Inbox } from "lucide-react";

/** Har doosra page abhi khali hai — bas heading + empty state. */
export default function EmptyPage({ title, section }) {
  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <section>
        <div className="mb-4 flex items-center gap-3">
          <span className="h-[22px] w-1 flex-none rounded bg-brand" />
          <h2 className="text-xl font-bold tracking-tight text-ink sm:text-[22px]">{title}</h2>
        </div>

        <div className="animate-rise flex min-h-[55vh] flex-col items-center justify-center gap-2.5 rounded-2xl bg-surface px-6 py-10 text-center shadow-sm ring-1 ring-line/70">
          <span className="mb-1.5 grid size-[68px] place-items-center rounded-full bg-brand-soft text-brand">
            <Inbox size={30} strokeWidth={1.6} />
          </span>
          <h3 className="text-lg font-bold text-ink">{title}</h3>
          <p className="text-sm text-ink-soft">No data available yet. This page is empty for now.</p>
          {section && (
            <span className="mt-2 rounded-full bg-input px-3 py-1 text-[12px] font-semibold uppercase tracking-wide text-ink-muted">
              {section}
            </span>
          )}
        </div>
      </section>
    </div>
  );
}
