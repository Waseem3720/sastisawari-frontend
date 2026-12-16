import { useState } from "react";
import { Truck, X } from "lucide-react";
import { FieldLabel, Switch } from "../SettingsUI.jsx";
import {
  FREIGHT_VEHICLE_CATEGORIES,
  validateFreightVehicleFareInput,
  validateFreightZoneFareInput,
} from "../../utils/freightValidation.js";

const inputClass =
  "mt-1.5 h-11 w-full rounded-xl border border-line bg-input px-3.5 text-sm text-ink outline-none transition focus:border-brand placeholder:text-ink-muted";

export default function FreightZoneFareModal({
  mode = "global",
  item = null,
  zones = [],
  vehicleTypes = [],
  onClose,
  onSave,
}) {
  const isZoneMode = mode === "zone";
  const isEdit = Boolean(item);

  const vehicleOptions = (() => {
    const map = new Map();
    for (const cat of FREIGHT_VEHICLE_CATEGORIES) {
      map.set(cat.code, {
        code: cat.code,
        label: cat.label,
        maxWeight: cat.defaultMaxKg,
      });
    }
    for (const vt of vehicleTypes) {
      const code = String(vt?.code || "").trim().toLowerCase();
      if (!code || map.has(code)) continue;
      map.set(code, {
        code,
        label: vt.title || vt.name || code,
        maxWeight: vt.max_weight_kg || null,
      });
    }
    return Array.from(map.values());
  })();

  const [form, setForm] = useState({
    zone_id: item?.zone_id ?? (zones[0]?.id || ""),
    vehicle_type_code: item?.vehicle_type_code ?? (vehicleOptions[0]?.code || "small_truck_s"),
    base_fare: item?.base_fare ?? "1500",
    min_distance_km: item?.min_distance_km ?? "5",
    min_fare: item?.min_fare ?? "1800",
    per_km_rate: item?.per_km_rate ?? "85",
    per_minute_rate: item?.per_minute_rate ?? "5",
    loader_rate_per_person: item?.loader_rate_per_person ?? "500",
    closed_body_surcharge: item?.closed_body_surcharge ?? "400",
    night_surcharge_flat: item?.night_surcharge_flat ?? "0",
    max_weight_kg_override: item?.max_weight_kg_override ?? "",
    max_volume_cbm: item?.max_volume_cbm ?? "",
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
      ? validateFreightZoneFareInput(form)
      : validateFreightVehicleFareInput(form);

    if (!check.ok) {
      setError(check.error);
      return;
    }

    setSaving(true);
    try {
      await onSave(check.value);
      onClose();
    } catch (err) {
      setError(err?.message || "Failed to save Freight fare rule.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4 backdrop-blur-[1px]">
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[92vh] w-full max-w-[620px] animate-pop flex-col overflow-hidden rounded-2xl border border-line/70 bg-surface shadow-2xl"
      >
        <div className="flex flex-none items-center justify-between gap-3 border-b border-line-soft bg-page/60 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-brand text-white shadow-sm shadow-brand/30">
              <Truck size={18} />
            </span>
            <div>
              <h3 className="text-base font-bold text-ink">
                {isZoneMode
                  ? isEdit
                    ? "Edit Freight Zone Fare Override"
                    : "Add Freight Zone Fare Override"
                  : isEdit
                    ? "Edit Global Freight Vehicle Fare"
                    : "Configure Freight Vehicle Fare"}
              </h3>
              <p className="text-[11.5px] text-ink-muted">
                {isZoneMode
                  ? "Overrides default Freight pricing when pickup falls inside this zone"
                  : "Citywide default Freight pricing, loader rate & payload limits for a truck category"}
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
                <FieldLabel info="Operational zone where this Freight override applies.">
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
              <FieldLabel info="Freight category or Identity vehicle code.">
                Freight Vehicle Category *
              </FieldLabel>
              <select
                value={form.vehicle_type_code}
                onChange={setField("vehicle_type_code")}
                disabled={isEdit}
                required
                className={inputClass}
              >
                <option value="">Select category...</option>
                {vehicleOptions.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label} ({opt.code})
                    {opt.maxWeight ? ` · up to ${opt.maxWeight} kg` : ""}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <FieldLabel info="Flat dispatch/vehicle base charge.">Base Fare (PKR) *</FieldLabel>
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
              <FieldLabel info="Included base distance before extra per-km charges start.">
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
              <FieldLabel info="Minimum total vehicle/distance fare before optional surcharges.">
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
              <FieldLabel info="Transit duration rate per minute.">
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
              <FieldLabel info="Fee charged per loading/unloading helper for this vehicle category.">
                Loader Fee / Person (PKR)
              </FieldLabel>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.loader_rate_per_person}
                onChange={setField("loader_rate_per_person")}
                className={inputClass}
              />
            </label>

            <label className="block">
              <FieldLabel info="Extra fee when closed/container body protection is requested.">
                Closed Body Surcharge (PKR)
              </FieldLabel>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.closed_body_surcharge}
                onChange={setField("closed_body_surcharge")}
                className={inputClass}
              />
            </label>

            <label className="block">
              <FieldLabel info="Flat night dispatch surcharge when night pricing is enabled.">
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

            {!isZoneMode && (
              <>
                <label className="block">
                  <FieldLabel info="Maximum payload weight (kg) allowed for this vehicle category.">
                    Max Weight Capacity (kg)
                  </FieldLabel>
                  <input
                    type="number"
                    step="1"
                    min="1"
                    value={form.max_weight_kg_override}
                    onChange={setField("max_weight_kg_override")}
                    placeholder="e.g. 1000"
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <FieldLabel info="Optional maximum cargo volume in cubic meters (CBM).">
                    Max Cargo Volume (CBM)
                  </FieldLabel>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={form.max_volume_cbm}
                    onChange={setField("max_volume_cbm")}
                    placeholder="e.g. 6.5"
                    className={inputClass}
                  />
                </label>
              </>
            )}
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-line-soft bg-page/60 px-4 py-3">
            <div>
              <p className="text-[13px] font-semibold text-ink">
                {isZoneMode ? "Active Zone Override" : "Active Freight Vehicle Rule"}
              </p>
              <p className="text-[11.5px] text-ink-muted">
                Inactive rules are skipped during Freight estimate calculations
              </p>
            </div>
            <Switch
              checked={Boolean(form.is_active)}
              onChange={(val) => setForm((cur) => ({ ...cur, is_active: val }))}
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-300/60 bg-red-bg px-3.5 py-2.5 text-xs font-semibold text-red-text">
              {error}
            </div>
          )}
        </div>

        <div className="flex flex-none justify-end gap-2 border-t border-line-soft bg-page/40 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-[13px] font-semibold text-ink-soft transition hover:bg-hover hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-brand px-5 py-2 text-[13px] font-semibold text-white shadow-sm shadow-brand/30 transition hover:bg-brand-dark disabled:opacity-60"
          >
            {saving ? "Saving..." : isEdit ? "Save Changes" : "Create Fare Rule"}
          </button>
        </div>
      </form>
    </div>
  );
}
