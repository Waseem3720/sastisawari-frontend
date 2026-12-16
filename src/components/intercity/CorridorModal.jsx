import { useState } from "react";
import { ArrowRight, Route, X } from "lucide-react";
import { FieldLabel, Switch } from "../SettingsUI.jsx";
import {
  CORRIDOR_TOLL_MODES,
  validateCorridorInput,
} from "../../utils/intercityValidation.js";

const inputClass =
  "mt-1.5 h-11 w-full rounded-xl border border-line bg-input px-3.5 text-sm text-ink outline-none transition focus:border-brand placeholder:text-ink-muted";

export default function CorridorModal({
  corridor,
  existingCorridors,
  cities,
  vehicleTypes,
  onClose,
  onSave,
}) {
  const isEdit = Boolean(corridor);
  const [form, setForm] = useState({
    origin_city_id: corridor?.origin_city_id ?? "",
    destination_city_id: corridor?.destination_city_id ?? "",
    vehicle_type_code: corridor?.vehicle_type_code ?? "",
    base_fare: corridor?.base_fare ?? "",
    included_distance_km: corridor?.included_distance_km ?? "",
    extra_per_km_rate: corridor?.extra_per_km_rate ?? "",
    toll_mode: corridor?.toll_mode ?? "use_global",
    toll_amount: corridor?.toll_amount ?? 0,
    is_active: corridor?.is_active ?? true,
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const showTollAmount =
    form.toll_mode === "charged_separately" || form.toll_mode === "corridor_calculated";

  const setField = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const check = validateCorridorInput(
      form,
      existingCorridors,
      cities,
      vehicleTypes,
      corridor?.id ?? null
    );
    if (!check.ok) {
      setError(check.error);
      return;
    }

    setSaving(true);
    try {
      await onSave(check.value, corridor?.id ?? null);
      onClose();
    } catch (err) {
      setError(err?.message || "Failed to save corridor configuration.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4 backdrop-blur-[1px]">
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[92vh] w-full max-w-[640px] animate-pop flex-col overflow-hidden rounded-2xl border border-line/70 bg-surface shadow-2xl"
      >
        <div className="flex flex-none items-center justify-between gap-3 border-b border-line-soft bg-page/60 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-brand text-white shadow-sm shadow-brand/30">
              <Route size={18} />
            </span>
            <div>
              <h3 className="text-base font-bold text-ink">
                {isEdit ? "Edit Corridor Pricing" : "Add Corridor Pricing"}
              </h3>
              <p className="text-[11.5px] text-ink-muted">
                Configure city-to-city route fare and toll policy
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
          <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
            <label className="block">
              <FieldLabel info="Origin supported city for this route corridor.">
                Origin City *
              </FieldLabel>
              <select
                required
                value={form.origin_city_id}
                onChange={setField("origin_city_id")}
                className={inputClass}
              >
                <option value="">Select origin city</option>
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.is_active === false ? " (Inactive)" : ""}
                  </option>
                ))}
              </select>
            </label>

            <span className="hidden size-11 place-items-center rounded-xl bg-page/70 text-ink-muted sm:grid">
              <ArrowRight size={16} />
            </span>

            <label className="block">
              <FieldLabel info="Destination supported city (must differ from origin).">
                Destination City *
              </FieldLabel>
              <select
                required
                value={form.destination_city_id}
                onChange={setField("destination_city_id")}
                className={inputClass}
              >
                <option value="">Select destination city</option>
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.is_active === false ? " (Inactive)" : ""}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <FieldLabel info="Scope this corridor rate to a specific vehicle category or apply across all categories.">
              Vehicle Category *
            </FieldLabel>
            <select
              value={form.vehicle_type_code}
              onChange={setField("vehicle_type_code")}
              className={inputClass}
            >
              <option value="">All Vehicle Categories</option>
              {vehicleTypes.map((vt) => (
                <option key={vt.id || vt.code} value={String(vt.code || "").toLowerCase()}>
                  {vt.title || vt.code} ({vt.code})
                  {vt.seating_capacity ? ` — ${vt.seating_capacity} seats` : ""}
                  {vt.is_active === false ? " [Inactive]" : ""}
                </option>
              ))}
            </select>
          </label>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block">
              <FieldLabel info="Base corridor fare in PKR covering the included distance.">
                Base Fare (Rs) *
              </FieldLabel>
              <input
                type="number"
                min="0"
                step="any"
                required
                value={form.base_fare}
                onChange={setField("base_fare")}
                placeholder="e.g. 5000"
                className={inputClass}
              />
            </label>

            <label className="block">
              <FieldLabel info="Kilometres included in the base fare before extra-km rate applies.">
                Included Distance (km) *
              </FieldLabel>
              <input
                type="number"
                min="0"
                step="any"
                required
                value={form.included_distance_km}
                onChange={setField("included_distance_km")}
                placeholder="e.g. 300"
                className={inputClass}
              />
            </label>

            <label className="block">
              <FieldLabel info="Per-kilometre surcharge beyond included distance.">
                Extra Per-KM Rate (Rs) *
              </FieldLabel>
              <input
                type="number"
                min="0"
                step="any"
                required
                value={form.extra_per_km_rate}
                onChange={setField("extra_per_km_rate")}
                placeholder="e.g. 35"
                className={inputClass}
              />
            </label>
          </div>

          <div className={`grid gap-4 ${showTollAmount ? "sm:grid-cols-2" : ""}`}>
            <label className="block">
              <FieldLabel info="Toll policy for this corridor.">Toll Policy *</FieldLabel>
              <select value={form.toll_mode} onChange={setField("toll_mode")} className={inputClass}>
                {CORRIDOR_TOLL_MODES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>

            {showTollAmount && (
              <label className="block">
                <FieldLabel info="Corridor toll amount in PKR.">Toll Amount (Rs) *</FieldLabel>
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={form.toll_amount}
                  onChange={setField("toll_amount")}
                  placeholder="0"
                  className={inputClass}
                />
              </label>
            )}
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-line-soft bg-page/60 px-4 py-3">
            <div>
              <p className="text-[13.5px] font-semibold text-ink">Active Corridor</p>
              <p className="text-[12px] text-ink-soft">
                One active corridor allowed per Origin + Destination + Vehicle Category.
              </p>
            </div>
            <Switch
              size="sm"
              checked={Boolean(form.is_active)}
              onChange={(checked) => setForm((current) => ({ ...current, is_active: checked }))}
              label="Corridor active status"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-red-bg px-4 py-2.5 text-[13px] font-semibold text-red-text">
              {error}
            </p>
          )}
        </div>

        <div className="flex flex-none items-center justify-end gap-2.5 border-t border-line-soft bg-page/40 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="h-10 rounded-xl border border-line bg-surface px-5 text-sm font-semibold text-ink transition hover:bg-hover disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="h-10 rounded-xl bg-brand px-6 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95 disabled:opacity-60"
          >
            {saving ? "Saving…" : isEdit ? "Update Corridor" : "Create Corridor"}
          </button>
        </div>
      </form>
    </div>
  );
}
