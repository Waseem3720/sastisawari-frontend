import { useState } from "react";
import { useRemoteList } from "../api/collection.js";
import { confirmDelete } from "../store/confirmStore.js";
import { Link } from "react-router-dom";
import { Package, Pencil, Plus, Trash2, X } from "lucide-react";
import Dropdown from "../components/Dropdown.jsx";
import PageHero from "../components/PageHero.jsx";
import { rentalVehicleTypes } from "../config/options.js";
import { formatRs } from "../utils/format.js";

const inputClass =
  "h-12 w-full rounded-xl border border-line bg-surface px-4 text-sm text-ink outline-none transition focus:border-brand";

const RsField = ({ label, value, onChange, placeholder }) => (
  <label className="block">
    <span className="text-[13px] font-semibold text-ink">{label}</span>
    <span className="mt-1.5 flex h-12 items-center gap-2 rounded-xl border border-line bg-surface px-4 transition focus-within:border-brand">
      <span className="text-[13.5px] font-semibold text-ink">Rs</span>
      <input
        type="number"
        min="0"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
      />
    </span>
  </label>
);

function PackageModal({ mode, pkg, onClose, onSave }) {
  const isEdit = mode === "edit";

  const [form, setForm] = useState({
    title: pkg?.title ?? "",
    baseFare: pkg?.baseFare ?? "",
    includedHours: pkg?.includedHours ?? "",
    includedDistance: pkg?.includedDistance ?? "",
    extraKmFare: pkg?.extraKmFare ?? "",
    extraHourFare: pkg?.extraHourFare ?? "",
    vehicleType: pkg?.vehicleType && pkg.vehicleType !== "N/A" ? pkg.vehicleType : "",
  });
  const [error, setError] = useState("");

  const setField = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  const submit = (event) => {
    event.preventDefault();

    if (!form.title.trim()) {
      setError("Title is required.");
      return;
    }
    if (!form.vehicleType) {
      setError("Please select a vehicle type.");
      return;
    }

    onSave({
      title: form.title.trim(),
      baseFare: Number(form.baseFare) || 0,
      includedHours: Number(form.includedHours) || 0,
      includedDistance: Number(form.includedDistance) || 0,
      extraKmFare: Number(form.extraKmFare) || 0,
      extraHourFare: Number(form.extraHourFare) || 0,
      vehicleType: form.vehicleType,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <form
        onSubmit={submit}
        className="max-h-[92vh] w-full max-w-[640px] animate-pop overflow-y-auto rounded-2xl bg-surface shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-input px-6 py-4">
          <h3 className="text-lg font-bold text-ink">Rental Package</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-hover hover:text-ink"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-6 py-6">
          {isEdit && (
            <p className="mb-5 text-[15px] font-bold text-ink">🛠️ Edit your Banner here</p>
          )}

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

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <RsField
              label="Base Fare"
              value={form.baseFare}
              onChange={setField("baseFare")}
              placeholder="Enter Base Fare"
            />

            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Included Hours</span>
              <input
                type="number"
                min="0"
                value={form.includedHours}
                onChange={setField("includedHours")}
                placeholder="Enter Included Hours"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Included Distance</span>
              <input
                type="number"
                min="0"
                value={form.includedDistance}
                onChange={setField("includedDistance")}
                placeholder="Enter Included Distance"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <RsField
              label="Extra Km Fare"
              value={form.extraKmFare}
              onChange={setField("extraKmFare")}
              placeholder="Enter Extra Km Fare"
            />

            <RsField
              label="Extra Hour Fare"
              value={form.extraHourFare}
              onChange={setField("extraHourFare")}
              placeholder="Enter Extra Hour Fare"
            />

            <div className="block">
              <span className="text-[13px] font-semibold text-ink">Vehicle Type</span>
              <Dropdown
                value={form.vehicleType}
                options={rentalVehicleTypes}
                onChange={(type) => setForm({ ...form, vehicleType: type })}
                placeholder="Select Vehicle type"
                className={`mt-1.5 ${form.vehicleType ? "" : "[&>button]:border-brand"}`}
                panelClassName="min-w-full"
              />
            </div>
          </div>

          {error && (
            <p className="mt-4 rounded-xl bg-red-bg px-4 py-2.5 text-[13px] font-semibold text-red-text">
              {error}
            </p>
          )}
        </div>

        <div className="sticky bottom-0 flex items-center justify-end gap-3 border-t border-line bg-surface px-6 py-4">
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

export default function RentalPackage() {
  const [packages, setPackages, listStatus] = useRemoteList("/admin/rental/packages");
  const [modal, setModal] = useState(null);

  const savePackage = (values) => {
    setPackages((current) => {
      if (modal.mode === "edit") {
        return current.map((item) =>
          item.id === modal.pkg.id ? { ...item, ...values } : item
        );
      }

      return [...current, { ...values, id: `rp-${Date.now().toString(36)}` }];
    });
  };

  const removePackage = (id) =>
    setPackages((current) => current.filter((item) => item.id !== id));

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Rental Package" icon={Package} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
        <button
            type="button"
            onClick={() => setModal({ mode: "add" })}
            className="flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white shadow-md shadow-brand/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark active:scale-95"
          >
            <Plus size={16} /> Add Rental Package
          </button>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[980px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {[
                  "Title",
                  "Base Fare",
                  "Extra Km Fare",
                  "Extra Hour Fare",
                  "Included Distance",
                  "Included Hours",
                  "Vehicle type",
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
              {packages.map((pkg) => (
                <tr key={pkg.id} className="transition hover:bg-hover">
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {pkg.title}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {formatRs(pkg.baseFare)}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {formatRs(pkg.extraKmFare)}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {formatRs(pkg.extraHourFare)}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {pkg.includedDistance}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {pkg.includedHours}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {pkg.vehicleType || "N/A"}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setModal({ mode: "edit", pkg })}
                        aria-label={`Edit ${pkg.title} package`}
                        className="grid size-9 place-items-center rounded-xl text-ink-soft transition hover:bg-input hover:text-ink active:scale-95"
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmDelete(() => removePackage(pkg.id), "Delete this rental package?")}
                        aria-label={`Delete ${pkg.title} package`}
                        className="grid size-9 place-items-center rounded-xl text-brand transition hover:bg-brand-soft active:scale-95"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {packages.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-ink-muted">
                    No rental packages yet. Use “Add Rental Package” to create one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {modal && (
        <PackageModal
          mode={modal.mode}
          pkg={modal.pkg}
          onClose={() => setModal(null)}
          onSave={savePackage}
        />
      )}
    </div>
  );
}
