import { useEffect, useState } from "react";
import { useRemoteList } from "../api/collection.js";
import { confirmDelete } from "../store/confirmStore.js";
import { Link } from "react-router-dom";
import { ChevronLeft, MapPin, Pencil, Plus, Trash2, X } from "lucide-react";
import Dropdown from "../components/Dropdown.jsx";
import Pagination from "../components/Pagination.jsx";
import PageHero from "../components/PageHero.jsx";
import { showToast } from "../store/toastStore.js";
import { perPageOptions } from "../config/options.js";

const inputClass =
  "h-12 w-full rounded-xl border border-line bg-input px-4 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 placeholder:text-ink-muted";

const stamp = () => {
  const now = new Date();
  const date = now.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  const time = now.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  return `${date} ${time}`;
};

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

function BusinessZoneModal({ zone, onClose, onSave }) {
  const isEdit = Boolean(zone);
  const [name, setName] = useState(zone?.name ?? "");
  const [status, setStatus] = useState(zone?.status ?? true);
  const [error, setError] = useState("");

  const submit = (event) => {
    event.preventDefault();
    const value = name.trim();
    if (!value) {
      setError("Zone name is required.");
      return;
    }

    onSave({ name: value, status });
    showToast(isEdit ? "Zone updated successfully" : "Zone added successfully");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <form
        onSubmit={submit}
        className="flex max-h-[92vh] w-full max-w-[980px] animate-pop flex-col overflow-hidden rounded-2xl bg-surface shadow-2xl"
      >
        <div className="flex flex-none items-center gap-2 border-b border-line bg-input px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="grid size-8 place-items-center rounded-lg text-ink transition hover:bg-hover"
          >
            <ChevronLeft size={22} />
          </button>
          <h3 className="flex-1 text-lg font-bold text-ink">Draw Business Zone</h3>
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
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <div>
              <h4 className="text-[15px] font-bold text-ink">Instructions</h4>
              <p className="mt-2 max-w-[360px] text-[13.5px] leading-relaxed text-ink-soft">
                Allow User to define the boundary of the business zone interactively on the map by
                clicking to add points or dots.
              </p>

              <div className="mt-5 space-y-4">
                <div className="flex items-start gap-3">
                  <span className="grid size-8 flex-none place-items-center rounded-md bg-brand text-white">
                    <Plus size={18} />
                  </span>
                  <p className="text-[13.5px] leading-relaxed text-ink-soft">
                    Use the 'Shape Tool' to highlight areas and connect the dots. A minimum of three
                    points/dots is required to create a zone.
                  </p>
                </div>

                <div className="flex items-start gap-3">
                  <span className="grid size-8 flex-none place-items-center rounded-md bg-brand text-white">
                    <Trash2 size={17} />
                  </span>
                  <p className="text-[13.5px] leading-relaxed text-ink-soft">
                    Use the 'Trash Tool' to remove the selected Area.
                  </p>
                </div>
              </div>
            </div>

            <div>
              <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                <label className="block">
                  <span className="text-[13px] font-semibold text-ink">Zone Name</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Enter Zone Name"
                    autoFocus
                    className={`mt-1.5 ${inputClass}`}
                  />
                </label>

                <div>
                  <span className="block text-[13px] font-semibold text-ink">Status</span>
                  <div className="mt-1.5 h-12">
                    <StatusToggle
                      checked={status}
                      label="Zone status"
                      onChange={() => setStatus((current) => !current)}
                    />
                  </div>
                </div>
              </div>

              <div className="relative mt-4 h-[300px] overflow-hidden rounded-xl bg-teal-bg">
                <div className="absolute left-4 right-16 top-4">
                  <input
                    type="text"
                    placeholder="Search place"
                    aria-label="Search place"
                    className="h-12 w-full rounded-full border border-line bg-surface px-5 text-sm text-ink shadow-sm outline-none placeholder:text-ink-muted focus:border-brand"
                  />
                </div>

                <div className="absolute inset-0 grid place-items-center">
                  <MapPin size={44} className="fill-brand text-brand drop-shadow" />
                </div>

                <div className="absolute right-3 top-4 flex flex-col gap-2">
                  <span className="grid size-9 place-items-center rounded-md bg-brand text-white shadow">
                    <Plus size={18} />
                  </span>
                  <span className="grid size-9 place-items-center rounded-md bg-brand text-white shadow">
                    <Trash2 size={17} />
                  </span>
                </div>
              </div>
            </div>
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
            Save
          </button>
        </div>
      </form>
    </div>
  );
}

export default function Zone() {
  const [zones, setZones, zoneStatus] = useRemoteList("/admin/zones/zone");
  const [perPage, setPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);

  const totalPages = Math.max(1, Math.ceil(zones.length / perPage));
  const currentPage = Math.min(page, totalPages);
  const visibleRows = zones.slice(
    (currentPage - 1) * perPage,
    (currentPage - 1) * perPage + perPage
  );

  const saveZone = ({ name, status }) =>
    setZones((current) => {
      if (modal.mode === "edit") {
        return current.map((zone) =>
          zone.id === modal.zone.id ? { ...zone, name, status } : zone
        );
      }

      return [{ id: `zone-${Date.now().toString(36)}`, name, status, createdAt: stamp() }, ...current];
    });

  const toggleStatus = (id) =>
    setZones((current) =>
      current.map((zone) => (zone.id === id ? { ...zone, status: !zone.status } : zone))
    );

  const removeZone = (id) => {
    setZones((current) => current.filter((zone) => zone.id !== id));
    showToast("Zone deleted", "error");
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Zone" icon={MapPin} />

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
              Add Zone
            </button>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[820px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {["Name", "Status", "Created Date", "Actions"].map((label) => (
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
              {visibleRows.map((zone) => (
                <tr key={zone.id} className="transition hover:bg-hover">
                  <td className="border-b border-line-soft px-4 py-3 font-medium text-ink">
                    {zone.name}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <StatusToggle
                      checked={zone.status}
                      label={`Status for ${zone.name}`}
                      onChange={() => toggleStatus(zone.id)}
                    />
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {zone.createdAt}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setModal({ mode: "edit", zone })}
                        aria-label={`Edit ${zone.name} zone`}
                        className="grid size-9 place-items-center rounded-xl text-ink-soft transition hover:bg-input hover:text-ink active:scale-95"
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmDelete(() => removeZone(zone.id), "Delete this zone?")}
                        aria-label={`Delete ${zone.name} zone`}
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
                    No zones yet. Use “Add Zone” to create one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
      </section>

      {modal && (
        <BusinessZoneModal
          zone={modal.zone}
          onClose={() => setModal(null)}
          onSave={saveZone}
        />
      )}
    </div>
  );
}
