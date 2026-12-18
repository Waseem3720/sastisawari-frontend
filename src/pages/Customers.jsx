import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, Eye, Pencil, Search, Trash2, User, Users } from "lucide-react";
import { useCustomersStore } from "../store/customerStore.js";
import { confirmAction } from "../store/confirmStore.js";
import { showToast } from "../store/toastStore.js";
import Dropdown from "../components/Dropdown.jsx";
import PageHero from "../components/PageHero.jsx";
import Pagination from "../components/Pagination.jsx";
import { customerSearchBy, perPageOptions } from "../config/options.js";
import { formatRs } from "../utils/format.js";

const customerPerPage = 10;

export default function Customers() {
  const navigate = useNavigate();
  const { customers, toggleCustomerActive, removeCustomer } = useCustomersStore();

  const [searchBy, setSearchBy] = useState(customerSearchBy[0]);
  const [query, setQuery] = useState("");
  const [perPage, setPerPage] = useState(customerPerPage);
  const [page, setPage] = useState(1);
  const [deletingId, setDeletingId] = useState(null);
  const deleteTimer = useRef(null);

  /* Unmount par pending delete timer clear (unmounted component par setState na ho) */
  useEffect(() => () => window.clearTimeout(deleteTimer.current), []);

  /* name / email / phone — jo field select ho usi par search */
  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase();
    if (!text) return customers;

    const field = searchBy.toLowerCase();

    return customers.filter((customer) => {
      if (field === "email") return customer.email.toLowerCase().includes(text);
      if (field === "phone") return customer.phone.toLowerCase().includes(text);
      return customer.name.toLowerCase().includes(text);
    });
  }, [customers, searchBy, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const currentPage = Math.min(page, totalPages);
  const visibleRows = filtered.slice(
    (currentPage - 1) * perPage,
    (currentPage - 1) * perPage + perPage
  );

  const handleDelete = async (id) => {
    const ok = await confirmAction("Delete this customer? This cannot be undone.");
    if (!ok) return;

    setDeletingId(id);
    deleteTimer.current = window.setTimeout(async () => {
      const result = await removeCustomer(id);
      if (!result.ok) showToast(result.message, "error");
      setDeletingId(null);
    }, 220);
  };

  const handleDownload = async () => {
    const { downloadBookingsPdf } = await import("../utils/downloadPdf.js");

    const result = downloadBookingsPdf({
      title: "Customers",
      columns: [
        "Full Name",
        "Phone",
        "Email",
        "Gender",
        "Created At",
        "Wallet Amount",
        "Loyalty Points",
        "Status",
      ],
      rows: filtered.map((customer) => [
        customer.name,
        customer.phone,
        customer.email,
        customer.gender,
        customer.createdAt,
        formatRs(customer.walletBalance),
        `${customer.loyaltyPoints} pts`,
        customer.active ? "Active" : "Inactive",
      ]),
      fileName: "customers.pdf",
    });

    if (!result.ok) showToast(result.message, "error");
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Customers" icon={Users} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <Dropdown
              value={searchBy}
              options={customerSearchBy}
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
          <table className="w-full min-w-[1120px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {[
                  "Profile Image",
                  "Full Name",
                  "Phone",
                  "Email",
                  "Gender",
                  "Created At",
                  "Wallet Amount",
                  "Loyalty Points",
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
              {visibleRows.map((customer) => (
                <tr
                  key={customer.id}
                  className={`transition-all duration-300 ${
                    deletingId === customer.id ? "-translate-x-2 opacity-0" : "hover:bg-hover"
                  }`}
                >
                  <td className="border-b border-line-soft px-4 py-3">
                    {customer.image ? (
                      <img
                        src={customer.image}
                        alt={customer.name}
                        className="size-11 rounded-full object-cover"
                      />
                    ) : (
                      <span className="grid size-11 place-items-center rounded-full bg-avatar text-ink-muted">
                        <User size={22} />
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 font-semibold text-ink">
                    {customer.name || "—"}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {customer.phone || "—"}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {customer.email || "—"}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {customer.gender}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink-soft">
                    {customer.createdAt}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 font-semibold text-ink">
                    {formatRs(customer.walletBalance)}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {customer.loyaltyPoints} pts
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleCustomerActive(customer.id)}
                      role="switch"
                      aria-checked={customer.active}
                      aria-label={`Active status for ${customer.name}`}
                      className={`relative inline-flex h-6 w-11 flex-none items-center rounded-full px-0.5 transition-colors duration-300 ${
                        customer.active ? "bg-brand" : "bg-line"
                      }`}
                    >
                      <span
                        className={`block size-5 rounded-full bg-surface shadow-sm transition-transform duration-300 ${
                          customer.active ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => navigate(`/customers/${customer.id}`)}
                        aria-label="View customer"
                        className="grid size-9 place-items-center rounded-xl text-ink-soft transition hover:bg-input hover:text-brand active:scale-95"
                      >
                        <Eye size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/customers/${customer.id}/edit`)}
                        aria-label="Edit customer"
                        className="grid size-9 place-items-center rounded-xl text-ink-soft transition hover:bg-input hover:text-brand active:scale-95"
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(customer.id)}
                        aria-label="Delete customer"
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
                    No customers found.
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
