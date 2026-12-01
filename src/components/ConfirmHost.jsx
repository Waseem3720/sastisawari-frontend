import { TriangleAlert } from "lucide-react";
import { resolveConfirm, useConfirmDialog } from "../store/confirmStore.js";

export default function ConfirmHost() {
  const { open, message, confirmLabel } = useConfirmDialog();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] grid animate-fade-in place-items-center bg-black/45 p-4"
      onClick={() => resolveConfirm(false)}
      role="presentation"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label="Confirm action"
        className="w-full max-w-[420px] animate-pop overflow-hidden rounded-2xl bg-surface shadow-2xl ring-1 ring-line"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start gap-3.5 px-6 py-5">
          <span className="grid size-11 flex-none place-items-center rounded-xl bg-red-bg text-red-text">
            <TriangleAlert size={20} />
          </span>
          <div className="min-w-0">
            <h3 className="text-[16px] font-bold text-ink">Are you sure?</h3>
            <p className="mt-1 text-[13.5px] leading-relaxed text-ink-soft">{message}</p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-line px-6 py-4">
          <button
            type="button"
            onClick={() => resolveConfirm(false)}
            className="h-11 rounded-xl bg-input px-5 text-sm font-semibold text-ink transition hover:bg-line"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => resolveConfirm(true)}
            className="h-11 rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
