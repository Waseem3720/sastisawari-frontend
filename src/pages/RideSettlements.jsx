import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Clock, Download, Receipt, RefreshCw, RotateCw, Search } from "lucide-react";
import { api } from "../api/client.js";
import Dropdown from "../components/Dropdown.jsx";
import PageHero from "../components/PageHero.jsx";
import Pagination from "../components/Pagination.jsx";
import { perPageOptions } from "../config/options.js";
import { confirmAction } from "../store/confirmStore.js";
import { showToast } from "../store/toastStore.js";
import { formatBookingDate, formatRs } from "../utils/format.js";

const STATUS_OPTIONS = ["All", "Failed", "Retry Scheduled", "Pending", "Succeeded"];

function statusToQueryValue(label) {
  if (label === "Retry Scheduled") return "retry_scheduled";
  return String(label || "all").toLowerCase();
}

function formatStatusLabel(status) {
  if (!status) return "Pending";
  return String(status)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function statusBadgeTone(status) {
  const s = String(status || "").toLowerCase();
  if (s === "succeeded") return "bg-green-bg text-green-text";
  if (s === "failed") return "bg-red-bg text-red-text";
  if (s === "retry_scheduled") return "bg-amber-bg text-amber-text";
  return "bg-input text-ink-soft";
}

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return formatBookingDate(d);
}

function partyLabel(name, phone, fallbackId) {
  return name || phone || fallbackId || "—";
}

