import { useState } from "react";
import { useRemoteList } from "../api/collection.js";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import IncentiveTabs from "../components/IncentiveTabs.jsx";

export default function HierarchyCheck() {
  const [hierarchySeed] = useRemoteList("/admin/incentives/hierarchy");
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");

  const text = submitted.trim().toLowerCase();
  const rows = text
    ? hierarchySeed.filter((row) =>
        [row.name, row.referralCode, row.referredBy, row.type]
          .join(" ")
          .toLowerCase()
          .includes(text)
      )
    : hierarchySeed;

  const submit = (event) => {
    event.preventDefault();
    setSubmitted(query);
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
          <div className="flex h-12 min-w-[220px] flex-1 items-center gap-2 rounded-xl border border-line bg-surface px-4 transition focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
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
        </form>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[900px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {[
                  "Name",
                  "Type",
                  "Referral Code",
                  "Referred By",
                  "Level",
                  "Weekly Rides",
                  "Status",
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
                    {row.name}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3 text-ink">{row.type}</td>
                  <td className="border-b border-line-soft px-4 py-3 font-mono text-[12.5px] text-ink">
                    {row.referralCode}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3 text-ink">{row.referredBy}</td>
                  <td className="border-b border-line-soft px-4 py-3 text-ink">Level {row.level}</td>
                  <td className="border-b border-line-soft px-4 py-3 text-ink">{row.weeklyRides}</td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <span
                      className={`font-semibold ${
                        row.status === "Active" ? "text-green-text" : "text-red-text"
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}

              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-14 text-center text-sm text-ink-muted">
                    No Data available
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
