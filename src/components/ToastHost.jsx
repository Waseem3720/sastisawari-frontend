import { CircleAlert, CircleCheck, X } from "lucide-react";
import { dismissToast, useToasts } from "../store/toastStore.js";

export default function ToastHost() {
  const toasts = useToasts();

  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed left-1/2 top-5 z-[100] flex w-[calc(100%-2rem)] max-w-[420px] -translate-x-1/2 flex-col gap-2">
      {toasts.map((toast) => {
        const isError = toast.type === "error";
        return (
          <div
            key={toast.id}
            role={isError ? "alert" : "status"}
            aria-live={isError ? "assertive" : "polite"}
            className="pointer-events-auto flex animate-pop items-center gap-2.5 rounded-xl bg-surface px-4 py-3 shadow-xl shadow-black/10 ring-1 ring-line"
          >
            {isError ? (
              <CircleAlert size={20} className="flex-none text-brand" />
            ) : (
              <CircleCheck size={20} className="flex-none text-green-text" />
            )}
            <p className="flex-1 text-sm font-semibold text-ink">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="grid size-6 flex-none place-items-center rounded-md text-ink-muted transition hover:bg-hover hover:text-ink"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
