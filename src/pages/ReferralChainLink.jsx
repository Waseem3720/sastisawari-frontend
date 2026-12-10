import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { Lock, Plus, Save, ShieldCheck, Trash2, Unlock, X } from "lucide-react";
import { useRemoteList } from "../api/collection.js";
import { useRemoteSettings } from "../api/settings.js";
import IncentiveTabs from "../components/IncentiveTabs.jsx";
import { showToast } from "../store/toastStore.js";

const INCENTIVE_SETTINGS_KEY = "sasti-sawari-driver-incentive";
const defaultIncentiveSettings = {
  enabled: false,
  dailyFee: 0,
  maxLevels: 20,
};

function makeUuid() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function normalizeLevelList(list) {
  return [...(Array.isArray(list) ? list : [])]
    .map((item, idx) => ({
      id: item?.id || makeUuid(),
      level: item?.level != null ? Number(item.level) : idx + 1,
      label: String(item?.label || `Level ${item?.level ?? idx + 1}`),
      incentive: Number(item?.incentive ?? 0),
    }))
    .sort((a, b) => a.level - b.level);
}

export default function ReferralChainLink() {
  const [locked, setLocked] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [levels, setLevels, levelsStatus] = useRemoteList("/admin/incentives/levels");
  const { values: incentiveSettings } = useRemoteSettings(
    INCENTIVE_SETTINGS_KEY,
    defaultIncentiveSettings
  );
  const [draftLevels, setDraftLevels] = useState([]);

  const maxLevels = Math.max(
    1,
    Math.min(20, parseInt(incentiveSettings?.maxLevels, 10) || 20)
  );
  const dailyFee = Number(incentiveSettings?.dailyFee || 0);

  const sortedSavedLevels = useMemo(() => normalizeLevelList(levels), [levels]);
  const displayedLevels = locked ? sortedSavedLevels : draftLevels;

  const total = displayedLevels.reduce(
    (sum, level) => sum + (Number.isFinite(Number(level.incentive)) ? Number(level.incentive) : 0),
    0
  );
  const netBalance = dailyFee - total;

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
    setDraftLevels(sortedSavedLevels.map((item) => ({ ...item })));
    setLocked(false);
    setConfirmOpen(false);
    showToast("Referral chain unlocked for editing");
  };

  const cancelEdit = () => {
    setDraftLevels([]);
    setLocked(true);
    showToast("Referral chain locked without changes");
  };

  const updateDraftField = (id, field, value) => {
    setDraftLevels((current) =>
      current.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const addDraftLevel = () => {
    const used = new Set(draftLevels.map((item) => parseInt(item.level, 10)));
    let nextLevel = 1;
    while (used.has(nextLevel) && nextLevel <= maxLevels) {
      nextLevel += 1;
    }
    if (nextLevel > maxLevels) {
      showToast(`Maximum ${maxLevels} levels allowed`, "error");
      return;
    }
    setDraftLevels((current) => [
      ...current,
      {
        id: makeUuid(),
        level: nextLevel,
        label: `Level ${nextLevel}`,
        incentive: 0,
      },
    ]);
  };

  const removeDraftLevel = (id) => {
    setDraftLevels((current) => current.filter((item) => item.id !== id));
  };

  const saveAndLock = () => {
    const seenLevels = new Set();
    const cleaned = [];

    for (const item of draftLevels) {
      const levelNum = parseInt(item.level, 10);
      const incentiveNum = Number(item.incentive);
      const cleanLabel = String(item.label || "").trim() || `Level ${levelNum}`;

      if (!Number.isInteger(levelNum) || levelNum < 1 || levelNum > maxLevels) {
        showToast(`Each level must be between 1 and ${maxLevels}`, "error");
        return;
      }
      if (seenLevels.has(levelNum)) {
        showToast(`Duplicate level ${levelNum} found`, "error");
        return;
      }
      if (!Number.isFinite(incentiveNum) || incentiveNum < 0) {
        showToast(`Enter a valid non-negative incentive for Level ${levelNum}`, "error");
        return;
      }
      seenLevels.add(levelNum);
      cleaned.push({
        id: item.id || makeUuid(),
        level: levelNum,
        label: cleanLabel,
        incentive: Number(incentiveNum.toFixed(2)),
      });
    }

    cleaned.sort((a, b) => a.level - b.level);
    setLevels(cleaned);
    setDraftLevels([]);
    setLocked(true);
    showToast("Referral chain saved and locked");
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
          <p className="text-[14px] font-bold text-ink">Total incentives: Rs {total}</p>
          <p className="text-[14px] font-semibold text-ink">
            Levels: {displayedLevels.length} / {maxLevels}
          </p>
          <p className="text-[14px] font-semibold text-ink">Daily fee: Rs {dailyFee}</p>
          <p className={`text-[14px] font-semibold ${netBalance < 0 ? "text-red-text" : "text-green-text"}`}>
            Net margin: Rs {netBalance}
          </p>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[12.5px] font-bold ${
              locked ? "bg-green-bg text-green-text" : "bg-amber-bg text-amber-text"
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${locked ? "bg-green-text" : "bg-amber-text"}`}
            />
            {locked ? "Locked" : "Unlocked (Editing)"}
          </span>
          <Link
            to="/settings/driver-incentive"
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[12.5px] font-bold ${
              incentiveSettings?.enabled
                ? "bg-green-bg text-green-text"
                : "bg-red-bg text-red-text"
            }`}
          >
            System: {incentiveSettings?.enabled ? "Enabled" : "Disabled"}
          </Link>
        </div>

        <div className="mt-5 space-y-2.5">
          {levelsStatus.loading && displayedLevels.length === 0 ? (
            <div className="rounded-2xl border border-line/70 bg-input px-4 py-8 text-center text-sm text-ink-soft">
              Loading referral levels...
            </div>
          ) : displayedLevels.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line px-4 py-10 text-center text-sm text-ink-soft">
              No referral chain levels configured yet.{" "}
              {locked
                ? 'Click "Unlock Chain" below to add levels (Level 1 to Level ' + maxLevels + ")."
                : 'Click "Add Level" below to create your first referral payout level.'}
            </div>
          ) : (
            displayedLevels.map((level) => (
              <div
                key={level.id}
                className="group flex flex-wrap items-center gap-4 rounded-2xl bg-surface px-4 py-3.5 ring-1 ring-line/60 transition-all duration-200 hover:shadow-md hover:ring-brand/25"
              >
                <span className="grid size-11 flex-none place-items-center rounded-full bg-brand text-[15px] font-bold text-white shadow-sm shadow-brand/30">
                  {level.level}
                </span>

                {locked ? (
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-medium text-ink">{level.label}</p>
                    <p className="text-[13px] text-ink-soft">Incentive: Rs {level.incentive}</p>
                  </div>
                ) : (
                  <div className="grid flex-1 gap-3 sm:grid-cols-12">
                    <label className="sm:col-span-2">
                      <span className="block text-[11px] font-semibold uppercase text-ink-soft">
                        Level #
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={maxLevels}
                        value={level.level}
                        onChange={(e) => updateDraftField(level.id, "level", e.target.value)}
                        className="mt-1 h-10 w-full rounded-xl border border-line bg-input px-3 text-sm font-semibold text-ink outline-none focus:border-brand"
                      />
                    </label>
                    <label className="sm:col-span-6">
                      <span className="block text-[11px] font-semibold uppercase text-ink-soft">
                        Label
                      </span>
                      <input
                        type="text"
                        value={level.label}
                        onChange={(e) => updateDraftField(level.id, "label", e.target.value)}
                        placeholder="e.g. Direct Sponsor"
                        className="mt-1 h-10 w-full rounded-xl border border-line bg-input px-3 text-sm text-ink outline-none focus:border-brand"
                      />
                    </label>
                    <label className="sm:col-span-3">
                      <span className="block text-[11px] font-semibold uppercase text-ink-soft">
                        Incentive (Rs)
                      </span>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={level.incentive}
                        onChange={(e) => updateDraftField(level.id, "incentive", e.target.value)}
                        className="mt-1 h-10 w-full rounded-xl border border-line bg-input px-3 text-sm font-semibold text-ink outline-none focus:border-brand"
                      />
                    </label>
                    <div className="flex items-end sm:col-span-1">
                      <button
                        type="button"
                        onClick={() => removeDraftLevel(level.id)}
                        aria-label={`Remove level ${level.level}`}
                        className="grid h-10 w-full place-items-center rounded-xl border border-line text-red-text transition hover:bg-red-bg"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            {!locked && (
              <button
                type="button"
                onClick={addDraftLevel}
                disabled={draftLevels.length >= maxLevels}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-input px-4 text-sm font-semibold text-ink transition hover:bg-hover disabled:opacity-50"
              >
                <Plus size={16} />
                Add Level
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {locked ? (
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-brand px-5 text-sm font-semibold text-brand transition-all duration-200 hover:bg-brand-soft active:scale-95"
              >
                <Unlock size={16} />
                Unlock Chain
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold text-ink transition hover:bg-hover active:scale-95"
                >
                  <X size={16} />
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveAndLock}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-md shadow-brand/25 transition-all duration-200 hover:bg-brand-dark active:scale-95"
                >
                  <Save size={16} />
                  Save &amp; Lock Chain
                </button>
              </>
            )}
          </div>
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
                    New subscription purchases will use your edited level incentives after you
                    save and re-lock.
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
