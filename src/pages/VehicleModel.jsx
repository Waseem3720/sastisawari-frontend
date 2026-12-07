import { useMemo, useState } from "react";
import { useRemoteList } from "../api/collection.js";
import { confirmDelete } from "../store/confirmStore.js";
import { Car, Pencil, Plus, Trash2, X } from "lucide-react";
import Dropdown from "../components/Dropdown.jsx";
import Pagination from "../components/Pagination.jsx";
import PageHero from "../components/PageHero.jsx";
import { showToast } from "../store/toastStore.js";
import { perPageOptions } from "../config/options.js";

const inputClass =
  "h-12 w-full rounded-xl border border-line bg-input px-4 text-sm text-ink outline-none transition focus:border-brand placeholder:text-ink-muted";

const typeLabel = (type) =>
  type?.code ? `${type.title} (${type.code})` : String(type?.title ?? "");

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

function ModelModal({ model, models, brands, types, onClose, onSave }) {
  const isEdit = Boolean(model);

  const [form, setForm] = useState({
    name: model?.name ?? "",
    brand_id: model?.brand_id ?? "",
    vehicle_type_id: model?.vehicle_type_id ?? "",
    engine_capacity_cc: model?.engine_capacity_cc ?? "",
    is_active: model?.is_active ?? true,
  });
  const [error, setError] = useState("");

  const brandNames = brands.map((brand) => brand.name);
  const typeLabels = types.map(typeLabel);

  const selectedBrandName =
    brands.find((brand) => brand.id === form.brand_id)?.name ?? "";
  const selectedTypeLabel =
    typeLabel(types.find((type) => type.id === form.vehicle_type_id)) || "";

  const submit = (event) => {
    event.preventDefault();
    setError("");

    const name = form.name.trim();
    if (!name) return setError("Model name is required.");
    if (name.length > 50) return setError("Model name cannot be longer than 50 characters.");
    if (!form.brand_id) return setError("Please select a brand.");
    if (!form.vehicle_type_id) return setError("Please select a vehicle type.");

    if (
      models.some(
        (item) =>
          item.id !== model?.id &&
          item.brand_id === form.brand_id &&
          String(item.name || "").toLowerCase() === name.toLowerCase()
      )
    ) {
      return setError("This model already exists for the selected brand.");
    }

    let engine = null;
    if (String(form.engine_capacity_cc).trim() !== "") {
      engine = Number(form.engine_capacity_cc);
      if (!Number.isInteger(engine) || engine <= 0) {
        return setError("Engine capacity must be a whole number greater than 0.");
      }
    }

    onSave({
      name,
      brand_id: form.brand_id,
      vehicle_type_id: form.vehicle_type_id,
      engine_capacity_cc: engine,
      is_active: Boolean(form.is_active),
    });
    showToast(isEdit ? "Model updated successfully" : "Model added successfully");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-[640px] animate-pop overflow-hidden rounded-2xl bg-surface shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line bg-input px-6 py-4">
          <h3 className="text-lg font-bold text-ink">
            {isEdit ? "Edit Vehicle Model" : "Add Vehicle Model"}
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
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Model Name *</span>
              <input
                type="text"
                maxLength={50}
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({ ...current, name: event.target.value }))
                }
                placeholder="e.g. Corolla"
                autoFocus
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Engine Capacity (cc)</span>
              <input
                type="number"
                min="1"
                step="1"
                value={form.engine_capacity_cc}
                onChange={(event) =>
                  setForm((current) => ({ ...current, engine_capacity_cc: event.target.value }))
                }
                placeholder="Optional"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <div>
              <span className="text-[13px] font-semibold text-ink">Brand *</span>
              <Dropdown
                value={selectedBrandName}
                options={brandNames}
                onChange={(name) =>
                  setForm((current) => ({
                    ...current,
                    brand_id: brands.find((brand) => brand.name === name)?.id ?? "",
                  }))
                }
                placeholder="Select Brand"
                variant="input"
                searchable
                searchPlaceholder="Search brand"
                className="mt-1.5"
              />
            </div>

            <div>
              <span className="text-[13px] font-semibold text-ink">Vehicle Type *</span>
              <Dropdown
                value={selectedTypeLabel}
                options={typeLabels}
                onChange={(label) =>
                  setForm((current) => ({
                    ...current,
                    vehicle_type_id:
                      types.find((type) => typeLabel(type) === label)?.id ?? "",
                  }))
                }
                placeholder="Select Vehicle Type"
                variant="input"
                searchable
                searchPlaceholder="Search vehicle type"
                className="mt-1.5"
              />
            </div>
          </div>

          <div className="mt-4">
            <span className="block text-[13px] font-semibold text-ink">Status</span>
            <div className="mt-1.5 h-12">
              <StatusToggle
                checked={form.is_active}
                label="Model status"
                onChange={() =>
                  setForm((current) => ({ ...current, is_active: !current.is_active }))
                }
              />
            </div>
          </div>

          {error && (
            <p className="mt-4 rounded-xl bg-red-bg px-4 py-2.5 text-[13px] font-semibold text-red-text">
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-line bg-surface px-6 py-4">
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

export default function VehicleModel() {
  const [models, setModels] = useRemoteList("/admin/vehicles/models");
  const [brands] = useRemoteList("/admin/vehicles/brands");
  const [types] = useRemoteList("/admin/vehicles/types");
  const [brandFilterId, setBrandFilterId] = useState("");
  const [perPage, setPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);

  const brandName = (id) => brands.find((brand) => brand.id === id)?.name ?? "—";
  const typeName = (id) => {
    const type = types.find((item) => item.id === id);
    return type ? typeLabel(type) : "—";
  };

  const brandFilterLabel = brandFilterId ? brandName(brandFilterId) : "All Brands";
  const brandOptions = ["All Brands", ...brands.map((brand) => brand.name)];

  const filtered = useMemo(() => {
    if (!brandFilterId) return models;
    return models.filter((model) => model.brand_id === brandFilterId);
  }, [models, brandFilterId]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const currentPage = Math.min(page, totalPages);
  const visibleRows = filtered.slice(
    (currentPage - 1) * perPage,
    (currentPage - 1) * perPage + perPage
  );

  const saveModel = (values) =>
    setModels((current) => {
      if (modal.mode === "edit") {
        return current.map((item) =>
          item.id === modal.model.id ? { ...item, ...values } : item
        );
      }

      return [{ ...values, id: `vm-${Date.now().toString(36)}` }, ...current];
    });

  const toggleActive = (model) =>
    setModels((current) =>
      current.map((item) =>
        item.id === model.id ? { ...item, is_active: !item.is_active } : item
      )
    );

  const removeModel = (id) => {
    setModels((current) => current.filter((item) => item.id !== id));
    showToast("Model deleted", "error");
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Vehicle Model" icon={Car} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <Dropdown
              value={brandFilterLabel}
              options={brandOptions}
              onChange={(label) => {
                const brand = brands.find((item) => item.name === label);
                setBrandFilterId(brand ? brand.id : "");
                setPage(1);
              }}
              searchable
              searchPlaceholder="Search brand"
              className="w-[170px]"
            />

            <Dropdown
              value={perPage}
              options={perPageOptions}
              onChange={(value) => {
                setPerPage(Number(value));
                setPage(1);
              }}
              className="w-[96px] sm:w-[104px]"
            />

            <button
              type="button"
              onClick={() => setModal({ mode: "add" })}
              className="flex h-12 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-md shadow-brand/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark active:scale-95"
            >
              <Plus size={17} />
              Add Model
            </button>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[900px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {["Brand Name", "Vehicle Model", "Vehicle Type", "Engine (cc)", "Status", "Actions"].map(
                  (label) => (
                    <th
                      key={label}
                      className="whitespace-nowrap bg-table-head px-4 py-3 text-left font-semibold text-ink first:rounded-l-[10px] last:rounded-r-[10px]"
                    >
                      {label}
                    </th>
                  )
                )}
              </tr>
            </thead>

            <tbody>
              {visibleRows.map((model) => (
                <tr key={model.id} className="transition hover:bg-hover">
                  <td className="border-b border-line-soft px-4 py-3 font-medium text-ink">
                    {brandName(model.brand_id)}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3 text-ink">{model.name}</td>
                  <td className="border-b border-line-soft px-4 py-3 text-ink-soft">
                    {typeName(model.vehicle_type_id)}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3 text-ink">
                    {model.engine_capacity_cc ?? "—"}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleActive(model)}
                      className={`text-[13px] font-semibold ${
                        model.is_active ? "text-green-text" : "text-red-text"
                      }`}
                    >
                      {model.is_active ? "Enable" : "Disable"}
                    </button>
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setModal({ mode: "edit", model })}
                        aria-label={`Edit ${model.name} model`}
                        className="grid size-9 place-items-center rounded-xl text-ink-soft transition hover:bg-input hover:text-ink active:scale-95"
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          confirmDelete(() => removeModel(model.id), "Delete this vehicle model?")
                        }
                        aria-label={`Delete ${model.name} model`}
                        className="grid size-9 place-items-center rounded-xl text-brand transition hover:bg-brand-soft active:scale-95"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {visibleRows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-14 text-center text-sm text-ink-muted">
                    No models found. Use “Add Model” to create one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
      </section>

      {modal && (
        <ModelModal
          model={modal.model}
          models={models}
          brands={brands}
          types={types}
          onClose={() => setModal(null)}
          onSave={saveModel}
        />
      )}
    </div>
  );
}
