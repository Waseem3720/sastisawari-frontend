export default function EmailPreview({ template }) {
  const preview = template.preview;
  if (!preview) return null;

  return (
    <div className="rounded-xl bg-line-soft p-4 transition-colors duration-300 dark:bg-black/30 sm:p-5">
      <div className="mx-auto w-full max-w-[660px] overflow-hidden rounded-xl bg-surface text-ink shadow-sm ring-1 ring-black/5">
        <div
          className="flex flex-wrap items-center justify-between gap-3 px-6 py-6 sm:px-8 sm:py-7"
          style={{ backgroundColor: preview.accent }}
        >
          <div className="min-w-0">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-white/80">
              {preview.eyebrow}
            </p>
            <h4 className="mt-1.5 text-[22px] font-bold leading-tight text-white">
              {preview.heading}
            </h4>
          </div>
          {preview.badge && (
            <span className="flex-none rounded-full bg-white/25 px-4 py-2 text-[13px] font-bold text-white">
              {preview.badge}
            </span>
          )}
        </div>

        <div className="px-6 py-6 sm:px-8">
          <p className="text-[14.5px] leading-relaxed text-ink">{preview.greeting}</p>

          {(preview.pickup || preview.drop) && (
            <div className="mt-5 space-y-4 rounded-xl border border-line px-5 py-5">
              {preview.pickup && (
                <div className="flex gap-3">
                  <span className="mt-1 size-2.5 flex-none rounded-full bg-accent-green" />
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
                      Pickup
                    </p>
                    <p className="mt-0.5 text-[14px] text-ink">{preview.pickup}</p>
                  </div>
                </div>
              )}
              {preview.drop && (
                <div className="flex gap-3">
                  <span className="mt-1 size-2.5 flex-none rounded-full bg-red-text" />
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
                      Drop
                    </p>
                    <p className="mt-0.5 text-[14px] text-ink">{preview.drop}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {preview.rows?.length > 0 && (
            <div className="mt-5 divide-y divide-line">
              {preview.rows.map(([label, value]) => (
                <div
                  key={label}
                  className="flex flex-wrap items-center justify-between gap-2 py-3.5"
                >
                  <span className="text-[13.5px] text-ink-muted">{label}</span>
                  <span className="text-[13.5px] font-semibold text-ink">{value}</span>
                </div>
              ))}
            </div>
          )}

          {preview.amount && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-bg px-5 py-5">
              <span className="text-[12.5px] font-bold uppercase tracking-[0.1em] text-amber-text">
                {preview.amount.label}
              </span>
              <span className="text-2xl font-bold text-amber-text">{preview.amount.value}</span>
            </div>
          )}

          {preview.note && (
            <p className="mt-6 text-center text-[13px] leading-relaxed text-ink-soft">
              {preview.note}
            </p>
          )}
        </div>

        <div className="border-t border-line bg-hover px-6 py-5 text-center text-[12.5px] text-ink-muted sm:px-8">
          {preview.footer}{" "}
          <span className="font-semibold text-orange-text">info@sastisawari.pk</span>.
        </div>
      </div>
    </div>
  );
}
