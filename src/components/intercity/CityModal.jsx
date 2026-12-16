import { useState } from "react";
import { MapPin, X } from "lucide-react";
import { FieldLabel, Switch } from "../SettingsUI.jsx";
import { validateCityInput } from "../../utils/intercityValidation.js";

const inputClass =
  "mt-1.5 h-11 w-full rounded-xl border border-line bg-input px-3.5 text-sm text-ink outline-none transition focus:border-brand placeholder:text-ink-muted";

export default function CityModal({ city, existingCities, onClose, onSave }) {
  const isEdit = Boolean(city);
  const [form, setForm] = useState({
    name: city?.name ?? "",
    latitude: city?.latitude ?? "",
    longitude: city?.longitude ?? "",
    is_active: city?.is_active ?? true,
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const setField = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const check = validateCityInput(form, existingCities, city?.id ?? null);
    if (!check.ok) {
      setError(check.error);
      return;
    }

    setSaving(true);
    try {
      await onSave(check.value, city?.id ?? null);
      onClose();
    } catch (err) {
      setError(err?.message || "Failed to save supported city.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4 backdrop-blur-[1px]">
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[92vh] w-full max-w-[500px] animate-pop flex-col overflow-hidden rounded-2xl border border-line/70 bg-surface shadow-2xl"
      >
        <div className="flex flex-none items-center justify-between gap-3 border-b border-line-soft bg-page/60 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-brand text-white shadow-sm shadow-brand/30">
              <MapPin size={18} />
            </span>
            <div>
              <h3 className="text-base font-bold text-ink">
                {isEdit ? "Edit Supported City" : "Add Supported City"}
              </h3>
              <p className="text-[11.5px] text-ink-muted">
                Required hub details for Intercity routes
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
          <label className="block">
            <FieldLabel info="Unique city name used for Intercity origin and destination matching.">
              City Name *
            </FieldLabel>
            <input
              type="text"
              maxLength={100}
              required
              value={form.name}
              onChange={setField("name")}
              placeholder="e.g. Lahore"
              className={inputClass}
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <FieldLabel info="Decimal latitude between -90 and 90.">Latitude *</FieldLabel>
              <input
                type="number"
                step="any"
                required
                value={form.latitude}
                onChange={setField("latitude")}
                placeholder="e.g. 31.5204"
                className={inputClass}
              />
            </label>

            <label className="block">
              <FieldLabel info="Decimal longitude between -180 and 180.">Longitude *</FieldLabel>
              <input
                type="number"
                step="any"
                required
                value={form.longitude}
                onChange={setField("longitude")}
                placeholder="e.g. 74.3587"
                className={inputClass}
              />
            </label>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-line-soft bg-page/60 px-4 py-3">
            <div>
              <p className="text-[13.5px] font-semibold text-ink">Active City</p>
              <p className="text-[12px] text-ink-soft">
                Available for new Intercity bookings.
              </p>
            </div>
            <Switch
              size="sm"
              checked={Boolean(form.is_active)}
              onChange={(checked) => setForm((current) => ({ ...current, is_active: checked }))}
              label="City active status"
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
            {saving ? "Saving…" : isEdit ? "Update City" : "Create City"}
          </button>
        </div>
      </form>
    </div>
  );
}
