import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Download, Wallet } from "lucide-react";
import { usePayoutStore } from "../store/payoutStore.js";
import { confirmAction } from "../store/confirmStore.js";
import { showToast } from "../store/toastStore.js";
import Dropdown from "../components/Dropdown.jsx";
import Pagination from "../components/Pagination.jsx";
import PageHero from "../components/PageHero.jsx";
import { payoutMethodOptions, payoutStatusOptions, perPageOptions } from "../config/options.js";
import { formatRs } from "../utils/format.js";

const statusTone = (status) => {
  if (status === "Approved") return "text-green-text";
  if (status === "Rejected") return "text-red-text";
  return "text-amber-text";
};

export default function PayoutRequest() {
  const { requests, setPayoutStatus } = usePayoutStore();
  const driverOptions = ["All Driver", ...Array.from(new Set(requests.map((row) => row.driver)))];
  const [driver, setDriver] = useState("All Driver");
  const [status, setStatus] = useState("All");
  const [method, setMethod] = useState("All");
  const [perPage, setPerPage] = useState(10);
  const [page, setPage] = useState(1);

  const filtered = useMemo(
    () =>
      requests.filter((row) => {
        const driverMatches = driver === "All Driver" || row.driver === driver;
        const statusMatches = status === "All" || row.status === status;
        const methodMatches = method === "All" || row.method === method;
        return driverMatches && statusMatches && methodMatches;
      }),
    [requests, driver, status, method]
  );

  /* Approve / Reject — pehle table read-only thi (BUG-09) */
  const decide = async (row, nextStatus) => {
    const ok = await confirmAction(
      `${nextStatus} the ${formatRs(row.amount)} payout request from ${row.driver}?`,
      { confirmLabel: nextStatus }
    );
    if (!ok) return;

    setPayoutStatus(row.id, nextStatus);
    showToast(`Payout ${nextStatus.toLowerCase()}`);
  };

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const currentPage = Math.min(page, totalPages);
  const visibleRows = filtered.slice(
    (currentPage - 1) * perPage,
    (currentPage - 1) * perPage + perPage
  );

  const handleDownload = async () => {
    const { downloadBookingsPdf } = await import("../utils/downloadPdf.js");

    const result = downloadBookingsPdf({
      title: "Payout Request",
      columns: ["Driver", "Amount", "Type", "Method", "Status", "Requested At"],
      rows: filtered.map((row) => [
        row.driver,
        formatRs(row.amount),
        row.type,
        row.method,
        row.status,
        row.requestedAt,
      ]),
      fileName: "payout-requests.pdf",
    });

    if (!result.ok) showToast(result.message, "error");
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Payout Request" icon={Wallet} />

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
              variant="filled"
              className="w-[160px] sm:w-[190px]"
            />
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2.5">
            <Dropdown
              value={status}
              options={payoutStatusOptions}
              onChange={(value) => {
                setStatus(value);
                setPage(1);
              }}
              className="w-[100px] sm:w-[110px]"
            />

            <Dropdown
              value={method}
              options={payoutMethodOptions}
              onChange={(value) => {
                setMethod(value);
                setPage(1);
              }}
              className="w-[110px] sm:w-[130px]"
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

        <div className="mt-6 overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[1000px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {["Driver", "Amount", "Type", "Method", "Status", "Requested At", "Action"].map(
                  (label) => (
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
              {visibleRows.map((row) => (
                <tr key={row.id} className="transition hover:bg-hover">
                  <td className="whitespace-nowrap border-b border-line-soft px-5 py-4 font-medium text-ink">
                    {row.driver}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-5 py-4 text-ink">
                    {formatRs(row.amount)}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-5 py-4 text-ink">
                    {row.type}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-5 py-4 text-ink">
                    {row.method}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-5 py-4">
                    <span className={`font-semibold ${statusTone(row.status)}`}>{row.status}</span>
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-5 py-4 text-ink-soft">
                    {row.requestedAt}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-5 py-4">
                    {row.status === "Pending" ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => decide(row, "Approved")}
                          className="h-9 rounded-lg bg-green-bg px-3 text-[12.5px] font-semibold text-green-text transition hover:bg-green-text hover:text-white active:scale-95"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => decide(row, "Rejected")}
                          className="h-9 rounded-lg bg-red-bg px-3 text-[12.5px] font-semibold text-red-text transition hover:bg-red-text hover:text-white active:scale-95"
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-[12.5px] text-ink-muted">No action needed</span>
                    )}
                  </td>
                </tr>
              ))}

              {visibleRows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-14 text-center text-sm text-ink-muted">
                    No Data available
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
