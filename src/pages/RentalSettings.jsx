import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Car,
  CheckCircle2,
  ClipboardList,
  Clock,
  Package,
  ShieldCheck,
} from "lucide-react";
import { api } from "../api/client.js";
import PageHero from "../components/PageHero.jsx";
import {
  FieldLabel,
  SettingInput,
  SettingsCard,
  Switch,
} from "../components/SettingsUI.jsx";
import { RentalPackagesSection } from "./RentalPackage.jsx";
import { showToast } from "../store/toastStore.js";
import {
  DEFAULT_RENTAL_SETTINGS,
  validateRentalSettingsInput,
} from "../utils/rentalValidation.js";

const TABS = [
  { id: "rules", label: "Service & Driver Rules", icon: ShieldCheck },
  { id: "overtime", label: "Overtime, Bidding & Cancel", icon: Clock },
  { id: "vehicles", label: "Allowed Vehicles", icon: Car },
  { id: "packages", label: "Rental Packages", icon: Package },
];

export default function RentalSettings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState(
    TABS.some((t) => t.id === initialTab) ? initialTab : "rules"
  );

  useEffect(() => {
    const paramTab = searchParams.get("tab");
    if (paramTab && TABS.some((t) => t.id === paramTab)) {
      setActiveTab(paramTab);
    }
  }, [searchParams]);

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    if (tabId === "packages") {
      setSearchParams({ tab: "packages" }, { replace: true });
    } else if (searchParams.has("tab")) {
      setSearchParams({}, { replace: true });
    }
  };
  const [loading, setLoading] = useState(true);
  const [vehicleTypes, setVehicleTypes] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_RENTAL_SETTINGS);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    const pendingErrors = [];

    const [vehiclesRes, settingsRes] = await Promise.allSettled([
      api.get("/admin/vehicles/types"),
      api.get("/admin/rental/settings"),
    ]);

    if (vehiclesRes.status === "fulfilled") {
      setVehicleTypes(Array.isArray(vehiclesRes.value) ? vehiclesRes.value : []);
    } else {
      pendingErrors.push(`Vehicle categories: ${vehiclesRes.reason?.message || "Failed to load"}`);
    }

    if (settingsRes.status === "fulfilled" && settingsRes.value) {
      setSettings({ ...DEFAULT_RENTAL_SETTINGS, ...settingsRes.value });
      setDirty(false);
    } else if (settingsRes.status === "rejected") {
      pendingErrors.push(`Rental settings: ${settingsRes.reason?.message || "Failed to load"}`);
    }

    setLoadError(pendingErrors.join(" | "));
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const activeVehicles = useMemo(
    () => (Array.isArray(vehicleTypes) ? vehicleTypes : []).filter((v) => v && v.is_active !== false),
    [vehicleTypes]
  );

  const patchSetting = (key, value) => {
    setSettings((cur) => ({ ...cur, [key]: value }));
    setDirty(true);
  };

  const toggleAllowedVehicle = (code) => {
    const clean = String(code || "").trim().toLowerCase();
    if (!clean) return;
    setSettings((cur) => {
      const list = Array.isArray(cur.allowed_vehicle_codes) ? cur.allowed_vehicle_codes : [];
      const exists = list.includes(clean);
      const next = exists ? list.filter((c) => c !== clean) : [...list, clean];
      return { ...cur, allowed_vehicle_codes: next };
    });
    setDirty(true);
  };

  const handleSave = async () => {
    const validation = validateRentalSettingsInput(settings);
    if (!validation.ok) {
      showToast(validation.error, "error");
      return;
    }
    setSaving(true);
    try {
      const saved = await api.put("/admin/rental/settings", validation.payload);
      setSettings({ ...DEFAULT_RENTAL_SETTINGS, ...(saved || validation.payload) });
      setDirty(false);
      showToast("Rental settings saved");
    } catch (err) {
      showToast(err.message || "Failed to save rental settings", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Rental Settings" icon={ClipboardList} />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3 ring-1 ring-line/70">
        <div className="flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-brand text-white shadow-sm shadow-brand/25"
                    : "bg-input text-ink-soft hover:bg-hover hover:text-ink"
                }`}
              >
                <Icon size={15} />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/booking-history/rental"
            className="inline-flex items-center gap-1.5 rounded-xl bg-input px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-hover"
          >
            Rental History
          </Link>
          {activeTab !== "packages" && (
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white transition active:scale-95 ${
                dirty ? "bg-brand hover:bg-brand-dark shadow-sm shadow-brand/25" : "bg-brand/80 hover:bg-brand"
              }`}
            >
              <CheckCircle2 size={14} />
              {saving ? "Saving..." : dirty ? "Save Settings *" : "Save Settings"}
            </button>
          )}
        </div>
      </div>

      {loadError && (
        <div className="rounded-xl bg-red-bg px-4 py-3 text-xs font-semibold text-red-text">
          {loadError}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl bg-surface p-8 text-center text-sm text-ink-muted ring-1 ring-line/70">
          Loading Rental configuration...
        </div>
      ) : (
        <>
          {activeTab === "rules" && (
            <SettingsCard
              title="Service Availability & Driver Options"
              subtitle="Controls whether Rental bookings are active and which chauffeur/destination rules apply"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-xl bg-input px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-ink">Enable Rental Service</p>
                    <p className="text-xs text-ink-muted">Syncs with Services (`svc-rental` status)</p>
                  </div>
                  <Switch
                    checked={Boolean(settings.service_enabled)}
                    onChange={(val) => patchSetting("service_enabled", val)}
                  />
                </div>

                <div className="flex items-center justify-between rounded-xl bg-input px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-ink">Allow Chauffeur (With Driver)</p>
                    <p className="text-xs text-ink-muted">Captains accept and execute hourly Rental trips</p>
                  </div>
                  <Switch
                    checked={Boolean(settings.allow_with_driver)}
                    onChange={(val) => patchSetting("allow_with_driver", val)}
                  />
                </div>

                <div className="flex items-center justify-between rounded-xl bg-input px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-ink">Allow Self-Drive Requests</p>
                    <p className="text-xs text-ink-muted">Permit bookings with `with_driver: false`</p>
                  </div>
                  <Switch
                    checked={Boolean(settings.allow_self_drive)}
                    onChange={(val) => patchSetting("allow_self_drive", val)}
                  />
                </div>

                <div className="flex items-center justify-between rounded-xl bg-input px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-ink">Require Destination Address</p>
                    <p className="text-xs text-ink-muted">Leave off to allow open-ended local Rentals</p>
                  </div>
                  <Switch
                    checked={Boolean(settings.require_destination_address)}
                    onChange={(val) => patchSetting("require_destination_address", val)}
                  />
                </div>

                <div>
                  <FieldLabel label="Minimum Booked Hours" />
                  <SettingInput
                    type="number"
                    min="1"
                    max="168"
                    value={settings.min_booked_hours}
                    onChange={(v) => patchSetting("min_booked_hours", v)}
                  />
                </div>

                <div>
                  <FieldLabel label="Maximum Booked Hours" />
                  <SettingInput
                    type="number"
                    min="1"
                    max="720"
                    value={settings.max_booked_hours}
                    onChange={(v) => patchSetting("max_booked_hours", v)}
                  />
                </div>
              </div>
            </SettingsCard>
          )}

          {activeTab === "overtime" && (
            <SettingsCard
              title="Overtime, Bidding & Cancellation Policy"
              subtitle="Authoritative server rules used on offer floor, trip completion surcharges, and scheduling"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-xl bg-input px-4 py-3 sm:col-span-2">
                  <div>
                    <p className="text-sm font-semibold text-ink">Allow Driver Counter-Bidding</p>
                    <p className="text-xs text-ink-muted">
                      When disabled, Rentals use fixed package pricing (`svc-rental` Bid Status)
                    </p>
                  </div>
                  <Switch
                    checked={Boolean(settings.bidding_enabled)}
                    onChange={(val) => patchSetting("bidding_enabled", val)}
                  />
                </div>

                <div>
                  <FieldLabel label="Overtime Grace Period (Minutes)" />
                  <SettingInput
                    type="number"
                    min="0"
                    max="120"
                    value={settings.overtime_grace_minutes}
                    onChange={(v) => patchSetting("overtime_grace_minutes", v)}
                  />
                </div>

                <div>
                  <FieldLabel label="Max Bid Discount Below Package Fare (%)" />
                  <SettingInput
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={settings.default_min_bid_below_percent}
                    onChange={(v) => patchSetting("default_min_bid_below_percent", v)}
                  />
                </div>

                <div>
                  <FieldLabel label="Free Cancellation Window (Minutes before pickup)" />
                  <SettingInput
                    type="number"
                    min="0"
                    max="10080"
                    value={settings.cancellation_free_window_mins}
                    onChange={(v) => patchSetting("cancellation_free_window_mins", v)}
                  />
                </div>

                <div>
                  <FieldLabel label="Minimum Advance Notice for Scheduled Rentals (Minutes)" />
                  <SettingInput
                    type="number"
                    min="0"
                    max="10080"
                    value={settings.advance_booking_min_minutes}
                    onChange={(v) => patchSetting("advance_booking_min_minutes", v)}
                  />
                </div>

                <div>
                  <FieldLabel label="Driver Search Timer (Seconds)" />
                  <SettingInput
                    type="number"
                    min="15"
                    max="3600"
                    value={settings.search_timer_seconds}
                    onChange={(v) => patchSetting("search_timer_seconds", v)}
                  />
                </div>
              </div>
            </SettingsCard>
          )}

          {activeTab === "vehicles" && (
            <SettingsCard
              title="Allowed Rental Vehicle Categories"
              subtitle="Only drivers whose active registered vehicle category is checked here can bid or view Rental requests"
            >
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {activeVehicles.map((vt) => {
                  const code = String(vt.code || "").trim().toLowerCase();
                  const checked = (settings.allowed_vehicle_codes || []).includes(code);
                  return (
                    <label
                      key={code}
                      className={`flex cursor-pointer items-center justify-between rounded-xl border px-4 py-3 transition ${
                        checked ? "border-brand bg-brand-soft/40" : "border-line bg-input"
                      }`}
                    >
                      <div>
                        <p className="text-sm font-bold text-ink">{vt.title || vt.name || code}</p>
                        <p className="text-xs text-ink-muted">
                          Code: {code} · {vt.seating_capacity ?? "—"} seats
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAllowedVehicle(code)}
                        className="size-4 accent-brand"
                      />
                    </label>
                  );
                })}
                {activeVehicles.length === 0 && (
                  <p className="text-xs text-ink-muted">
                    No active vehicle types found in Identity service.
                  </p>
                )}
              </div>
            </SettingsCard>
          )}

          {activeTab === "packages" && (
            <RentalPackagesSection externalVehicleTypes={vehicleTypes} />
          )}
        </>
      )}
    </div>
  );
}
