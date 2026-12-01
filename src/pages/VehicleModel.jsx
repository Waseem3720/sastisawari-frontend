import { useMemo, useState } from "react";
import { useRemoteList } from "../api/collection.js";
import { confirmDelete } from "../store/confirmStore.js";
import { Link } from "react-router-dom";
import { Pencil, Plus, Trash2, X, Car } from "lucide-react";
import Dropdown from "../components/Dropdown.jsx";
import Pagination from "../components/Pagination.jsx";
import PageHero from "../components/PageHero.jsx";
import { showToast } from "../store/toastStore.js";
import { VehicleTypeChips } from "./VehicleBrand.jsx";
import { perPageOptions } from "../config/options.js";

const inputClass =
  "h-12 w-full rounded-xl border border-line bg-input px-4 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 placeholder:text-ink-muted";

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

function ModelModal({ model, models, brands, onClose, onSave }) {
  const isEdit = Boolean(model);

  const [form, setForm] = useState({
    title: model?.title ?? "",
    brand: model?.brand ?? "",
    status: model?.status ?? true,
    types: model?.types ?? [],
  });
  const [error, setError] = useState("");

  const toggleType = (type) =>
    setForm((current) => ({
      ...current,
      types: current.types.includes(type)
        ? current.types.filter((item) => item !== type)
        : [...current.types, type],
    }));

  const submit = (event) => {
    event.preventDefault();
    setError("");

    const value = form.title.trim();
    if (!value) {
      setError("Title is required.");
      return;
    }
    if (!form.brand) {
      setError("Please select a brand.");
      return;
    }
    if (
      models.some(
        (item) =>
          item.id !== model?.id &&
          item.brand.toLowerCase() === form.brand.toLowerCase() &&
          item.title.toLowerCase() === value.toLowerCase()
      )
    ) {
      setError("This model already exists for the selected brand.");
      return;
    }

    onSave({ title: value, brand: form.brand, status: form.status, types: form.types });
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
          <h3 className="text-lg font-bold text-ink">Vehicle Model</h3>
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
              <span className="text-[13px] font-semibold text-ink">Title *</span>
              <input
                type="text"
                value={form.title}
                onChange={(event) =>
                  setForm((current) => ({ ...current, title: event.target.value }))
                }
                placeholder="Enter Title"
                autoFocus
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <div>
              <span className="text-[13px] font-semibold text-ink">Brand</span>
              <Dropdown
                value={form.brand}
                options={brands.map((brand) => brand.title)}
                onChange={(brand) => setForm((current) => ({ ...current, brand }))}
                placeholder="Select Brand"
                variant="filled"
                className="mt-1.5"
              />
            </div>
          </div>

          <div className="mt-4">
            <span className="block text-[13px] font-semibold text-ink">Status</span>
            <div className="mt-1.5 h-12">
              <StatusToggle
                checked={form.status}
                label="Model status"
                onChange={() => setForm((current) => ({ ...current, status: !current.status }))}
              />
            </div>
          </div>

          <div className="mt-6">
            <VehicleTypeChips value={form.types} onToggle={toggleType} />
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
            Save
          </button>
        </div>
      </form>
    </div>
  );
}

export default function VehicleModel() {
  const [models, setModels, listStatus] = useRemoteList("/admin/vehicles/models");
  const [brands] = useRemoteList("/admin/vehicles/brands");
  const [brandFilter, setBrandFilter] = useState("All Brands");
  const [perPage, setPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);

  const brandOptions = ["All Brands", ...brands.map((brand) => brand.title)];

  const filtered = useMemo(() => {
    if (brandFilter === "All Brands") return models;
    return models.filter((model) => model.brand === brandFilter);
  }, [models, brandFilter]);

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
              value={brandFilter}
              options={brandOptions}
              onChange={(value) => {
                setBrandFilter(value);
                setPage(1);
              }}
              searchable
              searchPlaceholder="Search brand"
              className="w-[160px]"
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
          <table className="w-full min-w-[820px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {["Brand Name", "Vehicle Model", "Status", "Actions"].map((label) => (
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
              {visibleRows.map((model) => (
                <tr key={model.id} className="transition hover:bg-hover">
                  <td className="border-b border-line-soft px-4 py-3 font-medium text-ink">
                    {model.brand}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3 text-ink">{model.title}</td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <span
                      className={`text-[13px] font-semibold ${
                        model.status ? "text-green-text" : "text-red-text"
                      }`}
                    >
                      {model.status ? "Enable" : "Disable"}
                    </span>
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setModal({ mode: "edit", model })}
                        aria-label={`Edit ${model.title} model`}
                        className="grid size-9 place-items-center rounded-xl text-ink-soft transition hover:bg-input hover:text-ink active:scale-95"
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmDelete(() => removeModel(model.id), "Delete this vehicle model?")}
                        aria-label={`Delete ${model.title} model`}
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
                  <td colSpan={4} className="px-4 py-14 text-center text-sm text-ink-muted">
                    No models found for this brand.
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
          onClose={() => setModal(null)}
          onSave={saveModel}
        />
      )}
    </div>
  );
}
