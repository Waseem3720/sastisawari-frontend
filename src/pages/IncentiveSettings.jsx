import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import IncentiveTabs from "../components/IncentiveTabs.jsx";
import { loadSettings, saveSettings } from "../api/settings.js";
import { showToast } from "../store/toastStore.js";

const STORAGE_KEY = "sasti-sawari-driver-incentive";

const defaultSettings = {
  enabled: false,
  dailyFee: 0,
  duration: 24,
  negativeThreshold: 0,
  minWeeklyRides: 5,
  minRideDistance: 2,
  maxLevels: 20,
};

const fields = [
  { key: "dailyFee", label: "Daily Subscription Fee (PKR)" },
  { key: "duration", label: "Duration (hours)" },
  { key: "negativeThreshold", label: "Negative Wallet Threshold" },
  { key: "minWeeklyRides", label: "Min Weekly Rides for Payout" },
  { key: "minRideDistance", label: "Min Ride Distance (KM)" },
  { key: "maxLevels", label: "Max Levels Cap" },
];

export default function IncentiveSettings() {
  const [settings, setSettings] = useState(defaultSettings);

  useEffect(() => {
    let alive = true;
    loadSettings(STORAGE_KEY, defaultSettings)
      .then((data) => alive && setSettings(data))
      .catch(() => { });
    return () => {
      alive = false;
    };
  }, []);

  const setField = (key) => (event) =>
    setSettings((current) => ({ ...current, [key]: event.target.value }));

  const save = async () => {
    const rawThreshold = settings.negativeThreshold;
    const isBlank = typeof rawThreshold === "string" && rawThreshold.trim() === "";
    const parsedThreshold = (
      rawThreshold === null ||
      rawThreshold === undefined ||
      typeof rawThreshold === "boolean" ||
      isBlank
    ) ? NaN : Number(rawThreshold);
    if (!Number.isFinite(parsedThreshold) || parsedThreshold < 0) {
      showToast("Negative Wallet Threshold must be a valid non-negative number", "error");
      return;
    }

    try {
      const payload = { ...settings, negativeThreshold: parsedThreshold };
      await saveSettings(STORAGE_KEY, payload);
      setSettings(payload);
      showToast("Incentive settings saved");
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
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
      </div>

      <div className="mt-5">
        <IncentiveTabs />
      </div>

      <section className="animate-rise mt-5 rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-line/70 transition-colors duration-300 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[17px] font-bold text-ink">Enable Driver Incentive System</h3>
            <p className="mt-1 flex items-center gap-2 text-[13px] font-semibold text-green-text">
              Chain status: {settings.enabled ? "Unlocked" : "Locked"}
              <span
                className={`size-1.5 rounded-full ${settings.enabled ? "bg-green-text" : "bg-ink-muted"}`}
              />
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.enabled}
            aria-label="Enable driver incentive system"
            onClick={() =>
              setSettings((current) => ({ ...current, enabled: !current.enabled }))
            }
            className={`relative inline-flex h-8 w-14 flex-none items-center rounded-full px-1 transition-colors duration-300 ${settings.enabled ? "bg-brand" : "bg-line"
              }`}
          >
            <span
              className={`block size-6 rounded-full bg-surface shadow-sm transition-transform duration-300 ${settings.enabled ? "translate-x-6" : "translate-x-0"
                }`}
            />
          </button>
        </div>

        <div className="mt-6 grid gap-x-6 gap-y-5 sm:grid-cols-2">
          {fields.map((field) => (
            <label key={field.key} className="block">
              <span className="text-[13.5px] font-semibold text-ink">{field.label}</span>
              <input
                type="number"
                min="0"
                value={settings[field.key]}
                onChange={setField(field.key)}
                className="mt-2 h-[56px] w-full rounded-xl border border-line bg-input px-4 text-[15px] text-ink outline-none transition-all duration-200 focus:border-brand"
              />
            </label>
          ))}
        </div>

        <button
          type="button"
          onClick={save}
          className="mt-6 h-11 rounded-xl bg-brand px-6 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
        >
          Save Settings
        </button>

        <p className="mt-5 max-w-[900px] text-[12.5px] leading-relaxed text-ink-soft">
          Flat signup Refer &amp; Earn amount remains separate under App Settings. Driver→driver MLM
          distributes daily subscription fees up the referral chain. Passenger referrers earn a
          one-time bonus equal to the sum of all active levels when their referred driver pays the
          first daily subscription recharge (not recurring pending).
        </p>
      </section>
    </div>
  );
}
