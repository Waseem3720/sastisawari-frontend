import { useMemo, useState } from "react";
import { useRemoteList } from "../api/collection.js";
import { Link } from "react-router-dom";
import {
  CalendarCheck2,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Radio,
  Route,
} from "lucide-react";
import PageHero from "../components/PageHero.jsx";
import Badge from "../components/Badge.jsx";
import Dropdown from "../components/Dropdown.jsx";
import Pagination from "../components/Pagination.jsx";
import { dispatchStatusFilters, dispatchTimeFilters, dispatchTypeFilters, perPageOptions } from "../config/options.js";

function FilterPills({ options, value, onChange, label }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-wrap items-center gap-1 rounded-xl bg-input p-1"
    >
      {options.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          aria-pressed={option === value}
          className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-[13px] font-semibold transition-all duration-200 ${
            option === value
              ? "bg-brand text-white shadow-sm shadow-brand/30"
              : "text-ink-soft hover:text-ink"
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

export default function DispatchMonitor() {
  const [dispatchLogs] = useRemoteList("/admin/dispatch/logs");
  const [timeFilter, setTimeFilter] = useState(dispatchTimeFilters[0]);
  const [typeFilter, setTypeFilter] = useState(dispatchTypeFilters[0]);
  const [statusFilter, setStatusFilter] = useState(dispatchStatusFilters[0]);
  const [perPage, setPerPage] = useState(10);
  const [page, setPage] = useState(1);

  const stats = useMemo(
    () => [
      {
        label: "Total Dispatches",
        value: dispatchLogs.length,
        icon: Route,
        tone: "bg-brand-soft text-brand",
      },
      {
        label: "Today's Dispatches",
        value: dispatchLogs.filter((log) => log.period === "today").length,
        icon: CalendarCheck2,
        tone: "bg-blue-bg text-blue-text",
      },
      {
        label: "Completed",
        value: dispatchLogs.filter((log) => log.status === "Completed").length,
        icon: CheckCircle2,
        tone: "bg-green-bg text-green-text",
      },
      {
        /* label wahi status kehta hai jo gina ja raha hai (BUG-11) */
        label: "Placed / Awaiting Accept",
        value: dispatchLogs.filter((log) => log.status === "Placed").length,
        icon: Clock3,
        tone: "bg-amber-bg text-amber-text",
      },
    ],
    []
  );

  const filtered = useMemo(() => {
    return dispatchLogs.filter((log) => {
      const periodMatches =
        timeFilter === "All Time" ||
        (timeFilter === "Today"
          ? log.period === "today"
          : log.period === "today" || log.period === "week");

      const typeMatches = typeFilter === "All Types" || log.type === typeFilter;
      const statusMatches = statusFilter === "All Status" || log.status === statusFilter;

      return periodMatches && typeMatches && statusMatches;
    });
  }, [timeFilter, typeFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const currentPage = Math.min(page, totalPages);
  const visibleRows = filtered.slice(
    (currentPage - 1) * perPage,
    (currentPage - 1) * perPage + perPage
  );

  const changeFilter = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Dispatch Monitor" icon={Radio} />

      <div className="mx-auto w-full max-w-[1500px] animate-rise space-y-5">

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="flex items-center gap-4 rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-line/70 transition-colors duration-300"
              >
                <span className={`grid size-12 flex-none place-items-center rounded-xl ${stat.tone}`}>
                  <Icon size={22} />
                </span>
                <div className="min-w-0">
                  <p className="text-[22px] font-extrabold leading-none text-ink">{stat.value}</p>
                  <p className="mt-1.5 truncate text-[13px] font-medium text-ink-soft">{stat.label}</p>
                </div>
              </div>
            );
          })}
        </div>

        <section className="rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-line/70 transition-colors duration-300 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-ink sm:text-xl">Dispatch Log</h3>
              <p className="mt-1 text-[13px] text-ink-soft">
                Live dispatcher activity across every ride type
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="rounded-xl bg-input px-3.5 py-2 text-[13px] font-semibold text-ink-soft">
                {filtered.length} dispatches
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

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <FilterPills
              label="Time range"
              options={dispatchTimeFilters}
              value={timeFilter}
              onChange={changeFilter(setTimeFilter)}
            />
            <FilterPills
              label="Ride type"
              options={dispatchTypeFilters}
              value={typeFilter}
              onChange={changeFilter(setTypeFilter)}
            />
          </div>

          <div className="mt-2.5">
            <FilterPills
              label="Dispatch status"
              options={dispatchStatusFilters}
              value={statusFilter}
              onChange={changeFilter(setStatusFilter)}
            />
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[1050px] border-separate border-spacing-0 text-sm">
              <thead>
                <tr>
                  {["#", "Time", "Type", "Dispatcher", "Driver", "Customer", "Pickup", "Status"].map(
                    (label) => (
                      <th
                        key={label}
                        className="whitespace-nowrap bg-table-head px-4 py-3 text-left font-semibold text-ink first:rounded-l-[10px] last:rounded-r-[10px]"
                      >
                        {label}
                      </th>
                    )
                  )}
                </tr>
              </thead>

              <tbody>
                {visibleRows.map((log, index) => (
                  <tr key={log.id} className="transition hover:bg-hover">
                    <td className="whitespace-nowrap border-b border-line-soft px-4 py-3.5 text-ink-soft">
                      {(currentPage - 1) * perPage + index + 1}
                    </td>
                    <td className="whitespace-nowrap border-b border-line-soft px-4 py-3.5 font-semibold text-ink">
                      {log.time}
                    </td>
                    <td className="whitespace-nowrap border-b border-line-soft px-4 py-3.5 text-ink">
                      {log.type}
                    </td>
                    <td className="whitespace-nowrap border-b border-line-soft px-4 py-3.5 text-ink">
                      {log.dispatcher}
                    </td>
                    <td className="whitespace-nowrap border-b border-line-soft px-4 py-3.5 text-ink">
                      {log.driver}
                    </td>
                    <td className="whitespace-nowrap border-b border-line-soft px-4 py-3.5 text-ink">
                      {log.customer}
                    </td>
                    <td className="whitespace-nowrap border-b border-line-soft px-4 py-3.5 text-ink-soft">
                      {log.pickup}
                    </td>
                    <td className="border-b border-line-soft px-4 py-3.5">
                      <Badge status={log.status} />
                    </td>
                  </tr>
                ))}

                {visibleRows.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-14">
                      <div className="flex flex-col items-center justify-center gap-2 text-center">
                        <span className="grid size-14 place-items-center rounded-2xl bg-input text-ink-muted">
                          <ClipboardList size={28} strokeWidth={1.6} />
                        </span>
                        <p className="text-sm font-medium text-ink-soft">
                          No dispatcher bookings found
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
        </section>
      </div>
    </div>
  );
}
