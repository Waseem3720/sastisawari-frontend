import { useState } from "react";
import { MapPin, X } from "lucide-react";
import { FieldLabel, Switch } from "../SettingsUI.jsx";
import { validateZoneInput } from "../../utils/cabValidation.js";

const inputClass =
  "mt-1.5 h-11 w-full rounded-xl border border-line bg-input px-3.5 text-sm text-ink outline-none transition focus:border-brand placeholder:text-ink-muted";

export default function CabZoneModal({ zone, existingZones, onClose, onSave }) {
  const isEdit = Boolean(zone);
  const [form, setForm] = useState({
    name: zone?.name ?? "",
    city: zone?.city ?? "",
    center_lat: zone?.center_lat ?? "",
    center_lng: zone?.center_lng ?? "",
    radius_km: zone?.radius_km ?? "15",
    is_active: zone?.is_active ?? true,
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const setField = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const check = validateZoneInput(form, existingZones, zone?.id ?? null);
    if (!check.ok) {
      setError(check.error);
      return;
    }

    setSaving(true);
    try {
      await onSave(check.value, zone?.id ?? null);
      onClose();
    } catch (err) {
      setError(err?.message || "Failed to save operational zone.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4 backdrop-blur-[1px]">
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[92vh] w-full max-w-[520px] animate-pop flex-col overflow-hidden rounded-2xl border border-line/70 bg-surface shadow-2xl"
      >
        <div className="flex flex-none items-center justify-between gap-3 border-b border-line-soft bg-page/60 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-brand text-white shadow-sm shadow-brand/30">
              <MapPin size={18} />
            </span>
            <div>
              <h3 className="text-base font-bold text-ink">
                {isEdit ? "Edit Operational Zone" : "Add Operational Zone"}
              </h3>
              <p className="text-[11.5px] text-ink-muted">
                Circular geofence used for Cab zone fare matching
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
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <FieldLabel info="Unique operational zone name (e.g. Gulberg Central).">
                Zone Name *
              </FieldLabel>
              <input
                type="text"
                maxLength={100}
                required
                value={form.name}
                onChange={setField("name")}
                placeholder="e.g. Gulberg Central"
                className={inputClass}
              />
            </label>

            <label className="block">
              <FieldLabel info="City this operational zone belongs to.">City *</FieldLabel>
              <input
                type="text"
                maxLength={50}
                required
                value={form.city}
                onChange={setField("city")}
                placeholder="e.g. Lahore"
                className={inputClass}
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block">
              <FieldLabel info="Decimal latitude (-90 to 90).">Latitude *</FieldLabel>
              <input
                type="number"
                step="any"
                min="-90"
                max="90"
                required
                value={form.center_lat}
                onChange={setField("center_lat")}
                placeholder="31.5204"
                className={inputClass}
              />
            </label>

            <label className="block">
              <FieldLabel info="Decimal longitude (-180 to 180).">Longitude *</FieldLabel>
              <input
                type="number"
                step="any"
                min="-180"
                max="180"
                required
                value={form.center_lng}
                onChange={setField("center_lng")}
                placeholder="74.3587"
                className={inputClass}
              />
            </label>

            <label className="block">
              <FieldLabel info="Zone geofence radius in kilometres.">Radius (km) *</FieldLabel>
              <input
                type="number"
                step="any"
                min="0.1"
                max="500"
                required
                value={form.radius_km}
                onChange={setField("radius_km")}
                placeholder="15"
                className={inputClass}
              />
            </label>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-line-soft bg-page/60 px-4 py-3">
            <div>
              <p className="text-[13px] font-semibold text-ink">Active Operational Zone</p>
              <p className="text-[11.5px] text-ink-soft">
                Only active zones apply during Cab pickup zone resolution.
              </p>
            </div>
            <Switch
              size="sm"
              checked={Boolean(form.is_active)}
              label="Active Operational Zone"
              onChange={(value) => setForm((current) => ({ ...current, is_active: value }))}
            />
          </div>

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
            {saving ? "Saving..." : isEdit ? "Update Zone" : "Create Zone"}
          </button>
        </div>
      </form>
    </div>
  );
}
