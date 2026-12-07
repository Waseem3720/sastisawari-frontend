import { useState } from "react";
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

function BrandModal({ brand, brands, onClose, onSave }) {
  const isEdit = Boolean(brand);

  const [form, setForm] = useState({
    name: brand?.name ?? "",
    logo_url: brand?.logo_url ?? "",
    is_active: brand?.is_active ?? true,
  });
  const [error, setError] = useState("");

  const submit = (event) => {
    event.preventDefault();
    setError("");

    const name = form.name.trim();
    if (!name) return setError("Brand name is required.");
    if (name.length > 50) return setError("Brand name cannot be longer than 50 characters.");

    if (
      brands.some(
        (item) => item.id !== brand?.id && String(item.name || "").toLowerCase() === name.toLowerCase()
      )
    ) {
      return setError("A brand with this name already exists.");
    }

    const logo = form.logo_url.trim();

    onSave({ name, logo_url: logo || null, is_active: Boolean(form.is_active) });
    showToast(isEdit ? "Brand updated successfully" : "Brand added successfully");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-[620px] animate-pop overflow-hidden rounded-2xl bg-surface shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line bg-input px-6 py-4">
          <h3 className="text-lg font-bold text-ink">
            {isEdit ? "Edit Vehicle Brand" : "Add Vehicle Brand"}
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
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Brand Name *</span>
              <input
                type="text"
                maxLength={50}
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({ ...current, name: event.target.value }))
                }
                placeholder="e.g. Toyota"
                autoFocus
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <div>
              <span className="block text-[13px] font-semibold text-ink">Status</span>
              <div className="mt-1.5 h-12">
                <StatusToggle
                  checked={form.is_active}
                  label="Brand status"
                  onChange={() =>
                    setForm((current) => ({ ...current, is_active: !current.is_active }))
                  }
                />
              </div>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Logo URL</span>
              <input
                type="url"
                value={form.logo_url}
                onChange={(event) =>
                  setForm((current) => ({ ...current, logo_url: event.target.value }))
                }
                placeholder="https://..."
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            {form.logo_url ? (
              <img
                src={form.logo_url}
                alt="Brand logo preview"
                className="size-12 rounded-xl border border-line object-contain p-1"
              />
            ) : null}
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

export default function VehicleBrand() {
  const [brands, setBrands] = useRemoteList("/admin/vehicles/brands");
  const [perPage, setPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);

  const totalPages = Math.max(1, Math.ceil(brands.length / perPage));
  const currentPage = Math.min(page, totalPages);
  const visibleRows = brands.slice(
    (currentPage - 1) * perPage,
    (currentPage - 1) * perPage + perPage
  );

  const saveBrand = (values) =>
    setBrands((current) => {
      if (modal.mode === "edit") {
        return current.map((item) => (item.id === modal.brand.id ? { ...item, ...values } : item));
      }

      return [{ ...values, id: `vb-${Date.now().toString(36)}` }, ...current];
    });

  const toggleActive = (brand) =>
    setBrands((current) =>
      current.map((item) =>
        item.id === brand.id ? { ...item, is_active: !item.is_active } : item
      )
    );

  const removeBrand = (id) => {
    setBrands((current) => current.filter((item) => item.id !== id));
    showToast("Brand deleted", "error");
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Vehicle Brand" icon={Car} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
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
              Add Brand
            </button>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[720px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {["Brand Name", "Logo", "Status", "Actions"].map((label) => (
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
              {visibleRows.map((brand) => (
                <tr key={brand.id} className="transition hover:bg-hover">
                  <td className="border-b border-line-soft px-4 py-3 font-medium text-ink">
                    {brand.name}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    {brand.logo_url ? (
                      <img
                        src={brand.logo_url}
                        alt={brand.name}
                        className="size-11 rounded-xl border border-line object-contain p-1"
                      />
                    ) : (
                      <span className="grid size-11 place-items-center rounded-xl bg-avatar text-ink-muted">
                        <Car size={20} />
                      </span>
                    )}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleActive(brand)}
                      className={`text-[13px] font-semibold ${
                        brand.is_active ? "text-green-text" : "text-red-text"
                      }`}
                    >
                      {brand.is_active ? "Enable" : "Disable"}
                    </button>
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setModal({ mode: "edit", brand })}
                        aria-label={`Edit ${brand.name} brand`}
                        className="grid size-9 place-items-center rounded-xl text-ink-soft transition hover:bg-input hover:text-ink active:scale-95"
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          confirmDelete(() => removeBrand(brand.id), "Delete this brand?")
                        }
                        aria-label={`Delete ${brand.name} brand`}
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
                    No brands yet. Use “Add Brand” to create one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
      </section>

      {modal && (
        <BrandModal
          brand={modal.brand}
          brands={brands}
          onClose={() => setModal(null)}
          onSave={saveBrand}
        />
      )}
    </div>
  );
}
