import { useEffect, useState } from "react";
import { useRemoteList } from "../api/collection.js";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import { Check, MapPin, PhoneCall, ShieldAlert, X } from "lucide-react";
import useLanguage from "../store/languageStore.js";

let autoShown = false;

/**
 * Topbar ka chhota SOS button (red dot ke saath) + incoming call popup.
 * Dashboard khulte hi popup khud show hota hai (urgent), session mein ek dafa.
 */
export default function SosWidget() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();
  const [calls, setCalls] = useRemoteList("/admin/sos/calls");
  const [open, setOpen] = useState(false);

  /* Acknowledge karne par call list se nikal jati hai (BUG-29) */
  const acknowledge = (id) =>
    setCalls((current) => current.filter((call) => call.id !== id));

  useEffect(() => {
    if (location.pathname !== "/" || calls.length === 0) return;
    const alreadyShown = autoShown;
    if (alreadyShown) return;

    const timer = setTimeout(() => {
      setOpen(true);
      autoShown = true;
    }, 700);

    return () => clearTimeout(timer);
  }, [location.pathname, calls.length]);

  const allHandled = calls.length === 0;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="SOS alerts"
        className="relative flex h-10 items-center gap-2 rounded-full bg-red-bg px-3 text-[13px] font-bold text-red-text transition hover:bg-red-text hover:text-white active:scale-95"
      >
        <ShieldAlert size={18} strokeWidth={2.1} />
        <span className="hidden sm:inline">SOS</span>
        {calls.length > 0 && (
          <>
            <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-red-text ring-2 ring-surface" />
            <span className="absolute -right-0.5 -top-0.5 size-2.5 animate-ping rounded-full bg-red-text" />
          </>
        )}
      </button>

      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          >
            <div
              className="animate-pop m-auto w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
            <div className="flex items-center gap-3 border-b border-line bg-red-bg/60 px-5 py-4">
              <span className="grid size-10 flex-none place-items-center rounded-xl bg-red-text text-white">
                <ShieldAlert size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-[16px] font-bold text-ink">{t("SOS Alert")}</h3>
                <p className="text-[12.5px] text-ink-soft">{t("Incoming SOS call")}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close SOS popup"
                className="grid size-8 flex-none place-items-center rounded-full text-ink-soft transition hover:bg-surface hover:text-ink"
              >
                <X size={17} />
              </button>
            </div>

            <div className="max-h-[46vh] overflow-y-auto p-4">
              {calls.length === 0 && (
                <p className="py-6 text-center text-sm text-ink-muted">{t("No pending calls")}</p>
              )}

              <ul className="space-y-3">
                {calls.map((call) => (
                  <li
                    key={call.id}
                    className="rounded-xl border border-line bg-input/60 p-4 transition hover:border-red-text/40"
                  >
                    <div className="flex items-start gap-3">
                      <span className="grid size-9 flex-none place-items-center rounded-full bg-red-bg text-red-text">
                        <PhoneCall size={17} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-red-bg px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-red-text">
                            {t(call.caller)}
                          </span>
                          <strong className="text-[14.5px] font-bold text-ink">{call.name}</strong>
                          <span className="text-[11.5px] text-ink-muted">{t(call.time)}</span>
                        </div>
                        <p className="mt-1 text-[13.5px] font-semibold text-ink">{call.phone}</p>
                        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-ink-soft">
                          <span className="flex items-center gap-1">
                            <MapPin size={12} /> {call.area}
                          </span>
                          <span>
                            {t("Booking ID")}: {call.bookingId}
                          </span>
                        </p>
                      </div>
                      <div className="flex flex-none flex-col gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setOpen(false);
                            navigate("/sos/alerts");
                          }}
                          className="rounded-lg bg-brand px-3.5 py-2 text-[12.5px] font-bold text-white transition hover:bg-brand-dark active:scale-95"
                        >
                          {t("Open SOS Alerts")}
                        </button>
                        <button
                          type="button"
                          onClick={() => acknowledge(call.id)}
                          className="flex items-center justify-center gap-1 rounded-lg border border-line px-3 py-2 text-[12px] font-semibold text-ink-soft transition hover:bg-hover hover:text-ink active:scale-95"
                        >
                          <Check size={13} /> {t("Acknowledge")}
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3">
              <span className="text-[11.5px] text-ink-muted">
                {allHandled
                  ? t("All SOS calls acknowledged")
                  : `${t("SOS Alerts Nearby")}: ${calls.length}`}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg border border-line px-3 py-2 text-[12.5px] font-semibold text-ink-soft transition hover:bg-hover hover:text-ink"
                >
                  {t("Dismiss")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    navigate("/sos/alerts");
                  }}
                  className="rounded-lg bg-brand px-3.5 py-2 text-[12.5px] font-bold text-white transition hover:bg-brand-dark"
                >
                  {t("Open SOS panel")}
                </button>
              </div>
            </div>
          </div>
        </div>,
          document.body
        )}
    </>
  );
}
