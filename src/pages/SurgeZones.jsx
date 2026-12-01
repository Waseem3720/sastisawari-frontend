import { useState } from "react";
import { useRemoteList } from "../api/collection.js";
import PageHero from "../components/PageHero.jsx";
import { confirmDelete } from "../store/confirmStore.js";
import { Link } from "react-router-dom";
import { Trash2, Zap } from "lucide-react";
import { showToast } from "../store/toastStore.js";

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

export default function SurgeZones() {
  const [zones, setZones, listStatus] = useRemoteList("/admin/zones/surge");

  const toggleStatus = (id) =>
    setZones((current) =>
      current.map((zone) => (zone.id === id ? { ...zone, status: !zone.status } : zone))
    );

  const removeZone = (id) => {
    setZones((current) => current.filter((zone) => zone.id !== id));
    showToast("Surge zone deleted", "error");
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Surge Zones" icon={Zap} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="rounded-xl bg-brand-soft px-3.5 py-2 text-[13px] font-bold text-brand">
            {zones.length} Surge Zones
          </span>
        </div>

        {zones.length === 0 ? (
          <p className="px-4 py-16 text-center text-sm text-ink-muted">
            No active surge zones. Zones spawn automatically when ride demand spikes.
          </p>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[820px] border-separate border-spacing-0 text-sm">
              <thead>
                <tr>
                  {["Name", "Surge Multiplier", "Status", "Created Date", "Actions"].map((label) => (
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
                {zones.map((zone) => (
                  <tr key={zone.id} className="transition hover:bg-hover">
                    <td className="border-b border-line-soft px-4 py-3 font-medium text-ink">
                      {zone.name}
                    </td>
                    <td className="whitespace-nowrap border-b border-line-soft px-4 py-3">
                      <span className="rounded-lg bg-amber-bg px-2.5 py-1 text-[12.5px] font-bold text-amber-text">
                        {zone.multiplier}x
                      </span>
                    </td>
                    <td className="border-b border-line-soft px-4 py-3">
                      <StatusToggle
                        checked={zone.status}
                        label={`Status for ${zone.name} surge zone`}
                        onChange={() => toggleStatus(zone.id)}
                      />
                    </td>
                    <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                      {zone.createdAt}
                    </td>
                    <td className="border-b border-line-soft px-4 py-3">
                      <button
                        type="button"
                        onClick={() => confirmDelete(() => removeZone(zone.id), "Delete this surge zone?")}
                        aria-label={`Delete ${zone.name} surge zone`}
                        className="grid size-9 place-items-center rounded-xl text-brand transition hover:bg-brand-soft active:scale-95"
                      >
                        <Trash2 size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
