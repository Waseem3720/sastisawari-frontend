import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { GitBranch, RefreshCw, Search, X } from "lucide-react";
import { api } from "../api/client.js";
import { useRemoteList } from "../api/collection.js";
import IncentiveTabs from "../components/IncentiveTabs.jsx";
import { showToast } from "../store/toastStore.js";

const TYPE_FILTERS = ["All", "Driver", "Passenger"];

export default function HierarchyCheck() {
  const [hierarchyRows, , listStatus] = useRemoteList("/admin/incentives/hierarchy");
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [treeModal, setTreeModal] = useState(null);

  const rows = useMemo(() => {
    const text = submitted.trim().toLowerCase();
    return hierarchyRows.filter((row) => {
      if (typeFilter !== "All" && row.type !== typeFilter) return false;
      if (!text) return true;
      return [
        row.name,
        row.phone_number,
        row.referralCode,
        row.referredBy,
        row.referredByCode,
        row.type,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(text);
    });
  }, [hierarchyRows, submitted, typeFilter]);

  const submit = (event) => {
    event.preventDefault();
    setSubmitted(query);
  };

  const inspectUplines = async (row) => {
    setTreeModal({ user: row, loading: true, uplines: [] });
    try {
      const uplines = await api.get(
        `/admin/incentives/hierarchy?userId=${encodeURIComponent(row.id)}`
      );
      setTreeModal({
        user: row,
        loading: false,
        uplines: Array.isArray(uplines) ? uplines : [],
      });
    } catch (err) {
      setTreeModal(null);
      showToast(err.message, "error");
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">Driver Incentive</h2>
        <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm font-semibold text-brand">
          <Link to="/" className="text-ink-soft transition hover:text-brand">
            Dashboard
          </Link>
          <span className="font-medium text-ink-soft">/</span>
          Driver Incentive
        </p>
      </div>

      <div className="mt-5">
        <IncentiveTabs />
      </div>

      <section className="animate-rise mt-5 rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-line/70 transition-colors duration-300 sm:p-6">
        <form onSubmit={submit} className="flex flex-wrap items-center gap-3">
          <div className="flex h-12 min-w-[220px] flex-1 items-center gap-2 rounded-xl border border-line bg-surface px-4 transition focus-within:border-brand">
            <Search size={18} className="flex-none text-ink-muted" />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search driver / passenger / referral code"
              aria-label="Search hierarchy"
              className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
            />
          </div>
          <button
            type="submit"
            className="h-12 rounded-xl bg-brand px-8 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
          >
            Search
          </button>
          <button
            type="button"
            onClick={() => listStatus.reload()}
            className="inline-flex h-12 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold text-ink transition hover:bg-hover active:scale-95"
          >
            <RefreshCw size={16} className={listStatus.loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {TYPE_FILTERS.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setTypeFilter(type)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  typeFilter === type
                    ? "bg-brand text-white"
                    : "bg-input text-ink hover:bg-hover"
                }`}
              >
                {type}
              </button>
            ))}
          </div>
          <p className="text-xs font-semibold text-ink-soft">
            Showing {rows.length} of {hierarchyRows.length} referral participants
          </p>
        </div>

        {listStatus.error && (
          <div className="mt-4 rounded-xl bg-red-bg px-4 py-3 text-sm font-medium text-red-text">
            {listStatus.error}
          </div>
        )}

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[940px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {[
                  "Name",
                  "Type",
                  "Referral Code",
                  "Referred By",
                  "Level",
                  "Total Rides",
                  "Status",
                  "Uplines",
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
              {rows.map((row) => (
                <tr key={row.id} className="transition hover:bg-hover">
                  <td className="border-b border-line-soft px-4 py-3 font-medium text-ink">
                    <div>{row.name}</div>
                    {row.directReferrals > 0 && (
                      <div className="text-[11.5px] font-normal text-ink-soft">
                        {row.directReferrals} direct invited
                      </div>
                    )}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3 text-ink">{row.type}</td>
                  <td className="border-b border-line-soft px-4 py-3 font-mono text-[12.5px] text-ink">
                    {row.referralCode}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3 text-ink">
                    <span>{row.referredBy}</span>
                    {row.referredByCode && row.referredBy !== row.referredByCode && (
                      <span className="ml-1.5 font-mono text-[11px] text-ink-soft">
                        ({row.referredByCode})
                      </span>
                    )}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3 text-ink">
                    {row.level === 0 ? "Root (0)" : `Level ${row.level}`}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3 text-ink">
                    {row.totalRides ?? 0}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <span
                      className={`font-semibold ${
                        row.status === "Active" ? "text-green-text" : "text-red-text"
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <button
                      type="button"
                      onClick={() => inspectUplines(row)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-ink transition hover:bg-input"
                    >
                      <GitBranch size={13} />
                      View Tree
                    </button>
                  </td>
                </tr>
              ))}

              {listStatus.loading && rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-14 text-center text-sm text-ink-muted">
                    Loading referral hierarchy...
                  </td>
                </tr>
              )}

              {!listStatus.loading && rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-14 text-center text-sm text-ink-muted">
                    No Data available
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {treeModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] grid place-items-center bg-ink/45 p-4 backdrop-blur-[2px] animate-fade-in"
            onClick={() => setTreeModal(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(event) => event.stopPropagation()}
              className="w-full max-w-[520px] animate-pop rounded-2xl bg-surface p-6 shadow-2xl ring-1 ring-line"
            >
              <div className="flex items-center justify-between border-b border-line pb-3">
                <div>
                  <h3 className="text-lg font-bold text-ink">
                    Upline Chain: {treeModal.user.name}
                  </h3>
                  <p className="text-xs text-ink-soft">
                    Code: {treeModal.user.referralCode} • {treeModal.user.type}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTreeModal(null)}
                  className="grid size-8 place-items-center rounded-lg text-ink-soft hover:bg-hover hover:text-ink"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="mt-4 max-h-[360px] space-y-2 overflow-y-auto">
                {treeModal.loading ? (
                  <p className="py-6 text-center text-sm text-ink-soft">Loading upline tree...</p>
                ) : treeModal.uplines.length === 0 ? (
                  <p className="py-6 text-center text-sm text-ink-soft">
                    No driver upline tree entries found for this user.
                    {treeModal.user.referredBy && treeModal.user.referredBy !== "—"
                      ? ` Direct referrer: ${treeModal.user.referredBy}.`
                      : ""}
                  </p>
                ) : (
                  treeModal.uplines.map((upline) => (
                    <div
                      key={`${upline.id}-${upline.level}`}
                      className="flex items-center justify-between rounded-xl border border-line-soft bg-input px-3.5 py-2.5 text-sm"
                    >
                      <div className="flex items-center gap-3">
                        <span className="grid size-8 place-items-center rounded-full bg-brand text-xs font-bold text-white">
                          L{upline.level}
                        </span>
                        <div>
                          <div className="font-semibold text-ink">{upline.name}</div>
                          <div className="text-xs text-ink-soft">
                            {upline.type} • {upline.referralCode}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-xs font-semibold ${
                          upline.status === "Active" ? "text-green-text" : "text-red-text"
                        }`}
                      >
                        {upline.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
