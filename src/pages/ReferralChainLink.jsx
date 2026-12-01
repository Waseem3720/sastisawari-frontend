import { useEffect, useState } from "react";
import { useRemoteList } from "../api/collection.js";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { Lock, ShieldCheck, Unlock } from "lucide-react";
import IncentiveTabs from "../components/IncentiveTabs.jsx";
import { showToast } from "../store/toastStore.js";

export default function ReferralChainLink() {
  const [locked, setLocked] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [levels] = useRemoteList("/admin/incentives/levels");

  const total = levels.reduce((sum, level) => sum + level.incentive, 0);
  const dailyFee = 0;

  useEffect(() => {
    if (!confirmOpen) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") setConfirmOpen(false);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [confirmOpen]);

  const confirmUnlock = () => {
    setLocked(false);
    setConfirmOpen(false);
    showToast("Referral chain unlocked");
  };

  const lockChain = () => {
    setLocked(true);
    showToast("Referral chain locked");
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">Driver Incentive</h2>
        <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm font-semibold text-brand">
          <Link to="/" className="text-ink-soft transition hover:text-brand">
            Dashboard
          </Link>
          <span className="font-medium text-ink-soft">/</span>
          Driver Incentive
        </p>
      </div>

      <div className="mt-5">
        <IncentiveTabs />
      </div>

      <section className="animate-rise mt-5 rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-line/70 transition-colors duration-300 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <p className="text-[14px] font-bold text-ink">Total incentives: {total}</p>
          <p className="text-[14px] font-semibold text-ink">Daily fee: {dailyFee}</p>
          <p className="text-[14px] font-semibold text-red-text">
            Platform cut: {-(total + dailyFee)}
          </p>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[12.5px] font-bold ${
              locked ? "bg-green-bg text-green-text" : "bg-amber-bg text-amber-text"
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${locked ? "bg-green-text" : "bg-amber-text"}`}
            />
            {locked ? "Locked" : "Unlocked"}
          </span>
        </div>

        <div className="mt-5 space-y-2.5">
          {levels.map((level) => (
            <div
              key={level.level}
              className="group flex items-center gap-4 rounded-2xl bg-surface px-4 py-3.5 ring-1 ring-line/60 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:ring-brand/25"
            >
              <span className="grid size-11 flex-none place-items-center rounded-full bg-brand text-[15px] font-bold text-white shadow-sm shadow-brand/30 transition-transform duration-200 group-hover:scale-105">
                {level.level}
              </span>
              <div className="min-w-0">
                <p className="text-[13.5px] font-medium text-ink">{level.label}</p>
                <p className="text-[13px] text-ink-soft">Incentive: Rs {level.incentive}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={() => (locked ? setConfirmOpen(true) : lockChain())}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-brand px-5 text-sm font-semibold text-brand transition-all duration-200 hover:bg-brand-soft active:scale-95"
          >
            {locked ? <Unlock size={16} /> : <Lock size={16} />}
            {locked ? "Unlock Chain" : "Lock Chain"}
          </button>
        </div>
      </section>

      {confirmOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] grid place-items-center bg-ink/45 p-4 backdrop-blur-[2px] animate-fade-in"
            onClick={() => setConfirmOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="unlock-chain-title"
              onClick={(event) => event.stopPropagation()}
              className="w-full max-w-[440px] animate-pop rounded-2xl bg-surface p-6 shadow-2xl shadow-black/25 ring-1 ring-line"
            >
              <div className="flex items-start gap-3.5">
                <span className="grid size-12 flex-none place-items-center rounded-full bg-brand-soft text-brand">
                  <ShieldCheck size={22} />
                </span>
                <div className="min-w-0">
                  <h3 id="unlock-chain-title" className="text-lg font-bold text-ink">
                    Unlock Chain
                  </h3>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-soft">
                    New daily charges will use edited values after you re-lock. Pending payouts
                    keep old amounts.
                  </p>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  className="h-11 rounded-xl border border-line px-5 text-sm font-semibold text-ink transition hover:bg-hover active:scale-95"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmUnlock}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-6 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
                >
                  <Unlock size={16} />
                  Unlock
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
