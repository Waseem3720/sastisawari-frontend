import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Download, Eye, Search, Trash2, User, CarFront } from "lucide-react";
import { useDriversStore } from "../store/driverStore";
import { confirmAction } from "../store/confirmStore.js";
import { showToast } from "../store/toastStore.js";
import Dropdown from "../components/Dropdown.jsx";
import Pagination from "../components/Pagination.jsx";
import PageHero from "../components/PageHero.jsx";
import { driverSearchBy, perPageOptions } from "../config/options.js";
import { formatRs } from "../utils/format.js";

export default function Drivers() {
  const navigate = useNavigate();
  const { drivers: rows, toggleDriverActive, removeDriver } = useDriversStore();
  const [searchBy, setSearchBy] = useState(driverSearchBy[0]);
  const [query, setQuery] = useState("");
  const [perPage, setPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [deletingId, setDeletingId] = useState(null);
  const deleteTimer = useRef(null);

  /* Unmount par pending delete timer clear */
  useEffect(() => () => window.clearTimeout(deleteTimer.current), []);

  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase();
    if (!text) return rows;

    const field = searchBy.toLowerCase();

    return rows.filter((driver) => {
      if (field === "email") return driver.email.toLowerCase().includes(text);
      if (field === "phone") return driver.phone.toLowerCase().includes(text);
      return driver.name.toLowerCase().includes(text);
    });
  }, [rows, searchBy, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const currentPage = Math.min(page, totalPages);
  const visibleRows = filtered.slice(
    (currentPage - 1) * perPage,
    (currentPage - 1) * perPage + perPage
  );

  const handleDelete = async (id) => {
    const ok = await confirmAction("Delete this driver? This cannot be undone.");
    if (!ok) return;

    setDeletingId(id);
    deleteTimer.current = window.setTimeout(() => {
      removeDriver(id);
      setDeletingId(null);
    }, 220);
  };

  const handleDownload = async () => {
    const { downloadBookingsPdf } = await import("../utils/downloadPdf.js");

    const result = downloadBookingsPdf({
      title: "All Drivers",
      columns: ["Full Name", "Phone", "Email", "Gender", "Created At", "Verify", "Wallet", "Status"],
      rows: filtered.map((driver) => [
        driver.name,
        driver.phone,
        driver.email,
        driver.gender,
        driver.createdAt,
        driver.verified ? "Verify" : "Pending",
        formatRs(driver.walletBalance),
        driver.active ? "Active" : "Inactive",
      ]),
      fileName: "all-drivers.pdf",
    });

    if (!result.ok) showToast(result.message, "error");
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="All Drivers" icon={CarFront} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <Dropdown
              value={searchBy}
              options={driverSearchBy}
              onChange={(value) => {
                setSearchBy(value);
                setPage(1);
              }}
              className="w-[116px] sm:w-[128px]"
            />

            <div className="flex h-12 w-[180px] items-center gap-2 rounded-xl bg-input px-4 transition focus-within:ring-2 focus-within:ring-brand/20 sm:w-[210px]">
              <input
                type="text"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                placeholder="Search here"
                aria-label={`Search by ${searchBy}`}
                className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
              />
              <Search size={18} className="flex-none text-ink-muted" />
            </div>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2 sm:gap-3">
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

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[1150px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {[
                  "Profile Image",
                  "Full Name",
                  "Phone",
                  "Email",
                  "Gender",
                  "CreatedAt",
                  "Verify",
                  "Wallet Amount",
                  "Status",
                  "Action",
                ].map((label) => (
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
              {visibleRows.map((driver) => (
                <tr
                  key={driver.id}
                  className={`transition-all duration-300 ${
                    deletingId === driver.id ? "-translate-x-2 opacity-0" : "hover:bg-hover"
                  }`}
                >
                  <td className="border-b border-line-soft px-4 py-3">
                    {driver.image ? (
                      <img
                        src={driver.image}
                        alt={driver.name}
                        className="size-11 rounded-full object-cover"
                      />
                    ) : (
                      <span className="grid size-11 place-items-center rounded-full bg-avatar text-ink-muted">
                        <User size={22} />
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 font-semibold text-ink">
                    {driver.name || "—"}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {driver.phone || "—"}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {driver.email || "—"}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {driver.gender}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink-soft">
                    {driver.createdAt}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3">
                    <span
                      className={`font-semibold ${
                        driver.verified ? "text-green-text" : "text-amber-text"
                      }`}
                    >
                      {driver.verified ? "Verify" : "Pending"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 font-semibold text-ink">
                    {formatRs(driver.walletBalance)}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleDriverActive(driver.id)}
                      role="switch"
                      aria-checked={driver.active}
                      aria-label={`Active status for ${driver.name}`}
                      className={`relative inline-flex h-6 w-11 flex-none items-center rounded-full px-0.5 transition-colors duration-300 ${
                        driver.active ? "bg-brand" : "bg-line"
                      }`}
                    >
                      <span
                        className={`block size-5 rounded-full bg-surface shadow-sm transition-transform duration-300 ${
                          driver.active ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => navigate(`/drivers/${driver.id}`)}
                        aria-label="View driver"
                        className="grid size-9 place-items-center rounded-xl text-ink-soft transition hover:bg-input hover:text-brand active:scale-95"
                      >
                        <Eye size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(driver.id)}
                        aria-label="Delete driver"
                        className="grid size-9 place-items-center rounded-xl text-brand transition hover:bg-brand-soft active:scale-95"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {visibleRows.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-ink-muted">
                    No drivers found.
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
