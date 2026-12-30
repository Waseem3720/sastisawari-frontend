import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, Eye, User, UserCheck, X } from "lucide-react";
import { useDriversStore } from "../store/driverStore";
import { confirmAction } from "../store/confirmStore.js";
import { showToast } from "../store/toastStore.js";
import Dropdown from "../components/Dropdown.jsx";
import PageHero from "../components/PageHero.jsx";
import Pagination from "../components/Pagination.jsx";
import { perPageOptions } from "../config/options.js";
import { formatRs } from "../utils/format.js";

/**
 * mode="approved" -> sirf verified drivers (delete button nahi)
 * mode="pending"  -> approval pending drivers
 */
export default function DriverApprovalList({ mode = "approved" }) {
  const navigate = useNavigate();
  const { drivers, toggleDriverActive, setDriverVerified } = useDriversStore();

  const [perPage, setPerPage] = useState(10);
  const [page, setPage] = useState(1);

  const isApproved = mode === "approved";

  /* Approve / Reject actions (BUG-09) */
  const decide = async (driver, verified) => {
    const ok = await confirmAction(
      verified
        ? `Approve ${driver.name}? They will move to the approved drivers list.`
        : `Reject ${driver.name}'s approval request?`,
      { confirmLabel: verified ? "Approve" : "Reject" }
    );
    if (!ok) return;

    const res = await setDriverVerified(driver.id, verified);
    if (res?.ok) {
      showToast(verified ? "Driver approved" : "Driver approval rejected");
    }
  };
  const rows = drivers.filter((driver) => (isApproved ? driver.verified : !driver.verified));

  const totalPages = Math.max(1, Math.ceil(rows.length / perPage));
  const currentPage = Math.min(page, totalPages);
  const visibleRows = rows.slice((currentPage - 1) * perPage, (currentPage - 1) * perPage + perPage);

  const title = isApproved ? "Approved Drivers" : "Approval Pending Drivers";
  const subtitle = isApproved
    ? "Drivers whose documents are verified and approved"
    : "Drivers waiting for admin approval";

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title={title} icon={UserCheck} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] text-ink-muted">{subtitle}</p>

          <div className="flex items-center gap-3">
            <span
              className={`rounded-xl px-3.5 py-2 text-[13px] font-bold ${
                isApproved ? "bg-green-bg text-green-text" : "bg-amber-bg text-amber-text"
              }`}
            >
              {rows.length} {isApproved ? "Approved" : "Pending"}
            </span>
            <Dropdown
              value={perPage}
              options={perPageOptions}
              onChange={(value) => {
                setPerPage(Number(value));
                setPage(1);
              }}
              className="w-[96px] sm:w-[104px]"
            />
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
                <tr key={driver.id} className="transition hover:bg-hover">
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
                  <td className="border-b border-line-soft px-4 py-3">
                    <p className="whitespace-nowrap font-semibold text-ink">{driver.name}</p>
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {driver.phone || "—"}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {driver.email}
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

                      {!isApproved && (
                        <>
                          <button
                            type="button"
                            onClick={() => decide(driver, true)}
                            aria-label={`Approve ${driver.name}`}
                            title="Approve"
                            className="grid size-9 place-items-center rounded-xl text-green-text transition hover:bg-green-bg active:scale-95"
                          >
                            <Check size={18} />
                          </button>
                          <button
                            type="button"
                            onClick={() => decide(driver, false)}
                            aria-label={`Reject ${driver.name}`}
                            title="Reject"
                            className="grid size-9 place-items-center rounded-xl text-brand transition hover:bg-brand-soft active:scale-95"
                          >
                            <X size={18} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {visibleRows.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-ink-muted">
                    {isApproved ? "No approved drivers yet." : "No pending approvals."}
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
