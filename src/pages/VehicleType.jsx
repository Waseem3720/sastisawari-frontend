import { useState } from "react";
import { useRemoteList } from "../api/collection.js";
import PageHero from "../components/PageHero.jsx";
import { confirmDelete } from "../store/confirmStore.js";
import { Car, Pencil, Plus, Trash2, X } from "lucide-react";
import { showToast } from "../store/toastStore.js";

const inputClass =
  "h-12 w-full rounded-xl border border-line bg-input px-4 text-sm text-ink outline-none transition focus:border-brand placeholder:text-ink-muted";

const slugify = (value) =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 30);

const toNumberOrNull = (value) => {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const number = Number(text);
  return Number.isFinite(number) ? number : null;
};

const showValue = (value) => (value === null || value === undefined || value === "" ? "—" : value);

function StatusToggle({ checked, label, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 flex-none items-center rounded-full px-0.5 transition-colors duration-300 ${
        checked ? "bg-brand" : "bg-line"
      }`}
    >
      <span
        className={`block size-5 rounded-full bg-surface shadow-sm transition-transform duration-300 ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}

function VehicleTypeModal({ item, types, onClose, onSave }) {
  const isEdit = Boolean(item);
  const [codeTouched, setCodeTouched] = useState(isEdit);
  const [form, setForm] = useState({
    title: item?.title ?? "",
    code: item?.code ?? "",
    seating_capacity: item?.seating_capacity ?? "",
    luggage_capacity_bags: item?.luggage_capacity_bags ?? 0,
    max_weight_kg: item?.max_weight_kg ?? "",
    icon_url: item?.icon_url ?? "",
    is_active: item?.is_active ?? true,
  });
  const [error, setError] = useState("");

  const setField = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const onTitleChange = (event) => {
    const title = event.target.value;
    setForm((current) => ({
      ...current,
      title,
      code: codeTouched ? current.code : slugify(title),
    }));
  };

  const submit = (event) => {
    event.preventDefault();
    setError("");

    const title = form.title.trim();
    const code = slugify(form.code || form.title);

    if (!title) return setError("Title is required.");
    if (title.length > 50) return setError("Title cannot be longer than 50 characters.");
    if (!code) return setError("Code is required (letters, numbers and dashes only).");
    if (code.length > 30) return setError("Code cannot be longer than 30 characters.");

    if (types.some((row) => row.id !== item?.id && String(row.code || "").toLowerCase() === code)) {
      return setError("This code is already used by another vehicle type.");
    }

    const seats = Number(form.seating_capacity);
    if (!form.seating_capacity || !Number.isInteger(seats) || seats <= 0) {
      return setError("Seating capacity must be a whole number greater than 0.");
    }

    const luggage = toNumberOrNull(form.luggage_capacity_bags);
    if (luggage !== null && (!Number.isInteger(luggage) || luggage < 0)) {
      return setError("Luggage capacity must be a whole number (0 or more).");
    }

    const maxWeight = toNumberOrNull(form.max_weight_kg);
    if (maxWeight !== null && maxWeight < 0) {
      return setError("Max weight cannot be negative.");
    }

    const iconUrl = form.icon_url.trim();

    onSave({
      title,
      code,
      seating_capacity: seats,
      luggage_capacity_bags: luggage ?? 0,
      max_weight_kg: maxWeight,
      icon_url: iconUrl || null,
      is_active: Boolean(form.is_active),
    });

    showToast(isEdit ? "Vehicle type updated successfully" : "Vehicle type added successfully");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <form
        onSubmit={submit}
        className="flex max-h-[92vh] w-full max-w-[720px] animate-pop flex-col overflow-hidden rounded-2xl bg-surface shadow-2xl"
      >
        <div className="flex flex-none items-center justify-between border-b border-line bg-input px-6 py-4">
          <h3 className="text-lg font-bold text-ink">
            {isEdit ? "Edit Vehicle Type" : "Add Vehicle Type"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-hover hover:text-ink"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Title *</span>
              <input
                type="text"
                maxLength={50}
                value={form.title}
                onChange={onTitleChange}
                placeholder="e.g. Bike"
                autoFocus
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Code *</span>
              <input
                type="text"
                maxLength={30}
                value={form.code}
                onChange={(event) => {
                  setCodeTouched(true);
                  setField("code")(event);
                }}
                placeholder="auto-generated from title"
                className={`mt-1.5 ${inputClass}`}
              />
              <span className="mt-1 block text-[11.5px] text-ink-muted">
                Unique short code, e.g. bike, mini, sedan
              </span>
            </label>

            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Seating Capacity *</span>
              <input
                type="number"
                min="1"
                step="1"
                value={form.seating_capacity}
                onChange={setField("seating_capacity")}
                placeholder="e.g. 4"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Luggage Capacity (bags)</span>
              <input
                type="number"
                min="0"
                step="1"
                value={form.luggage_capacity_bags}
                onChange={setField("luggage_capacity_bags")}
                placeholder="0"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Max Weight (kg)</span>
              <input
                type="number"
                min="0"
                step="any"
                value={form.max_weight_kg}
                onChange={setField("max_weight_kg")}
                placeholder="Optional"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Icon URL</span>
              <input
                type="url"
                value={form.icon_url}
                onChange={setField("icon_url")}
                placeholder="https://..."
                className={`mt-1.5 ${inputClass}`}
              />
            </label>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-4">
            <div>
              <span className="block text-[13px] font-semibold text-ink">Active</span>
              <div className="mt-1.5 h-12">
                <StatusToggle
                  checked={form.is_active}
                  label="Vehicle type status"
                  onChange={() =>
                    setForm((current) => ({ ...current, is_active: !current.is_active }))
                  }
                />
              </div>
            </div>

            {form.icon_url ? (
              <img
                src={form.icon_url}
                alt="Vehicle type icon preview"
                className="size-12 rounded-xl border border-line object-cover"
              />
            ) : null}
          </div>

          {error && (
            <p className="mt-4 rounded-xl bg-red-bg px-4 py-2.5 text-[13px] font-semibold text-red-text">
              {error}
            </p>
          )}
        </div>

        <div className="flex flex-none items-center justify-end gap-3 border-t border-line bg-surface px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl bg-input px-6 text-sm font-semibold text-ink transition hover:bg-line"
          >
            Close
          </button>
          <button
            type="submit"
            className="h-11 rounded-xl bg-brand px-8 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
          >
            {isEdit ? "Update" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function VehicleType() {
  const [types, setTypes] = useRemoteList("/admin/vehicles/types");
  const [modal, setModal] = useState(null);

  const saveType = (values) =>
    setTypes((current) => {
      if (modal.mode === "edit") {
        return current.map((item) => (item.id === modal.item.id ? { ...item, ...values } : item));
      }

      return [{ ...values, id: `vt-${Date.now().toString(36)}` }, ...current];
    });

  const toggleActive = (item) =>
    setTypes((current) =>
      current.map((row) =>
        row.id === item.id ? { ...row, is_active: !row.is_active } : row
      )
    );

  const removeType = (id) => {
    setTypes((current) => current.filter((item) => item.id !== id));
    showToast("Vehicle type deleted", "error");
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="VehicleType" icon={Car} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setModal({ mode: "add" })}
            className="flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white shadow-md shadow-brand/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark active:scale-95"
          >
            <Plus size={17} />
            Add Vehicle Type
          </button>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[880px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {[
                  "Title",
                  "Code",
                  "Icon",
                  "Active",
                  "Seats",
                  "Luggage / Max kg",
                  "Actions",
                ].map((label) => (
                  <th
                    key={label}
                    className="whitespace-nowrap bg-table-head px-4 py-3 text-left font-semibold text-ink first:rounded-l-[10px] last:rounded-r-[10px]"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {types.map((item) => (
                <tr key={item.id} className="transition hover:bg-hover">
                  <td className="border-b border-line-soft px-4 py-3 font-medium text-ink">
                    {item.title}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <span className="rounded-lg bg-input px-2.5 py-1 font-mono text-[12.5px] font-semibold text-ink-soft">
                      {showValue(item.code)}
                    </span>
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    {item.icon_url ? (
                      <img
                        src={item.icon_url}
                        alt={item.title}
                        className="size-11 rounded-xl border border-line object-cover"
                      />
                    ) : (
                      <span className="grid size-11 place-items-center rounded-xl bg-avatar text-ink-muted">
                        <Car size={20} />
                      </span>
                    )}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <StatusToggle
                      checked={Boolean(item.is_active)}
                      label={`Active status for ${item.title}`}
                      onChange={() => toggleActive(item)}
                    />
                  </td>
                  <td className="border-b border-line-soft px-4 py-3 text-ink">
                    {showValue(item.seating_capacity)}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3 text-ink">
                    {showValue(item.luggage_capacity_bags)} / {showValue(item.max_weight_kg)}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setModal({ mode: "edit", item })}
                        aria-label={`Edit ${item.title} vehicle type`}
                        className="grid size-9 place-items-center rounded-xl text-ink-soft transition hover:bg-input hover:text-ink active:scale-95"
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          confirmDelete(() => removeType(item.id), "Delete this vehicle type?")
                        }
                        aria-label={`Delete ${item.title} vehicle type`}
                        className="grid size-9 place-items-center rounded-xl text-brand transition hover:bg-brand-soft active:scale-95"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {types.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-14 text-center text-sm text-ink-muted">
                    No vehicle types yet. Use “Add Vehicle Type” to create one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {modal && (
        <VehicleTypeModal
          item={modal.item}
          types={types}
          onClose={() => setModal(null)}
          onSave={saveType}
        />
      )}
    </div>
  );
}
