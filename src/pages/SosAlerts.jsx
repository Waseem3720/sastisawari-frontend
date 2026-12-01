import { useState } from "react";
import { useRemoteList } from "../api/collection.js";
import PageHero from "../components/PageHero.jsx";
import { Link } from "react-router-dom";
import { Eye, X, ShieldAlert } from "lucide-react";
import { sosStatusOptions } from "../config/options.js";

const statusTone = (status) => {
  if (status === "Pending") return "bg-blue-bg text-blue-text border-blue-bg";
  if (status === "In Progress") return "bg-amber-bg text-amber-text border-amber-bg";
  if (status === "Resolved") return "bg-green-bg text-green-text border-green-bg";
  return "bg-red-bg text-red-text border-red-bg";
};

function AlertModal({ alert, onClose, onUpdate }) {
  const [status, setStatus] = useState(alert.status);

  const rows = [
    ["Id", `#${alert.id}`],
    ["Booking Id", `#${alert.bookingId}`],
    ["User Name", alert.userName],
    ["Driver Name", alert.driverName],
    ["Emergency Type", alert.sosType],
    ["Type", alert.type],
  ];

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <div className="w-full max-w-[620px] animate-pop overflow-hidden rounded-2xl bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-line bg-input px-6 py-4">
          <h3 className="text-lg font-bold text-ink">SOS Alerts</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-hover hover:text-ink"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-6 py-5">
          <div className="overflow-hidden rounded-xl border border-line">
            {rows.map(([label, value]) => (
              <div
                key={label}
                className="flex items-start justify-between gap-6 border-b border-line px-4 py-3 text-[13.5px]"
              >
                <span className="text-ink-soft">{label}</span>
                <span className="max-w-[62%] break-all text-right font-medium text-ink">{value}</span>
              </div>
            ))}

            <div className="flex items-center justify-between gap-6 px-4 py-3 text-[13.5px]">
              <span className="text-ink-soft">Status</span>
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                aria-label="SOS status"
                className={`h-9 cursor-pointer rounded-lg border px-2.5 text-[12.5px] font-semibold outline-none transition focus:ring-2 focus:ring-brand/20 ${statusTone(
                  status
                )}`}
              >
                {sosStatusOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between gap-6 px-4 py-3 text-[13.5px]">
              <span className="text-ink-soft">Location</span>
              <a
                href={`https://www.google.com/maps?q=${alert.location.lat},${alert.location.lng}`}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-brand underline underline-offset-2 transition hover:text-brand-dark"
              >
                View Location
              </a>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-line px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl bg-ink-muted px-6 text-sm font-semibold text-white transition hover:bg-ink-muted active:scale-95"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onUpdate(alert.id, status)}
            className="h-11 rounded-xl bg-brand px-6 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
          >
            Update Status
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SosAlerts() {
  const [alerts, setAlerts, listStatus] = useRemoteList("/admin/sos/alerts");
  const [activeId, setActiveId] = useState(null);

  const activeAlert = alerts.find((alert) => alert.id === activeId);

  const updateStatus = (id, status) => {
    setAlerts((current) =>
      current.map((alert) => (alert.id === id ? { ...alert, status } : alert))
    );
    setActiveId(null);
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="SOS Alerts" icon={ShieldAlert} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="rounded-xl bg-brand-soft px-3.5 py-2 text-[13px] font-bold text-brand">
            {alerts.length} Alerts
          </span>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[900px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {["Booking Id", "SOS Type", "Type", "Status", "Actions"].map((label) => (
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
              {alerts.map((alert) => (
                <tr key={alert.id} className="transition hover:bg-hover">
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {alert.bookingId}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {alert.sosType}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {alert.type}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <span
                      className={`inline-block rounded-lg border px-2.5 py-1 text-[12.5px] font-semibold ${statusTone(
                        alert.status
                      )}`}
                    >
                      {alert.status}
                    </span>
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setActiveId(alert.id)}
                      aria-label={`View SOS alert ${alert.bookingId}`}
                      className="grid size-9 place-items-center rounded-xl text-ink-soft transition hover:bg-input hover:text-brand active:scale-95"
                    >
                      <Eye size={18} />
                    </button>
                  </td>
                </tr>
              ))}

              {alerts.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-ink-muted">
                    No SOS alerts found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {activeAlert && (
        <AlertModal
          alert={activeAlert}
          onClose={() => setActiveId(null)}
          onUpdate={updateStatus}
        />
      )}
    </div>
  );
}
