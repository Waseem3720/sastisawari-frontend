import { useMemo, useState } from "react";
import { useRemoteList } from "../api/collection.js";
import { showToast } from "../store/toastStore.js";
import { Link } from "react-router-dom";
import { Download, Receipt } from "lucide-react";
import Dropdown from "../components/Dropdown.jsx";
import Pagination from "../components/Pagination.jsx";
import PageHero from "../components/PageHero.jsx";
import { perPageOptions, subscriptionStatusOptions } from "../config/options.js";
import { formatRs } from "../utils/format.js";
const subscriptionDriverOptions = ["All Driver"];

export default function SubscriptionHistory() {
  const [subscriptionHistory] = useRemoteList("/admin/subscriptions/history");
  const [driver, setDriver] = useState(subscriptionDriverOptions[0]);
  const [status, setStatus] = useState(subscriptionStatusOptions[0]);
  const [perPage, setPerPage] = useState(10);
  const [page, setPage] = useState(1);

  const filtered = useMemo(
    () =>
      subscriptionHistory.filter((row) => {
        const driverMatches = driver === "All Driver" || row.name === driver;
        const statusMatches = status === "All" || row.status === status;
        return driverMatches && statusMatches;
      }),
    [driver, status]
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
        "Name",
        "Subscription Name",
        "Price",
        "Payment Type",
        "Status",
        "Expiry Date",
        "Created Date",
      ],
      rows: filtered.map((row) => [
        row.name,
        row.subscriptionName,
        formatRs(row.price),
        row.paymentType,
        row.status,
        row.expiryDate,
        row.createdDate,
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
              options={subscriptionDriverOptions}
              onChange={(value) => {
                setDriver(value);
                setPage(1);
              }}
              searchable
              searchPlaceholder="Search driver"
              className="w-[160px] sm:w-[190px]"
            />
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2.5">
            <Dropdown
              value={status}
              options={subscriptionStatusOptions}
              onChange={(value) => {
                setStatus(value);
                setPage(1);
              }}
              className="w-[100px] sm:w-[110px]"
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
          <table className="w-full min-w-[1120px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {[
                  "Name",
                  "Subscription Name",
                  "Price",
                  "Payment Type",
                  "Status",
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
              {visibleRows.map((row) => (
                <tr key={row.id} className="transition hover:bg-hover">
                  <td className="whitespace-nowrap border-b border-line-soft px-5 py-4 text-ink">
                    {row.name}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-5 py-4 text-ink">
                    {row.subscriptionName}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-5 py-4 text-ink">
                    {formatRs(row.price)}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-5 py-4 text-ink">
                    {row.paymentType}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-5 py-4">
                    <span
                      className={`font-semibold ${
                        row.status === "Active" ? "text-green-text" : "text-red-text"
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-5 py-4 text-ink">
                    {row.expiryDate}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-5 py-4 text-ink-soft">
                    {row.createdDate}
                  </td>
                </tr>
              ))}

              {visibleRows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-14 text-center text-sm text-ink-muted">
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
