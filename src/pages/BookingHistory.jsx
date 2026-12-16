import { useEffect, useMemo, useRef, useState } from "react";
import { useRemoteList } from "../api/collection.js";
import { useDriversStore } from "../store/driverStore.js";
import { useNavigate, useParams } from "react-router-dom";
import {
  CalendarDays,
  Car,
  CarFront,
  CarTaxiFront,
  CreditCard,
  Download,
  Eye,
  Package,
  Settings2,
  Tag,
  Trash2,
  User,
  Users,
  Wallet,
} from "lucide-react";
import Badge from "../components/Badge.jsx";
import Dropdown from "../components/Dropdown.jsx";
import PageHero from "../components/PageHero.jsx";
import Pagination from "../components/Pagination.jsx";
import { confirmAction } from "../store/confirmStore.js";
import { showToast } from "../store/toastStore.js";
import EmptyPage from "./EmptyPage.jsx";
import { bookingVehicleOptionsByType, bookingHistoryConfig as bookingHistory, cityToCityRideTypes, dateFilterOptions, freightLoaders, defaultPerPage, perPageOptions, rideStatusOptions } from "../config/options.js";

const ALL_DRIVER = "All Driver";

const ALL = "All";

const parcelWeightTierOptions = ["small_5kg", "medium_15kg", "large_20kg", "heavy_30kg"];
const parcelPayerOptions = ["Sender Pays", "Receiver Pays (COD)"];
const rentalDriverModeOptions = ["With Driver", "Self-Drive"];
const freightPayerOptions = ["Sender Pays", "Receiver Pays (COD)"];

/** Vehicle options static config se (API aane tak). */
const vehicleOptionsFor = (key) => bookingVehicleOptionsByType[key] ?? [];

/* Har history ka apna extra filter — vehicle type wali list Vehicle Type page se
 * aati hai, is liye wahan naya type add karne par yahan khud aa jata hai. */
const extraFilterConfig = {
  cab: [{ key: "vehicle", label: "Vehicle Type", options: () => vehicleOptionsFor("cab") }],
  "city-to-city": [
    { key: "rideType", label: "Ride Type", options: () => cityToCityRideTypes },
    { key: "vehicle", label: "Vehicle Type", options: () => vehicleOptionsFor("city-to-city") },
  ],
  parcel: [
    { key: "vehicle", label: "Vehicle Type", options: () => vehicleOptionsFor("parcel") },
    { key: "weightTier", label: "Weight Tier", options: () => parcelWeightTierOptions },
    { key: "payerLabel", label: "Payer", options: () => parcelPayerOptions },
  ],
  freight: [
    { key: "vehicle", label: "Vehicle Category", options: () => vehicleOptionsFor("freight") },
    { key: "loaders", label: "Loaders (Persons)", options: () => freightLoaders.map((loader) => loader.name) },
    { key: "payerLabel", label: "Payer", options: () => freightPayerOptions },
  ],
  rental: [
    { key: "vehicle", label: "Vehicle Type", options: () => vehicleOptionsFor("rental") },
    { key: "driverMode", label: "Driver Option", options: () => rentalDriverModeOptions },
  ],
};

const columnIcons = {
  orderId: Tag,
  customer: User,
  receiverName: User,
  vehicle: Car,
  vehicleCharge: Wallet,
  capacity: Users,
  weightTier: Package,
  weightKg: Package,
  freightStatus: CarTaxiFront,
  deliveryStatus: CarTaxiFront,
  payerLabel: CreditCard,
  loaders: Users,
  rideType: Users,
  driver: CarFront,
  driverMode: Users,
  package: Package,
  date: CalendarDays,
  rideStatus: CarTaxiFront,
  paymentStatus: CreditCard,
  total: Wallet,
};

const inDateRange = (time, filter, from, to) => {
  if (filter === "All") return true;

  const date = new Date(time);
  const now = new Date();

  if (filter === "Last Month") {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 1);
    return date >= start && date < end;
  }

  if (filter === "Last 6 Months") {
    const start = new Date(now);
    start.setMonth(start.getMonth() - 6);
    return date >= start && date <= now;
  }

  if (filter === "Last Year") {
    const start = new Date(now);
    start.setFullYear(start.getFullYear() - 1);
    return date >= start && date <= now;
  }

  if (filter === "Custom") {
    if (!from && !to) return true;
    const start = from ? new Date(`${from}T00:00:00`) : new Date(0);
    const end = to ? new Date(`${to}T23:59:59`) : new Date(8.64e15);
    return date >= start && date <= end;
  }

  return true;
};

