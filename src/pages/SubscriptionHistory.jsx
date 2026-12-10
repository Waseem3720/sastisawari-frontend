import { useMemo, useState } from "react";
import { Download, Receipt, RefreshCw } from "lucide-react";
import { useRemoteList } from "../api/collection.js";
import Dropdown from "../components/Dropdown.jsx";
import PageHero from "../components/PageHero.jsx";
import Pagination from "../components/Pagination.jsx";
import { perPageOptions, subscriptionStatusOptions } from "../config/options.js";
import { showToast } from "../store/toastStore.js";
import { formatBookingDate, formatRs } from "../utils/format.js";

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return formatBookingDate(d);
}

function driverDisplayLabel(row) {
  return row.driver_name || row.driver_phone || row.driver_user_id || "—";
}

function formatPaymentType(method) {
  if (!method) return "—";
  const s = String(method).replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

export default function SubscriptionHistory() {
  const [subscriptionHistory, , listStatus] = useRemoteList("/admin/subscriptions/history");
  const [driver, setDriver] = useState("All Drivers");
  const [status, setStatus] = useState(subscriptionStatusOptions[0]);
  const [perPage, setPerPage] = useState(10);
  const [page, setPage] = useState(1);

  const driverOptions = useMemo(() => {
    const unique = new Set();
    subscriptionHistory.forEach((row) => {
      const label = driverDisplayLabel(row);
      if (label && label !== "—") unique.add(label);
    });
    return ["All Drivers", ...Array.from(unique)];
  }, [subscriptionHistory]);

  const filtered = useMemo(
    () =>
      subscriptionHistory.filter((row) => {
        const driverMatches =
          driver === "All Drivers" || driverDisplayLabel(row) === driver;
        const statusMatches =
          status === "All" ||
          String(row.status || "").toLowerCase() === String(status).toLowerCase();
        return driverMatches && statusMatches;
      }),
    [subscriptionHistory, driver, status]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const currentPage = Math.min(page, totalPages);
  const visibleRows = filtered.slice(
    (currentPage - 1) * perPage,
    (currentPage - 1) * perPage + perPage
  );

  const handleDownload = async () => {
    const { downloadBookingsPdf } = await import("../utils/downloadPdf.js");

    const result = downloadBookingsPdf({
      title: "Subscription History",
      columns: [
        "Driver",
        "Subscription Name",
        "Price",
        "Payment Type",
        "Status",
        "Starts At",
        "Expiry Date",
        "Created Date",
      ],
      rows: filtered.map((row) => [
        driverDisplayLabel(row),
        row.plan_name || row.plan_id || "—",
        formatRs(row.price_paid ?? 0),
        formatPaymentType(row.payment_method),
        row.status || "—",
        formatDate(row.starts_at),
        formatDate(row.expires_at),
        formatDate(row.created_at),
      ]),
      fileName: "subscription-history.pdf",
    });

    if (!result.ok) showToast(result.message, "error");
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Subscription History" icon={Receipt} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <Dropdown
              value={driver}
              options={driverOptions}
              onChange={(value) => {
                setDriver(value);
                setPage(1);
              }}
              searchable
              searchPlaceholder="Search driver"
              className="w-[180px] sm:w-[220px]"
            />
            <button
              type="button"
              onClick={() => listStatus.reload()}
              className="inline-flex h-12 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold text-ink transition hover:bg-hover active:scale-95"
            >
              <RefreshCw size={16} className={listStatus.loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2.5">
            <Dropdown
              value={status}
              options={subscriptionStatusOptions}
              onChange={(value) => {
                setStatus(value);
                setPage(1);
              }}
              className="w-[110px] sm:w-[120px]"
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
              onClick={handleDownload}
              aria-label="Download PDF"
              title="Download PDF"
              className="grid size-12 place-items-center rounded-xl bg-brand text-white shadow-md shadow-brand/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark active:scale-95"
            >
              <Download size={19} />
            </button>
          </div>
        </div>

        {listStatus.error && (
          <div className="mt-4 rounded-xl bg-red-bg px-4 py-3 text-sm font-medium text-red-text">
            {listStatus.error}
          </div>
        )}

        <div className="mt-6 overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[1120px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {[
                  "Driver",
                  "Subscription Name",
                  "Price",
                  "Payment Type",
                  "Status",
                  "Start Date",
                  "Expiry Date",
                  "Created Date",
                ].map((label) => (
                  <th
                    key={label}
                    className="whitespace-nowrap bg-table-head px-5 py-4 text-left font-semibold text-ink"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {visibleRows.map((row) => {
                const statusLower = String(row.status || "").toLowerCase();
                return (
                  <tr key={row.id} className="transition hover:bg-hover">
                    <td className="whitespace-nowrap border-b border-line-soft px-5 py-4 text-ink">
                      <div className="font-medium">{driverDisplayLabel(row)}</div>
                      {row.driver_phone && row.driver_name && (
                        <div className="text-[11.5px] text-ink-soft">{row.driver_phone}</div>
                      )}
                      {!row.driver_name && !row.driver_phone && row.driver_user_id && (
                        <div className="font-mono text-[11px] text-ink-soft">
                          {row.driver_user_id}
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap border-b border-line-soft px-5 py-4 text-ink">
                      {row.plan_name || row.plan_id || "—"}
                    </td>
                    <td className="whitespace-nowrap border-b border-line-soft px-5 py-4 font-semibold text-ink">
                      {formatRs(row.price_paid ?? 0)}
                    </td>
                    <td className="whitespace-nowrap border-b border-line-soft px-5 py-4 text-ink">
                      {formatPaymentType(row.payment_method)}
                    </td>
                    <td className="whitespace-nowrap border-b border-line-soft px-5 py-4">
                      <span
                        className={`font-semibold ${
                          statusLower === "active" ? "text-green-text" : "text-red-text"
                        }`}
                      >
                        {row.status || "—"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap border-b border-line-soft px-5 py-4 text-ink-soft">
                      {formatDate(row.starts_at)}
                    </td>
                    <td className="whitespace-nowrap border-b border-line-soft px-5 py-4 text-ink">
                      {formatDate(row.expires_at)}
                    </td>
                    <td className="whitespace-nowrap border-b border-line-soft px-5 py-4 text-ink-soft">
                      {formatDate(row.created_at)}
                    </td>
                  </tr>
                );
              })}

              {listStatus.loading && visibleRows.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-14 text-center text-sm text-ink-muted">
                    Loading subscription history...
                  </td>
                </tr>
              )}

              {!listStatus.loading && visibleRows.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-14 text-center text-sm text-ink-muted">
                    No subscription history found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
      </section>
    </div>
  );
}
