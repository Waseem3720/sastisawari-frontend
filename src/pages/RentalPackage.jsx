import { useCallback, useEffect, useMemo, useState } from "react";
import { Package, Pencil, Plus, Trash2, X } from "lucide-react";
import { api } from "../api/client.js";
import Dropdown from "../components/Dropdown.jsx";
import PageHero from "../components/PageHero.jsx";
import { Switch } from "../components/SettingsUI.jsx";
import { confirmDelete } from "../store/confirmStore.js";
import { showToast } from "../store/toastStore.js";
import { formatRs } from "../utils/format.js";
import { validateRentalPackageInput } from "../utils/rentalValidation.js";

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
        step="any"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
      />
    </span>
  </label>
);

function PackageModal({ mode, pkg, vehicleTypes, saving, onClose, onSave }) {
  const isEdit = mode === "edit";

  const activeVehicles = useMemo(
    () => (Array.isArray(vehicleTypes) ? vehicleTypes : []).filter((v) => v && v.is_active !== false),
    [vehicleTypes]
  );

  const labelByCode = useMemo(() => {
    const map = {};
    activeVehicles.forEach((v) => {
      const code = String(v.code || "").trim().toLowerCase();
      map[code] = `${v.title || v.name || code} (${code})`;
    });
    return map;
  }, [activeVehicles]);

  const codeByLabel = useMemo(() => {
    const map = {};
    Object.entries(labelByCode).forEach(([code, label]) => {
      map[label] = code;
    });
    return map;
  }, [labelByCode]);

  const [form, setForm] = useState({
    title: pkg?.title ?? "",
    description: pkg?.description ?? "",
    base_fare: pkg?.base_fare ?? pkg?.baseFare ?? "",
    included_hours: pkg?.included_hours ?? pkg?.includedHours ?? "",
    included_distance_km: pkg?.included_distance_km ?? pkg?.includedDistance ?? "",
    extra_km_fare: pkg?.extra_km_fare ?? pkg?.extraKmFare ?? "",
    extra_hour_fare: pkg?.extra_hour_fare ?? pkg?.extraHourFare ?? "",
    vehicle_type_code: String(pkg?.vehicle_type_code ?? pkg?.vehicleType ?? "").trim().toLowerCase(),
    with_driver_available: pkg?.with_driver_available !== false,
    self_drive_available: Boolean(pkg?.self_drive_available),
    is_active: pkg?.is_active !== false,
  });
  const [error, setError] = useState("");

  const setField = (key) => (event) => setForm((cur) => ({ ...cur, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    const check = validateRentalPackageInput(form);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    await onSave(check.payload, isEdit ? pkg.id : null, () => onClose());
  };

  const selectedVehicleLabel =
    labelByCode[form.vehicle_type_code] ||
    (form.vehicle_type_code ? form.vehicle_type_code.toUpperCase() : "");

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <form
        onSubmit={submit}
        className="max-h-[92vh] w-full max-w-[660px] animate-pop overflow-y-auto rounded-2xl bg-surface shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-input px-6 py-4">
          <h3 className="text-lg font-bold text-ink">
            {isEdit ? "Edit Rental Package" : "Add Rental Package"}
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

        <div className="px-6 py-6">
          <label className="block">
            <span className="text-[13px] font-semibold text-ink">Package Title</span>
            <input
              type="text"
              value={form.title}
              onChange={setField("title")}
              placeholder="e.g. 4 Hours / 40 KM City Rental"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="mt-4 block">
            <span className="text-[13px] font-semibold text-ink">Description (Optional)</span>
            <input
              type="text"
              value={form.description}
              onChange={setField("description")}
              placeholder="Package terms or notes for customers"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <RsField
              label="Base Fare"
              value={form.base_fare}
              onChange={setField("base_fare")}
              placeholder="2000"
            />

            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Included Hours</span>
              <input
                type="number"
                min="1"
                max="168"
                value={form.included_hours}
                onChange={setField("included_hours")}
                placeholder="4"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Included Distance (KM)</span>
              <input
                type="number"
                min="0"
                value={form.included_distance_km}
                onChange={setField("included_distance_km")}
                placeholder="40"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <RsField
              label="Extra Km Fare"
              value={form.extra_km_fare}
              onChange={setField("extra_km_fare")}
              placeholder="40"
            />

            <RsField
              label="Extra Hour Fare"
              value={form.extra_hour_fare}
              onChange={setField("extra_hour_fare")}
              placeholder="400"
            />

            <div className="block">
              <span className="text-[13px] font-semibold text-ink">Vehicle Category</span>
              <Dropdown
                value={selectedVehicleLabel}
                options={Object.values(labelByCode)}
                onChange={(label) =>
                  setForm((cur) => ({
                    ...cur,
                    vehicle_type_code: codeByLabel[label] || cur.vehicle_type_code,
                  }))
                }
                placeholder="Select Vehicle Category"
                className={`mt-1.5 ${form.vehicle_type_code ? "" : "[&>button]:border-brand"}`}
                panelClassName="min-w-full"
              />
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <label className="flex items-center justify-between rounded-xl bg-input px-3.5 py-2.5">
              <span className="text-xs font-semibold text-ink">With Driver</span>
              <Switch
                checked={Boolean(form.with_driver_available)}
                onChange={(v) => setForm((cur) => ({ ...cur, with_driver_available: v }))}
              />
            </label>
            <label className="flex items-center justify-between rounded-xl bg-input px-3.5 py-2.5">
              <span className="text-xs font-semibold text-ink">Self-Drive</span>
              <Switch
                checked={Boolean(form.self_drive_available)}
                onChange={(v) => setForm((cur) => ({ ...cur, self_drive_available: v }))}
              />
            </label>
            <label className="flex items-center justify-between rounded-xl bg-input px-3.5 py-2.5">
              <span className="text-xs font-semibold text-ink">Active</span>
              <Switch
                checked={Boolean(form.is_active)}
                onChange={(v) => setForm((cur) => ({ ...cur, is_active: v }))}
              />
            </label>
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
            disabled={saving}
            className="h-11 rounded-xl bg-brand px-8 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95 disabled:opacity-60"
          >
            {saving ? "Saving..." : isEdit ? "Update Package" : "Save Package"}
          </button>
        </div>
      </form>
    </div>
  );
}

export function RentalPackagesSection({ externalVehicleTypes = null }) {
  const [packages, setPackages] = useState([]);
  const [vehicleTypes, setVehicleTypes] = useState(
    () => (Array.isArray(externalVehicleTypes) ? externalVehicleTypes : [])
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null);
  const [saving, setSaving] = useState(false);

  const hasExternalVehicles = Array.isArray(externalVehicleTypes);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    const requests = [api.get("/admin/rental-packages")];
    if (!hasExternalVehicles) requests.push(api.get("/admin/vehicles/types"));

    const [pkgRes, vtRes] = await Promise.allSettled(requests);
    if (pkgRes.status === "fulfilled") {
      setPackages(Array.isArray(pkgRes.value) ? pkgRes.value : []);
    } else {
      setError(pkgRes.reason?.message || "Failed to load rental packages.");
    }
    if (!hasExternalVehicles && vtRes?.status === "fulfilled") {
      setVehicleTypes(Array.isArray(vtRes.value) ? vtRes.value : []);
    }
    setLoading(false);
  }, [hasExternalVehicles]);

  useEffect(() => {
    if (hasExternalVehicles) {
      setVehicleTypes(externalVehicleTypes);
    }
  }, [hasExternalVehicles, externalVehicleTypes]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const vehicleTitleByCode = useMemo(() => {
    const map = {};
    (Array.isArray(vehicleTypes) ? vehicleTypes : []).forEach((v) => {
      if (v?.code) {
        map[String(v.code).trim().toLowerCase()] = v.title || v.name || v.code;
      }
    });
    return map;
  }, [vehicleTypes]);

  const savePackage = async (payload, editId, close) => {
    setSaving(true);
    try {
      if (editId) {
        await api.put(`/admin/rental-packages/${encodeURIComponent(editId)}`, payload);
        showToast("Rental package updated");
      } else {
        await api.post("/admin/rental-packages", payload);
        showToast("Rental package created");
      }
      await loadData();
      close();
    } catch (err) {
      showToast(err.message || "Failed to save rental package", "error");
    } finally {
      setSaving(false);
    }
  };

  const removePackage = async (id) => {
    try {
      await api.delete(`/admin/rental-packages/${encodeURIComponent(id)}`);
      setPackages((current) => current.filter((item) => item.id !== id));
      showToast("Rental package deleted");
    } catch (err) {
      showToast(err.message || "Could not delete rental package", "error");
    }
  };

  return (
    <>
      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-ink">Rental Packages</h3>
            <p className="text-xs text-ink-muted">
              Create and manage hourly/distance rental packages offered to passengers
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModal({ mode: "add" })}
            className="flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-brand/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark active:scale-95"
          >
            <Plus size={15} /> Add Rental Package
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl bg-red-bg px-4 py-3 text-xs font-semibold text-red-text">
            {error}
          </div>
        )}

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[1040px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {[
                  "Title",
                  "Vehicle Type",
                  "Base Fare",
                  "Included Hours",
                  "Included Distance",
                  "Extra Km Fare",
                  "Extra Hour Fare",
                  "Status",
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
              {packages.map((pkg) => {
                const vCode = String(pkg.vehicle_type_code || pkg.vehicleType || "").trim().toLowerCase();
                return (
                  <tr key={pkg.id} className="transition hover:bg-hover">
                    <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 font-semibold text-ink">
                      {pkg.title}
                    </td>
                    <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                      {vehicleTitleByCode[vCode] || vCode || "N/A"}
                    </td>
                    <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                      {formatRs(pkg.base_fare ?? pkg.baseFare)}
                    </td>
                    <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                      {pkg.included_hours ?? pkg.includedHours} hrs
                    </td>
                    <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                      {pkg.included_distance_km ?? pkg.includedDistance} km
                    </td>
                    <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                      {formatRs(pkg.extra_km_fare ?? pkg.extraKmFare)}
                    </td>
                    <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                      {formatRs(pkg.extra_hour_fare ?? pkg.extraHourFare)}
                    </td>
                    <td className="whitespace-nowrap border-b border-line-soft px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                          pkg.is_active !== false ? "bg-green-bg text-green-text" : "bg-red-bg text-red-text"
                        }`}
                      >
                        {pkg.is_active !== false ? "Active" : "Inactive"}
                      </span>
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
                          onClick={() =>
                            confirmDelete(() => removePackage(pkg.id), "Delete this rental package?")
                          }
                          aria-label={`Delete ${pkg.title} package`}
                          className="grid size-9 place-items-center rounded-xl text-brand transition hover:bg-brand-soft active:scale-95"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {!loading && packages.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-ink-muted">
                    No rental packages yet. Use “Add Rental Package” to create one.
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-ink-muted">
                    Loading rental packages...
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
          vehicleTypes={vehicleTypes}
          saving={saving}
          onClose={() => setModal(null)}
          onSave={savePackage}
        />
      )}
    </>
  );
}

export default function RentalPackage() {
  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Rental Package" icon={Package} />
      <RentalPackagesSection />
    </div>
  );
}
