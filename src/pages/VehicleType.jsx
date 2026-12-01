import { useMemo, useRef, useState } from "react";
import { useRemoteList } from "../api/collection.js";
import PageHero from "../components/PageHero.jsx";
import { confirmDelete } from "../store/confirmStore.js";
import { Link } from "react-router-dom";
import { Info, Pencil, Plus, Trash2, Upload, User, X, Car } from "lucide-react";
import { showToast } from "../store/toastStore.js";

const inputClass =
  "h-12 w-full rounded-xl border border-line bg-input px-4 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 placeholder:text-ink-muted";

const numberValue = (value) => (value === null || value === undefined ? "" : String(value));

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

function VehicleTypeModal({ item, onClose, onSave }) {
  const isEdit = Boolean(item);
  const fileRef = useRef(null);
  const [zones] = useRemoteList("/admin/zones/zone");

  const [form, setForm] = useState({
    title: item?.title ?? "",
    persons: item?.persons ?? "",
    active: item?.active ?? true,
    image: item?.image ?? "",
  });
  const [charges, setCharges] = useState(() =>
    zones.reduce((acc, zone) => {
      acc[zone.name] = {
        minDistance: "",
        minDistanceCharge: "",
        perKmCharge: "",
        holdCharge: "",
        minuteCharge: "",
        nightCharge: "",
        ...(item?.zoneCharges?.[zone.name] ?? {}),
      };
      return acc;
    }, {})
  );
  const [showFareInfo, setShowFareInfo] = useState(false);
  const [error, setError] = useState("");

  const setField = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const setCharge = (zoneName, key, value) =>
    setCharges((current) => ({
      ...current,
      [zoneName]: { ...current[zoneName], [key]: value },
    }));

  const pickImage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => setForm((current) => ({ ...current, image: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const submit = (event) => {
    event.preventDefault();
    setError("");

    if (!form.title.trim()) {
      setError("Title is required.");
      return;
    }
    if (!form.persons || Number(form.persons) <= 0) {
      setError("Person count is required.");
      return;
    }

    onSave({
      title: form.title.trim(),
      persons: Number(form.persons),
      active: form.active,
      image: form.image,
      zoneCharges: charges,
    });

    showToast(isEdit ? "Vehicle type updated successfully" : "Vehicle type added successfully");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <form
        onSubmit={submit}
        className="flex max-h-[92vh] w-full max-w-[760px] animate-pop flex-col overflow-hidden rounded-2xl bg-surface shadow-2xl"
      >
        <div className="flex flex-none items-center justify-between border-b border-line bg-input px-6 py-4">
          <h3 className="text-lg font-bold text-ink">VehicleType</h3>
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
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex h-[120px] w-full max-w-[560px] flex-col items-center justify-center gap-1 rounded-xl bg-input text-center transition hover:bg-hover"
            >
              {form.image ? (
                <img src={form.image} alt="Vehicle type" className="h-full w-full rounded-xl object-cover" />
              ) : (
                <>
                  <span className="flex items-center gap-2 text-[14px] font-semibold text-ink-soft">
                    upload image
                    <Upload size={18} />
                  </span>
                </>
              )}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={pickImage}
              className="hidden"
            />
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Title</span>
              <input
                type="text"
                value={form.title}
                onChange={setField("title")}
                placeholder="Enter Title"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Person</span>
              <input
                type="number"
                min="1"
                value={form.persons}
                onChange={setField("persons")}
                placeholder="Enter Person"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>
          </div>

          <div className="mt-4">
            <span className="block text-[13px] font-semibold text-ink">Status</span>
            <div className="mt-1.5 h-12">
              <StatusToggle
                checked={form.active}
                label="Vehicle type status"
                onChange={() => setForm((current) => ({ ...current, active: !current.active }))}
              />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <h4 className="text-[16px] font-bold text-ink">Zone Charges</h4>
            <button
              type="button"
              onClick={() => setShowFareInfo((current) => !current)}
              className="flex items-center gap-1.5 text-[13px] font-semibold text-brand transition hover:text-brand-dark"
            >
              <Info size={15} />
              Fare Calculation Info
            </button>
          </div>

          {showFareInfo && (
            <p className="mt-3 rounded-xl bg-brand-soft px-4 py-3 text-[13px] leading-relaxed text-ink">
              Total Fare = Minimum Distance Charge + (Extra Km × Per Km Charge) + Hold Charge +
              Minute Charge + Night Charges Increment.
            </p>
          )}

          <div className="mt-2">
            {zones.map((zone, index) => (
              <div
                key={zone.id}
                className={`${index === 0 ? "pt-3" : "mt-5 border-t border-line pt-5"}`}
              >
                <h5 className="text-[17px] font-bold text-brand">{zone.name}</h5>

                <div className="mt-3 grid gap-4 sm:grid-cols-3">
                  {[
                    ["Minimum Distance (in Km)", "minDistance"],
                    ["Minimum Distance Charge", "minDistanceCharge"],
                    ["Per Km Charge", "perKmCharge"],
                    ["Hold Charge", "holdCharge"],
                    ["Minute Charge", "minuteCharge"],
                  ].map(([label, key]) => (
                    <label key={key} className="block">
                      <span className="text-[13px] font-semibold text-ink">{label}</span>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={numberValue(charges[zone.name][key])}
                        onChange={(event) => setCharge(zone.name, key, event.target.value)}
                        placeholder={`Enter ${label}`}
                        className={`mt-1.5 ${inputClass}`}
                      />
                    </label>
                  ))}

                  <label className="block">
                    <span className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                      Increment for Night Charges
                      <Info size={14} className="text-ink-muted" />
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={numberValue(charges[zone.name].nightCharge)}
                      onChange={(event) => setCharge(zone.name, "nightCharge", event.target.value)}
                      placeholder="Enter Increment for Night Charges"
                      className={`mt-1.5 ${inputClass}`}
                    />
                  </label>
                </div>
              </div>
            ))}

            {zones.length === 0 && (
              <p className="mt-4 rounded-xl bg-input px-4 py-3 text-[13px] text-ink-muted">
                Koi zone nahi mila. Pehle Zone page se zone add karein.
              </p>
            )}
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
            {isEdit ? "Edit" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function VehicleType() {
  const [types, setTypes, listStatus] = useRemoteList("/admin/vehicles/types");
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
      current.map((item) => (item.id === id ? { ...item, active: !item.active } : item))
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
          <table className="w-full min-w-[820px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {["Title", "Vehicle type Image", "Active", "Persons", "Actions"].map((label) => (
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
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.title}
                        className="size-11 rounded-full object-cover"
                      />
                    ) : (
                      <span className="grid size-11 place-items-center rounded-full bg-avatar text-ink-muted">
                        <User size={22} />
                      </span>
                    )}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <StatusToggle
                      checked={item.active}
                      label={`Active status for ${item.title}`}
                      onChange={() => toggleActive(item.id)}
                    />
                  </td>
                  <td className="border-b border-line-soft px-4 py-3 text-ink">{item.persons}</td>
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
                  <td colSpan={5} className="px-4 py-14 text-center text-sm text-ink-muted">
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
          onClose={() => setModal(null)}
          onSave={saveType}
        />
      )}
    </div>
  );
}
