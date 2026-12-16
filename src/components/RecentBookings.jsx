import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CarTaxiFront } from "lucide-react";
import Badge from "./Badge.jsx";
const recentBookings = { title: "Recent Bookings" };

/* Recent bookings ki categories booking history ke saath sync — har service ki latest rides */
const recentTabs = [
  { id: "cab", label: "Cab", showDrop: true },
  { id: "city-to-city", label: "City to City", showDrop: true },
  { id: "parcel", label: "Courier", showDrop: true },
  { id: "freight", label: "Freight", showDrop: true },
  { id: "rental", label: "Rental", showDrop: false },
];

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

export default function RecentBookings({ bookings = {} }) {
  const [activeTab, setActiveTab] = useState(recentTabs[0].id);
  const tabs = recentTabs.map((tab) => ({
    ...tab,
    rows: (bookings[tab.id] ?? []).slice(0, 5).map((row) => ({
      id: row.orderId || row.id,
      pickup: row.pickup || "—",
      drop: row.dropoff || "—",
      status: row.rideStatus,
      date: formatDate(row.date),
    })),
  }));
  const tab = tabs.find((item) => item.id === activeTab) || tabs[0];
  const showDrop = tab.showDrop !== false;

  return (
    <article className="rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-9 flex-none place-items-center rounded-full bg-brand text-white">
            <CarTaxiFront size={17} strokeWidth={2} />
          </span>
          <h3 className="truncate text-[16px] font-bold tracking-tight text-ink">
            {recentBookings.title}
          </h3>
        </div>

        <Link
          to={`/booking-history/${tab.id}`}
          className="group inline-flex flex-none items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[12px] font-semibold text-brand transition hover:border-brand/40 hover:bg-brand-soft"
        >
          View all
          <ArrowRight
            size={13}
            className="transition-transform duration-200 group-hover:translate-x-0.5"
          />
        </Link>
      </div>

      <div className="mt-5 flex gap-6 overflow-x-auto border-b border-line">
        {recentTabs.map((item) => {
          const active = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(item.id)}
              className={`relative pb-3 text-[15px] whitespace-nowrap transition-colors duration-200 ${
                active ? "font-semibold text-brand" : "font-medium text-ink-soft hover:text-ink"
              }`}
            >
              {item.label}
              <span
                className={`absolute inset-x-0 -bottom-px h-0.5 rounded bg-brand transition-transform duration-300 ${
                  active ? "scale-x-100" : "scale-x-0"
                }`}
              />
            </button>
          );
        })}
      </div>

      <div className="mt-5 overflow-x-auto pb-14">
        <table
          className={`w-full border-separate border-spacing-0 text-sm ${
            showDrop ? "min-w-[580px]" : "min-w-[440px]"
          }`}
        >
          <thead>
            <tr>
              {["ID", "Pickup", ...(showDrop ? ["Drop"] : []), "Status", "Date"].map((column) => (
                <th
                  key={column}
                  className="whitespace-nowrap bg-table-head px-4 py-3 text-left text-[12.5px] font-bold text-ink first:rounded-l-[10px] last:rounded-r-[10px]"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {tab.rows.length === 0 && (
              <tr>
                <td
                  colSpan={showDrop ? 5 : 4}
                  className="border-b border-line-soft px-4 py-6 text-center text-ink-muted"
                >
                  No bookings yet.
                </td>
              </tr>
            )}
            {tab.rows.map((row) => (
              <tr key={row.id} className="animate-fade-in transition-colors hover:bg-hover">
                <td className="whitespace-nowrap border-b border-line-soft px-4 py-4 font-semibold text-ink">
                  {row.id}
                </td>
                <td className="border-b border-line-soft px-4 py-4 text-ink">
                  <span className="flex items-center gap-2">
                    <span className="size-2 flex-none rounded-full bg-accent-green" />
                    {row.pickup}
                  </span>
                </td>
                {showDrop && (
                  <td className="border-b border-line-soft px-4 py-4 text-ink">
                    <span className="flex items-center gap-2">
                      <span className="size-2 flex-none rounded-full bg-red-text" />
                      {row.drop}
                    </span>
                  </td>
                )}
                <td className="border-b border-line-soft px-4 py-4">
                  <Badge status={row.status} />
                </td>
                <td className="whitespace-nowrap border-b border-line-soft px-4 py-4 text-ink-soft">
                  {row.date}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}