function Cell({ column, row }) {
  const value = row[column.key];

  if (column.type === "status") return <Badge status={value} />;

  if (column.type === "payment") {
    return (
      <span className={`font-semibold ${value === "Paid" ? "text-green-text" : "text-red-text"}`}>
        {value}
      </span>
    );
  }

  if (column.type === "id" || column.type === "total") {
    return <span className="whitespace-nowrap font-semibold text-ink">{value}</span>;
  }

  if (column.type === "chip") {
    return (
      <span className="inline-flex whitespace-nowrap rounded-full bg-input px-2.5 py-1 text-[12px] font-semibold text-ink-soft">
        {value}
      </span>
    );
  }

  if (column.type === "date") {
    return <span className="whitespace-nowrap text-ink-soft">{value}</span>;
  }

  return <span className="whitespace-nowrap text-ink">{value}</span>;
}

export default function BookingHistory() {
  const { type } = useParams();
  const navigate = useNavigate();
  const config = bookingHistory[type];

  const storageKey = `sasti-sawari-booking-rows-${type}`;
  const [rows, setRows] = useRemoteList(`/admin/bookings/${type}`);
  const [vehicleTypes] = useRemoteList("/admin/vehicles/types");
  const { drivers: driverRecords } = useDriversStore();
  const drivers = driverRecords.map((item) => item.name);
  const [driver, setDriver] = useState(ALL_DRIVER);
  const [dateFilter, setDateFilter] = useState(dateFilterOptions[0]);
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [status, setStatus] = useState(rideStatusOptions[0]);
  const dynamicVehicleTitles = useMemo(
    () =>
      (Array.isArray(vehicleTypes) ? vehicleTypes : [])
        .filter((vt) => vt?.is_active !== false)
        .map((vt) => vt.title || vt.name || vt.code)
        .filter(Boolean),
    [vehicleTypes]
  );
  const extraFilterMeta = useMemo(() => {
    const base = extraFilterConfig[type] ?? [];
    if ((type !== "parcel" && type !== "rental") || dynamicVehicleTitles.length === 0) return base;
    return base.map((item) =>
      item.key === "vehicle" ? { ...item, options: () => dynamicVehicleTitles } : item
    );
  }, [type, dynamicVehicleTitles]);
  const [extraFilters, setExtraFilters] = useState({});
  const [perPage, setPerPage] = useState(defaultPerPage);
  const [page, setPage] = useState(1);
  const [deletingId, setDeletingId] = useState(null);
  const deleteTimer = useRef(null);

  /* Unmount par pending delete timer clear */
  useEffect(() => () => window.clearTimeout(deleteTimer.current), []);


  useEffect(() => {
    setDriver(ALL_DRIVER);
    setDateFilter(dateFilterOptions[0]);
    setCustomFrom("");
    setCustomTo("");
    setStatus(rideStatusOptions[0]);
    setExtraFilters({});
    setPerPage(defaultPerPage);
    setPage(1);
  }, [type]); // eslint-disable-line react-hooks/exhaustive-deps

  const rowsWithVehicle = rows;

  const filtered = useMemo(
    () =>
      rowsWithVehicle.filter((row) => {
        const driverMatch = driver === ALL_DRIVER || row.driver === driver;
        const statusMatch = status === "All" || row.rideStatus === status;
        const dateMatch = inDateRange(row.dateTime, dateFilter, customFrom, customTo);
        const extraMatch = extraFilterMeta.every(({ key }) => {
          const value = extraFilters[key];
          return !value || value === ALL || row[key] === value;
        });
        return driverMatch && statusMatch && dateMatch && extraMatch;
      }),
    [rowsWithVehicle, driver, status, dateFilter, customFrom, customTo, extraFilters, extraFilterMeta]
  );

  if (!config) return <EmptyPage title="Page not found" section="404" />;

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

  const handleDelete = async (orderId) => {
    const ok = await confirmAction("Delete this booking? This cannot be undone.");
    if (!ok) return;

    setDeletingId(orderId);
    deleteTimer.current = window.setTimeout(() => {
      setRows((current) => current.filter((row) => row.orderId !== orderId));
      setDeletingId(null);
    }, 220);
  };

  const handleDownload = async () => {
    const { downloadBookingsPdf } = await import("../utils/downloadPdf.js");
    const columns = config.columns.filter((column) => column.type !== "avatar");

    const result = downloadBookingsPdf({
      title: config.title,
      columns: columns.map((column) => column.label),
      rows: filtered.map((row) => columns.map((column) => row[column.key])),
      fileName: `${type}-bookings.pdf`,
    });

    if (!result.ok) showToast(result.message, "error");
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title={config.title} icon={CarTaxiFront} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        {/* Saare filters aik hi line mein, compact height/width ke saath.
            Har screen par nowrap rehta hai — city to city / freight mein bhi
            per-page ya download neechy nahi jate. */}
        <div className="flex flex-nowrap items-center gap-1.5 sm:gap-2">
          <Dropdown
            value={driver}
            options={[ALL_DRIVER, ...drivers]}
            onChange={changeFilter(setDriver)}
            searchable
            searchPlaceholder="Search Driver"
            variant="filled"
            size="sm"
            icon={<CarFront size={15} />}
            className="min-w-0 flex-1"
            panelClassName="w-[220px]"
          />

          {extraFilterMeta.map(({ key, label, options }) => (
            <Dropdown
              key={key}
              value={extraFilters[key] ?? ALL}
              options={[ALL, ...options()]}
              onChange={changeFilter((value) =>
                setExtraFilters((current) => ({ ...current, [key]: value }))
              )}
              icon={<Car size={15} />}
              size="sm"
              className="min-w-0 flex-1"
              panelClassName="w-[220px]"
              aria-label={label}
            />
          ))}

          <Dropdown
            value={dateFilter}
            options={dateFilterOptions}
            onChange={changeFilter(setDateFilter)}
            icon={<CalendarDays size={15} />}
            size="sm"
            className="min-w-0 flex-1"
          />

          <Dropdown
            value={status}
            options={rideStatusOptions}
            onChange={changeFilter(setStatus)}
            icon={<CarTaxiFront size={15} />}
            size="sm"
            className="min-w-0 flex-1"
          />

          <Dropdown
            value={perPage}
            options={perPageOptions}
            onChange={(value) => changeFilter(setPerPage)(Number(value))}
            size="sm"
            className="w-[66px] flex-none"
          />

          <button
            type="button"
            onClick={handleDownload}
            aria-label="Download PDF"
            title="Download PDF"
            className="grid size-10 flex-none place-items-center rounded-xl bg-brand text-white shadow-md shadow-brand/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark active:scale-95"
          >
            <Download size={17} />
          </button>
        </div>

        {dateFilter === "Custom" && (
          <div className="mt-4 flex animate-fade-in flex-wrap items-center gap-3">
            <input
              type="date"
              value={customFrom}
              onChange={(event) => {
                setCustomFrom(event.target.value);
                setPage(1);
              }}
              className="h-10 rounded-xl border border-line bg-surface px-3 text-[13px] text-ink outline-none transition focus:border-brand"
            />
            <span className="text-[13px] text-ink-muted">to</span>
            <input
              type="date"
              value={customTo}
              onChange={(event) => {
                setCustomTo(event.target.value);
                setPage(1);
              }}
              className="h-10 rounded-xl border border-line bg-surface px-3 text-[13px] text-ink outline-none transition focus:border-brand"
            />
          </div>
        )}

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[960px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {config.columns.map((column) => {
                  const Icon = columnIcons[column.key];
                  return (
                    <th
                      key={column.key}
                      className="whitespace-nowrap bg-table-head px-3 py-3 text-left font-semibold text-ink first:rounded-l-[10px]"
                    >
                      <span className="flex items-center gap-1.5">
                        {Icon && <Icon size={14} className="flex-none text-ink-muted" />}
                        {column.label}
                      </span>
                    </th>
                  );
                })}
                <th className="whitespace-nowrap rounded-r-[10px] bg-table-head px-3 py-3 text-left font-semibold text-ink">
                  <span className="flex items-center gap-1.5">
                    <Settings2 size={14} className="flex-none text-ink-muted" />
                    Action
                  </span>
                </th>
              </tr>
            </thead>

            <tbody>
              {visibleRows.map((row) => (
                <tr
                  key={row.orderId}
                  className={`transition-all duration-300 ${
                    deletingId === row.orderId ? "-translate-x-2 opacity-0" : "hover:bg-hover"
                  }`}
                >
                  {config.columns.map((column) => (
                    <td key={column.key} className="border-b border-line-soft px-3 py-4 align-middle">
                      <Cell column={column} row={row} />
                    </td>
                  ))}

                  <td className="border-b border-line-soft px-3 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/booking-history/${type}/${encodeURIComponent(row.orderId)}`)
                        }
                        aria-label="View booking"
                        className="grid size-9 place-items-center rounded-xl text-ink-soft transition hover:bg-input hover:text-brand active:scale-95"
                      >
                        <Eye size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(row.orderId)}
                        aria-label="Delete booking"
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
                  <td
                    colSpan={config.columns.length + 1}
                    className="px-4 py-12 text-center text-ink-muted"
                  >
                    No bookings found.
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