export default function RideSettlements() {
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    failed: 0,
    retry_scheduled: 0,
    pending: 0,
    succeeded: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryingRideId, setRetryingRideId] = useState("");

  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [perPage, setPerPage] = useState(10);
  const [page, setPage] = useState(1);

  const loadSettlements = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.get("/admin/settlements?limit=500");
      setRows(Array.isArray(data?.settlements) ? data.settlements : []);
      setSummary(
        data?.summary || {
          total: 0,
          failed: 0,
          retry_scheduled: 0,
          pending: 0,
          succeeded: 0,
        }
      );
    } catch (err) {
      setError(err.message || "Failed to load ride settlements.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettlements();
  }, [loadSettlements]);

  const filtered = useMemo(() => {
    const targetStatus = statusToQueryValue(statusFilter);
    const term = search.trim().toLowerCase();
    return rows.filter((row) => {
      const statusMatches =
        statusFilter === "All" || String(row.status || "").toLowerCase() === targetStatus;
      if (!statusMatches) return false;
      if (!term) return true;
      const haystack = [
        row.order_id,
        row.ride_id,
        row.driver_name,
        row.driver_phone,
        row.driver_user_id,
        row.passenger_name,
        row.passenger_phone,
        row.failure_reason,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [rows, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const currentPage = Math.min(page, totalPages);
  const visibleRows = filtered.slice(
    (currentPage - 1) * perPage,
    (currentPage - 1) * perPage + perPage
  );

  const handleManualRetry = async (row) => {
    const label = row.order_id || row.ride_id;
    const confirmed = await confirmAction(
      `Retry financial settlement for ride ${label}?`,
      { confirmLabel: "Retry Settlement" }
    );
    if (!confirmed) return;

    setRetryingRideId(row.ride_id);
    try {
      await api.post(`/admin/settlements/${encodeURIComponent(row.ride_id)}/retry`);
      showToast(`Settlement succeeded for ${label}`);
      await loadSettlements();
    } catch (err) {
      showToast(err.message || "Settlement retry failed", "error");
      await loadSettlements();
    } finally {
      setRetryingRideId("");
    }
  };

  const handleDownload = async () => {
    const { downloadBookingsPdf } = await import("../utils/downloadPdf.js");
    const result = downloadBookingsPdf({
      title: "Ride Financial Settlements",
      columns: [
        "Order ID",
        "Driver",
        "Fare",
        "Commission",
        "Status",
        "Attempts",
        "Failure Reason",
        "Updated At",
      ],
      rows: filtered.map((row) => [
        row.order_id || row.ride_id || "—",
        partyLabel(row.driver_name, row.driver_phone, row.driver_user_id),
        formatRs(row.agreed_fare ?? 0),
        formatRs(row.commission_charged ?? 0),
        formatStatusLabel(row.status),
        `${row.attempt_count ?? 0}/${row.max_auto_attempts ?? 2}`,
        row.failure_reason || "—",
        formatDate(row.settled_at || row.last_attempted_at || row.updated_at),
      ]),
      fileName: "ride-settlements.pdf",
    });
    if (!result.ok) showToast(result.message, "error");
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Ride Settlements" icon={Receipt} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-center gap-3.5 rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-line/70">
          <span className="grid size-11 place-items-center rounded-xl bg-blue-bg text-blue-text">
            <Receipt size={18} />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">Total</p>
            <p className="text-xl font-bold text-ink">{summary.total}</p>
          </div>
        </div>
        <div className="flex items-center gap-3.5 rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-line/70">
          <span className="grid size-11 place-items-center rounded-xl bg-red-bg text-red-text">
            <AlertCircle size={18} />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">Failed</p>
            <p className="text-xl font-bold text-red-text">{summary.failed}</p>
          </div>
        </div>
        <div className="flex items-center gap-3.5 rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-line/70">
          <span className="grid size-11 place-items-center rounded-xl bg-amber-bg text-amber-text">
            <Clock size={18} />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">Retry Scheduled</p>
            <p className="text-xl font-bold text-amber-text">{summary.retry_scheduled}</p>
          </div>
        </div>
        <div className="flex items-center gap-3.5 rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-line/70">
          <span className="grid size-11 place-items-center rounded-xl bg-green-bg text-green-text">
            <CheckCircle2 size={18} />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">Succeeded</p>
            <p className="text-xl font-bold text-green-text">{summary.succeeded}</p>
          </div>
        </div>
      </div>

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex h-12 items-center">
              <Search size={16} className="pointer-events-none absolute left-3.5 text-ink-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search order, driver, reason"
                className="h-12 w-[220px] rounded-xl border border-line bg-surface pl-10 pr-3.5 text-sm text-ink outline-none transition focus:border-brand sm:w-[270px]"
              />
            </div>

            <button
              type="button"
              onClick={loadSettlements}
              className="inline-flex h-12 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold text-ink transition hover:bg-hover active:scale-95"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2.5">
            <Dropdown
              value={statusFilter}
              options={STATUS_OPTIONS}
              onChange={(value) => {
                setStatusFilter(value);
                setPage(1);
              }}
              className="w-[155px]"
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

        {error && (
          <div className="mt-4 rounded-xl bg-red-bg px-4 py-3 text-sm font-medium text-red-text">
            {error}
          </div>
        )}

        <div className="mt-6 overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[1160px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {[
                  "Order / Ride ID",
                  "Driver",
                  "Passenger",
                  "Fare & Settlement",
                  "Status",
                  "Attempts",
                  "Failure Reason",
                  "Timestamp",
                  "Action",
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
                const isSucceeded = String(row.status || "").toLowerCase() === "succeeded";
                const isBusy = retryingRideId === row.ride_id;
                return (
                  <tr key={row.id || row.ride_id} className="transition hover:bg-hover">
                    <td className="whitespace-nowrap border-b border-line-soft px-5 py-4 text-ink">
                      <div className="font-semibold">{row.order_id || "—"}</div>
                      <div className="font-mono text-[11px] text-ink-soft">{row.ride_id}</div>
                    </td>

                    <td className="whitespace-nowrap border-b border-line-soft px-5 py-4 text-ink">
                      <div className="font-medium">
                        {partyLabel(row.driver_name, row.driver_phone, row.driver_user_id)}
                      </div>
                      {row.driver_phone && row.driver_name && (
                        <div className="text-[11.5px] text-ink-soft">{row.driver_phone}</div>
                      )}
                    </td>

                    <td className="whitespace-nowrap border-b border-line-soft px-5 py-4 text-ink">
                      <div>
                        {partyLabel(row.passenger_name, row.passenger_phone, row.passenger_user_id)}
                      </div>
                      {row.passenger_phone && row.passenger_name && (
                        <div className="text-[11.5px] text-ink-soft">{row.passenger_phone}</div>
                      )}
                    </td>

                    <td className="whitespace-nowrap border-b border-line-soft px-5 py-4 text-ink">
                      <div className="font-semibold">Fare: {formatRs(row.agreed_fare ?? 0)}</div>
                      <div className="text-[11.5px] text-ink-soft">
                        Comm: {formatRs(row.commission_charged ?? 0)}
                        {row.subscription_used ? " • Sub Pass" : ""}
                        {row.loyalty_awarded ? ` • +${row.loyalty_points || 0} pts` : ""}
                      </div>
                    </td>

                    <td className="whitespace-nowrap border-b border-line-soft px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusBadgeTone(row.status)}`}
                      >
                        {formatStatusLabel(row.status)}
                      </span>
                    </td>

                    <td className="whitespace-nowrap border-b border-line-soft px-5 py-4 text-ink">
                      <div>
                        {row.attempt_count ?? 0} / {row.max_auto_attempts ?? 2} auto
                      </div>
                      {row.status === "retry_scheduled" && row.next_retry_at && (
                        <div className="text-[11px] text-amber-text">
                          Next: {formatDate(row.next_retry_at)}
                        </div>
                      )}
                    </td>

                    <td className="max-w-[280px] border-b border-line-soft px-5 py-4 text-xs text-red-text">
                      <span className="line-clamp-2" title={row.failure_reason || ""}>
                        {row.failure_reason || "—"}
                      </span>
                    </td>

                    <td className="whitespace-nowrap border-b border-line-soft px-5 py-4 text-ink-soft">
                      <div>{formatDate(row.settled_at || row.last_attempted_at || row.updated_at)}</div>
                      <div className="text-[11px]">
                        {row.settled_at ? "Settled" : "Last Attempt"}
                      </div>
                    </td>

                    <td className="whitespace-nowrap border-b border-line-soft px-5 py-4">
                      {isSucceeded ? (
                        <span className="text-xs font-medium text-ink-muted">Completed</span>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleManualRetry(row)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-dark disabled:opacity-50"
                        >
                          <RotateCw size={13} className={isBusy ? "animate-spin" : ""} />
                          {isBusy ? "Retrying..." : "Retry"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}

              {loading && visibleRows.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-14 text-center text-sm text-ink-muted">
                    Loading ride settlements...
                  </td>
                </tr>
              )}

              {!loading && visibleRows.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-14 text-center text-sm text-ink-muted">
                    No ride settlements found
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
