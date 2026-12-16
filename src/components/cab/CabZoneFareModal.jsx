import { useState } from "react";
import { Car, X } from "lucide-react";
import { FieldLabel, Switch } from "../SettingsUI.jsx";
import { validateVehicleFareInput, validateZoneFareInput } from "../../utils/cabValidation.js";

const inputClass =
  "mt-1.5 h-11 w-full rounded-xl border border-line bg-input px-3.5 text-sm text-ink outline-none transition focus:border-brand placeholder:text-ink-muted";

export default function CabZoneFareModal({
  mode = "global",
  item = null,
  zones = [],
  vehicleTypes = [],
  onClose,
  onSave,
}) {
  const isZoneMode = mode === "zone";
  const isEdit = Boolean(item);

  const [form, setForm] = useState({
    zone_id: item?.zone_id ?? (zones[0]?.id || ""),
    vehicle_type_code: item?.vehicle_type_code ?? (vehicleTypes[0]?.code || ""),
    base_fare: item?.base_fare ?? "100",
    min_distance_km: item?.min_distance_km ?? "2",
    min_fare: item?.min_fare ?? "150",
    per_km_rate: item?.per_km_rate ?? "40",
    per_minute_rate: item?.per_minute_rate ?? "5",
    waiting_charge_per_min: item?.waiting_charge_per_min ?? "0",
    night_surcharge_flat: item?.night_surcharge_flat ?? "0",
    is_active: item?.is_active ?? true,
  });

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const setField = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const check = isZoneMode
      ? validateZoneFareInput(form)
      : validateVehicleFareInput(form);

    if (!check.ok) {
      setError(check.error);
      return;
    }

    setSaving(true);
    try {
      await onSave(check.value);
      onClose();
    } catch (err) {
      setError(err?.message || "Failed to save fare configuration.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4 backdrop-blur-[1px]">
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[92vh] w-full max-w-[600px] animate-pop flex-col overflow-hidden rounded-2xl border border-line/70 bg-surface shadow-2xl"
      >
        <div className="flex flex-none items-center justify-between gap-3 border-b border-line-soft bg-page/60 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-brand text-white shadow-sm shadow-brand/30">
              <Car size={18} />
            </span>
            <div>
              <h3 className="text-base font-bold text-ink">
                {isZoneMode
                  ? isEdit
                    ? "Edit Zone Fare Override"
                    : "Add Zone Fare Override"
                  : isEdit
                    ? "Edit Global Vehicle Fare"
                    : "Configure Vehicle Fare"}
              </h3>
              <p className="text-[11.5px] text-ink-muted">
                {isZoneMode
                  ? "Overrides the default vehicle fare inside the selected zone"
                  : "Citywide default Cab pricing for a vehicle category"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-hover hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <div className={`grid gap-4 ${isZoneMode ? "sm:grid-cols-2" : "sm:grid-cols-1"}`}>
            {isZoneMode && (
              <label className="block">
                <FieldLabel info="Operational zone where this pricing rule applies.">
                  Operational Zone *
                </FieldLabel>
                <select
                  value={form.zone_id}
                  onChange={setField("zone_id")}
                  disabled={isEdit}
                  required
                  className={inputClass}
                >
                  <option value="">Select zone...</option>
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name} ({z.city})
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="block">
              <FieldLabel info="Vehicle category configured in Identity Vehicle Types.">
                Vehicle Category *
              </FieldLabel>
              <select
                value={form.vehicle_type_code}
                onChange={setField("vehicle_type_code")}
                disabled={isEdit}
                required
                className={inputClass}
              >
                <option value="">Select vehicle category...</option>
                {vehicleTypes.map((vt) => (
                  <option key={vt.id || vt.code} value={String(vt.code).toLowerCase()}>
                    {vt.title || vt.name} ({String(vt.code).toLowerCase()})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <FieldLabel info="Starting flat fare applied to every trip.">Base Fare (PKR) *</FieldLabel>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.base_fare}
                onChange={setField("base_fare")}
                className={inputClass}
              />
            </label>

            <label className="block">
              <FieldLabel info="Included initial distance before per-km charges start.">
                Min Included Distance (km) *
              </FieldLabel>
              <input
                type="number"
                step="0.1"
                min="0"
                required
                value={form.min_distance_km}
                onChange={setField("min_distance_km")}
                className={inputClass}
              />
            </label>

            <label className="block">
              <FieldLabel info="Lowest recommended total before night and surge adjustments.">
                Minimum Fare (PKR) *
              </FieldLabel>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.min_fare}
                onChange={setField("min_fare")}
                className={inputClass}
              />
            </label>

            <label className="block">
              <FieldLabel info="Rate per km beyond included minimum distance.">
                Per KM Rate (PKR) *
              </FieldLabel>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.per_km_rate}
                onChange={setField("per_km_rate")}
                className={inputClass}
              />
            </label>

            <label className="block">
              <FieldLabel info="Rate per minute of estimated trip duration.">
                Per Minute Rate (PKR)
              </FieldLabel>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.per_minute_rate}
                onChange={setField("per_minute_rate")}
                className={inputClass}
              />
            </label>

            <label className="block">
              <FieldLabel info="Waiting charge per minute after driver arrival grace window.">
                Waiting Charge / Min (PKR)
              </FieldLabel>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.waiting_charge_per_min}
                onChange={setField("waiting_charge_per_min")}
                className={inputClass}
              />
            </label>

            <label className="block sm:col-span-2">
              <FieldLabel info="Flat surcharge added during the configured night window.">
                Night Flat Surcharge (PKR)
              </FieldLabel>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.night_surcharge_flat}
                onChange={setField("night_surcharge_flat")}
                className={inputClass}
              />
            </label>
          </div>

          {!isZoneMode && (
            <div className="flex items-center justify-between gap-4 rounded-xl border border-line-soft bg-page/60 px-4 py-3">
              <div>
                <p className="text-[13px] font-semibold text-ink">Active Global Vehicle Rule</p>
                <p className="text-[11.5px] text-ink-soft">
                  Allow server recommended fare calculation for this Cab category.
                </p>
              </div>
              <Switch
                size="sm"
                checked={Boolean(form.is_active)}
                label="Active Global Vehicle Rule"
                onChange={(value) => setForm((current) => ({ ...current, is_active: value }))}
              />
            </div>
          )}

          {error && (
            <p className="rounded-xl bg-red-bg px-3.5 py-2.5 text-xs font-semibold text-red-text">
              {error}
            </p>
          )}
        </div>

        <div className="flex flex-none items-center justify-end gap-2.5 border-t border-line-soft bg-page/40 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl border border-line bg-surface px-4 text-xs font-semibold text-ink-soft transition hover:bg-hover hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="h-10 rounded-xl bg-brand px-5 text-xs font-semibold text-white shadow-sm shadow-brand/30 transition hover:bg-brand-dark disabled:opacity-60"
          >
            {saving ? "Saving..." : isEdit ? "Update Rule" : "Save Rule"}
          </button>
        </div>
      </form>
    </div>
  );
}
