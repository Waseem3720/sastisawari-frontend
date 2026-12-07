import { useState } from "react";
import { useRemoteList } from "../api/collection.js";
import PageHero from "../components/PageHero.jsx";
import { confirmDelete } from "../store/confirmStore.js";
import { Pencil, Plus, Trash2, X, Car } from "lucide-react";
import { showToast } from "../store/toastStore.js";

const inputClass =
  "h-12 w-full rounded-xl border border-line bg-input px-4 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 placeholder:text-ink-muted";

const slugifyCode = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 30);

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
  const [codeEdited, setCodeEdited] = useState(isEdit);
  const [form, setForm] = useState({
    title: item?.title ?? "",
    code: item?.code ?? "",
    seating_capacity: item?.seating_capacity ?? "",
    luggage_capacity_bags: item?.luggage_capacity_bags ?? "0",
    max_weight_kg: item?.max_weight_kg ?? "",
    icon_url: item?.icon_url ?? "",
    is_active: item?.is_active ?? true,
  });
  const [error, setError] = useState("");

  const handleTitleChange = (event) => {
    const title = event.target.value;
    setForm((current) => ({
      ...current,
      title,
      code: codeEdited ? current.code : slugifyCode(title),
    }));
  };

  const handleCodeChange = (event) => {
    setCodeEdited(true);
    setForm((current) => ({ ...current, code: slugifyCode(event.target.value) }));
  };

  const setField = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = (event) => {
    event.preventDefault();
    setError("");

    const title = form.title.trim();
    const code = slugifyCode(form.code || title);
    const seating = Number(form.seating_capacity);
    const luggage = form.luggage_capacity_bags === "" ? 0 : Number(form.luggage_capacity_bags);
    const maxWeight = form.max_weight_kg === "" ? null : Number(form.max_weight_kg);

    if (!title) {
      setError("Title is required.");
      return;
    }
    if (!code) {
      setError("Code is required (letters, numbers, underscores).");
      return;
    }
    if (types.some((t) => t.id !== item?.id && String(t.code || "").toLowerCase() === code)) {
      setError("A vehicle type with this code already exists.");
      return;
    }
    if (!Number.isInteger(seating) || seating <= 0) {
      setError("Seating capacity must be a positive whole number.");
      return;
    }
    if (!Number.isInteger(luggage) || luggage < 0) {
      setError("Luggage bags must be 0 or greater.");
      return;
    }
    if (maxWeight !== null && (!Number.isFinite(maxWeight) || maxWeight < 0)) {
      setError("Max weight must be a valid non-negative number.");
      return;
    }

    onSave({
      code,
      title,
      seating_capacity: seating,
      luggage_capacity_bags: luggage,
      max_weight_kg: maxWeight,
      icon_url: form.icon_url.trim() || null,
      is_active: Boolean(form.is_active),
    });

    showToast(isEdit ? "Vehicle type updated successfully" : "Vehicle type added successfully");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <form
        onSubmit={submit}
        className="flex max-h-[92vh] w-full max-w-[680px] animate-pop flex-col overflow-hidden rounded-2xl bg-surface shadow-2xl"
      >
        <div className="flex flex-none items-center justify-between border-b border-line bg-input px-6 py-4">
          <h3 className="text-lg font-bold text-ink">Vehicle Type</h3>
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
                onChange={handleTitleChange}
                placeholder="e.g. Car"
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
                onChange={handleCodeChange}
                placeholder="e.g. car, bike, rikshaw"
                className={`mt-1.5 ${inputClass}`}
              />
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
              <span className="text-[13px] font-semibold text-ink">Luggage Capacity (Bags)</span>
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
                step="0.01"
                value={form.max_weight_kg ?? ""}
                onChange={setField("max_weight_kg")}
                placeholder="Optional (e.g. 500)"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <div>
              <span className="block text-[13px] font-semibold text-ink">Status</span>
              <div className="mt-1.5 flex h-12 items-center">
                <StatusToggle
                  checked={Boolean(form.is_active)}
                  label="Vehicle type status"
                  onChange={() =>
                    setForm((current) => ({ ...current, is_active: !current.is_active }))
                  }
                />
              </div>
            </div>
          </div>

          <label className="mt-4 block">
            <span className="text-[13px] font-semibold text-ink">Icon URL</span>
            <input
              type="url"
              maxLength={500}
              value={form.icon_url ?? ""}
              onChange={setField("icon_url")}
              placeholder="Optional https://... icon image URL (max 500 chars)"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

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
        return current.map((item) =>
          item.id === modal.item.id ? { ...item, ...values } : item
        );
      }

      return [{ ...values, id: `vt-${Date.now().toString(36)}` }, ...current];
    });

  const toggleActive = (id) =>
    setTypes((current) =>
      current.map((item) => (item.id === id ? { ...item, is_active: !item.is_active } : item))
    );

  const removeType = (id) => {
    setTypes((current) => current.filter((item) => item.id !== id));
    showToast("Vehicle type deleted", "error");
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Vehicle Type" icon={Car} />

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
          <table className="w-full min-w-[820px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {["Title", "Code", "Icon", "Active", "Seats", "Luggage / Max kg", "Actions"].map((label) => (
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
                  <td className="border-b border-line-soft px-4 py-3 font-mono text-xs text-ink-soft">
                    {item.code}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    {item.icon_url ? (
                      <img
                        src={item.icon_url}
                        alt={item.title}
                        className="size-10 rounded-full object-cover"
                      />
                    ) : (
                      <span className="grid size-10 place-items-center rounded-full bg-avatar text-ink-muted">
                        <Car size={18} />
                      </span>
                    )}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <StatusToggle
                      checked={Boolean(item.is_active)}
                      label={`Active status for ${item.title}`}
                      onChange={() => toggleActive(item.id)}
                    />
                  </td>
                  <td className="border-b border-line-soft px-4 py-3 text-ink">
                    {item.seating_capacity}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3 text-ink-soft">
                    {item.luggage_capacity_bags ?? 0} bags
                    {item.max_weight_kg ? ` · ${item.max_weight_kg} kg` : ""}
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
                        onClick={() => confirmDelete(() => removeType(item.id), "Delete this vehicle type?")}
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
