import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Ban,
  Building2,
  Calendar,
  Copy,
  Car,
  CheckCircle2,
  Clock,
  CreditCard,
  Flag,
  Mail,
  MapPin,
  Package,
  Phone,
  Route,
  Ruler,
  Scale,
  Square,
  Tag,
  Timer,
  Users,
  Wallet,
} from "lucide-react";
import { showToast } from "../store/toastStore.js";
import { api } from "../api/client.js";
import EmptyPage from "./EmptyPage.jsx";
import { bookingDetailConfig, bookingHistoryConfig as bookingHistory } from "../config/options.js";

const infoIcons = {
  vehicle: Car,
  vehicleCharge: Wallet,
  capacity: Users,
  loaders: Users,
  loaderCharge: Wallet,
  paytype: CreditCard,
  paystatus: CheckCircle2,
  ridetype: Users,
  zone: Building2,
  weight: Scale,
  dimension: Square,
  package: Package,
  hours: Clock,
  distance2: Ruler,
  cargo: Package,
  pickupTime: Timer,
  routeCities: Route,
  travelSlot: Calendar,
  scheduledPickup: Clock,
  seatsInfo: Users,
  pricingSource: Tag,
  tollInfo: Wallet,
};

const heroIcons = { ruler: Ruler, clock: Clock };

const titleCase = (value) =>
  String(value || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatMoney = (value) =>
  value === null || value === undefined || value === "" ? "—" : `Rs ${Number(value).toLocaleString()}`;

const InfoTile = ({ icon: Icon, label, value }) => (
  <div className="flex items-center gap-3 rounded-2xl bg-surface px-4 py-3 ring-1 ring-pink-bg transition-shadow duration-200 hover:shadow-[0_10px_24px_-20px_rgba(212,13,22,0.6)]">
    <span className="grid size-9 flex-none place-items-center rounded-full bg-brand-soft text-brand">
      <Icon size={16} />
    </span>
    <div className="min-w-0">
      <p className="text-[11.5px] font-semibold text-ink-muted">{label}</p>
      <p className="truncate text-[13px] font-bold text-ink">{value}</p>
    </div>
  </div>
);

const SectionTitle = ({ icon: Icon, title }) => (
  <div className="mb-4 flex items-center gap-3">
    <span className="grid size-9 place-items-center rounded-lg bg-brand-soft text-brand">
      <Icon size={16} />
    </span>
    <span className="text-[12.5px] font-bold uppercase tracking-[0.08em] text-brand">
      {title}
    </span>
    <span className="h-px flex-1 bg-line" />
  </div>
);

export default function BookingDetail() {
  const { type, orderId } = useParams();
  const [state, setState] = useState({ loading: true, detail: null, error: "" });

  useEffect(() => {
    let alive = true;
    setState({ loading: true, detail: null, error: "" });
    api
      .get(`/admin/bookings/detail/${encodeURIComponent(orderId)}`)
      .then((detail) => alive && setState({ loading: false, detail, error: "" }))
      .catch((error) => alive && setState({ loading: false, detail: null, error: error.message }));
    return () => {
      alive = false;
    };
  }, [orderId]);

  const config = bookingHistory[type];
  const extra = bookingDetailConfig[type];

  if (!config || !extra) return <EmptyPage title="Booking not found" section="404" />;
  if (state.loading) {
    return (
      <div className="p-6 text-sm text-ink-soft sm:p-8">Loading booking details…</div>
    );
  }
  if (state.error) return <EmptyPage title={state.error} section="404" />;

  const ride = state.detail || {};
  const vertical = ride.vertical || {};
  const passenger = ride.passenger || {};

  const row = {
    orderId: ride.order_id || orderId,
    date: formatDate(ride.created_at),
    startedAt: formatDate(ride.started_at),
    completedAt: formatDate(ride.completed_at),
    rideStatus: titleCase(ride.status) || "—",
    total: formatMoney(ride.agreed_fare ?? ride.passenger_proposed_fare),
    pickup: ride.pickup_address || "—",
    drop: ride.destination_address || "—",
    distance: ride.actual_distance_km
      ? `${ride.actual_distance_km} KM`
      : ride.estimated_distance_km
        ? `${ride.estimated_distance_km} KM`
        : "",
    vehicle: ride.vehicle_type_code ? titleCase(ride.vehicle_type_code) : "—",
    capacity:
      ride.vehicle_capacity !== undefined && ride.vehicle_capacity !== null
        ? `${ride.vehicle_capacity} ${Number(ride.vehicle_capacity) === 1 ? "Seat" : "Seats"}`
        : ride.vehicle_type_code
          ? titleCase(ride.vehicle_type_code)
          : "—",
    vehicleCharge: formatMoney(vertical.vehicle_base_charge),
    loaders: vertical.loaders_count !== undefined && vertical.loaders_count !== null ? String(vertical.loaders_count) : "—",
    loaderCharge: formatMoney(vertical.loaders_charge),
    cargo: vertical.cargo_description || "—",
    rideType: vertical.ride_type ? titleCase(vertical.ride_type) : "—",
    routeCities:
      vertical.origin_city_name && vertical.destination_city_name
        ? `${vertical.origin_city_name} → ${vertical.destination_city_name}`
        : "—",
    travelSlot: vertical.travel_date
      ? `${String(vertical.travel_date).slice(0, 10)}${vertical.departure_time_window ? ` (${vertical.departure_time_window})` : ""}`
      : "—",
    scheduledPickup: ride.scheduled_pickup_at ? formatDate(ride.scheduled_pickup_at) : "Immediate",
    seatsInfo:
      vertical.seats_requested !== undefined && vertical.seats_requested !== null
        ? `${vertical.seats_requested} requested${vertical.seat_reservation_status === "reserved" ? ` (${vertical.seats_remaining ?? 0} left)` : ""}`
        : "—",
    pricingSource: vertical.pricing_source ? titleCase(vertical.pricing_source) : "—",
    tollInfo: vertical.toll_mode
      ? `${titleCase(vertical.toll_mode)} (${formatMoney(vertical.toll_amount ?? 0)})`
      : "—",
    package: vertical.package_id ? "Rental Package" : "—",
    includedHours: vertical.booked_hours !== undefined && vertical.booked_hours !== null ? String(vertical.booked_hours) : "—",
    includedDistance: ride.estimated_distance_km ? `${ride.estimated_distance_km} KM` : "—",
    weight: vertical.weight_tier ? titleCase(vertical.weight_tier) : "—",
    dimension: "—",
    customer: passenger.full_name || "—",
    customerEmail: passenger.email || "—",
    customerPhone: passenger.phone_number || "—",
    paymentStatus: ride.payment_status ? titleCase(ride.payment_status) : "Pending",
    cancelledBy: ride.cancelled_by ? titleCase(ride.cancelled_by) : "—",
    cancelReason: ride.cancellation_reason || "—",
  };

  /* Vehicle, capacity, charges aur times row ke API fields se aate hain. */
  const pickupTime = row.pickup ?? "—";
  const dropTime = row.drop ?? "—";
  const derivedFields = {
    vehicle: row.vehicle ?? "—",
    capacity: row.capacity ?? "—",
    vehicleCharge: row.vehicleCharge ?? "—",
    loaders: row.loaders ?? "—",
    loaderCharge: row.loaderCharge ?? "—",
  };

  const createdOn = row.date;
  const isCancelled = row.rideStatus === "Cancelled";
  const isCompleted = row.rideStatus === "Completed";
  /* Dabbe ki asli value dikhao â sab kuch "Pending" mein collapse nahi (BUG-10). */
  const paymentLabel = row.paymentStatus || "Pending";
  const showDrop = extra.showDrop !== false;

  const InfoIcon =
    type === "parcel" || type === "freight" ? Package : type === "rental" ? Clock : Car;
  const heroTile = extra.heroTile;
  const HeroIcon = heroIcons[heroTile?.icon] || Ruler;

  const infoRows = extra.infoRows.map((item) => ({
    ...item,
    Icon: infoIcons[item.key] || Car,
    display: item.status
      ? paymentLabel
      : item.zone
        ? row.pickup
        : item.key in derivedFields
          ? derivedFields[item.key]
          : item.field
            ? row[item.field]
            : item.value,
    tone: item.status ? "amber" : "red",
  }));

  const copyBookingId = async () => {
    try {
      await navigator.clipboard.writeText(row.orderId);
      showToast("Booking ID copied");
    } catch {
      showToast("Could not copy booking ID", "error");
    }
  };

  const timeline = [
    { label: "Booked", time: row.date, state: "done" },
    {
      label: "Picked Up",
      time: row.startedAt !== "—" ? row.startedAt : extra.pickedUp ? row.date : "Pending",
      state: row.startedAt !== "—" || extra.pickedUp ? "done-warn" : "waiting",
    },
    {
      label: "Completed",
      time: isCompleted ? row.completedAt : "Pending",
      state: isCompleted ? "done" : "waiting",
    },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="text-xl font-bold text-ink">{extra.label}</h2>
        <p className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-ink-muted">
          <Link to="/" className="transition hover:text-brand">
            Dashboard
          </Link>
          <span>/</span>
          <Link to={`/booking-history/${type}`} className="transition hover:text-brand">
            {config.title}
          </Link>
          <span>/</span>
          <span className="text-brand">{extra.label}</span>
        </p>
      </div>

      {/* hero banner */}
      <section className="animate-rise relative overflow-hidden rounded-[26px] bg-hover shadow-[0_16px_40px_-32px_rgba(212,13,22,0.65)] ring-1 ring-orange-bg">
        {/* background art: red blob, glow, skyline */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -right-[10%] -top-[34%] h-[420px] w-[128%] rounded-b-[48%] bg-gradient-to-br from-brand via-pink-text to-accent-rose sm:w-[68%]" />
          <div className="absolute -right-[8%] top-[120px] hidden h-[240px] w-[46%] rounded-tl-[100%] bg-gradient-to-bl from-orange-bg/50 to-transparent sm:block" />
          <div className="absolute right-4 top-2 size-[260px] rounded-full bg-white/20 blur-2xl" />
          <div className="absolute bottom-0 right-0 h-[120px] w-[58%] bg-[radial-gradient(ellipse_at_bottom_right,rgba(255,205,207,0.9),transparent_70%)]" />
          <img
            src="/images/skyline-light.png"
            alt=""
            aria-hidden="true"
            className="absolute -bottom-1 left-0 h-[104px] w-[62%] object-cover object-[center_bottom] opacity-40"
          />
        </div>

        <div className="relative p-5 sm:p-7">
          <div className="grid items-center gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,430px)] lg:gap-8">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/85 px-4 py-1.5 text-[13px] font-bold text-brand shadow-[0_6px_16px_-12px_rgba(212,13,22,0.9)] ring-1 ring-brand-soft">
                <span
                  className={`size-2 rounded-full ${
                    isCancelled ? "bg-brand" : isCompleted ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                />
                Booking {row.rideStatus}
              </span>

              <div className="mt-6 flex items-start gap-3.5">
                <span className="grid size-12 flex-none place-items-center rounded-full bg-brand-soft text-brand">
                  <Calendar size={20} />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-ink-muted">Booking ID</p>
                  <div className="flex items-center gap-2">
                    <h3 className="truncate text-[26px] font-extrabold tracking-tight text-ink sm:text-[30px]"
                    >
                      {row.orderId}
                    </h3>
                    <button
                      type="button"
                      onClick={copyBookingId}
                      aria-label="Copy booking ID"
                      title="Copy booking ID"
                      className="grid size-9 flex-none place-items-center rounded-lg bg-white/80 text-brand ring-1 ring-brand-soft transition hover:bg-surface active:scale-95"
                    >
                      <Copy size={16} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-start gap-3.5 border-t border-orange-bg pt-4">
                <span className="grid size-12 flex-none place-items-center rounded-full bg-brand-soft text-brand">
                  <Wallet size={20} />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-ink-muted">Total Amount</p>
                  <p className="text-[30px] font-extrabold tracking-tight text-brand sm:text-[36px]">
                    {row.total}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-center lg:justify-end">
              <img
                src="/images/sasti-car.png"
                alt="Vehicle"
                className="w-[180px] max-w-full drop-shadow-[0_14px_16px_rgba(120,10,15,0.3)] sm:w-[240px] lg:w-[290px]"
              />
            </div>
          </div>

          <div className="relative mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <InfoTile icon={Calendar} label="Created" value={createdOn} />
            <InfoTile icon={Timer} label="Pickup Time" value={pickupTime} />
            <InfoTile icon={Timer} label="Drop Time" value={dropTime} />
            <InfoTile
              icon={HeroIcon}
              label={heroTile?.label || "Distance"}
              value={heroTile ? row[heroTile.field] || "â" : row.distance || "â"}
            />
          </div>

          <div className="relative mt-5 flex justify-end">
            <Link
              to={`/booking-history/${type}`}
              className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-brand/30 transition hover:bg-brand-dark active:scale-95"
            >
              <ArrowLeft size={17} />
              Back to History
            </Link>
          </div>
        </div>
      </section>

      <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        {/* left column */}
        <div className="space-y-6">
          <div>
            <SectionTitle icon={Route} title="Trip Details" />
            <article className="rounded-2xl bg-surface p-6 shadow-sm ring-1 ring-line/70 transition-colors duration-300">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-xl bg-teal-bg text-teal-text">
                    <Route size={18} />
                  </span>
                  <h3 className="text-lg font-bold text-ink">Trip</h3>
                </div>
                <span className="rounded-full bg-green-bg px-3 py-1 text-xs font-semibold text-green-text">
                  {row.distance || row.package || "â"}
                </span>
              </div>

              <div className="mt-5 space-y-4">
                <div className="flex gap-3.5">
                  <span className="mt-0.5 grid size-7 flex-none place-items-center rounded-full bg-teal-bg text-teal-text">
                    <MapPin size={14} />
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold text-teal-text">Pickup</p>
                    <p className="mt-0.5 text-sm text-ink">{row.pickup}</p>
                  </div>
                </div>

                {showDrop && (
                  <>
                    <div className="ml-3.5 h-5 w-px bg-line" />

                    <div className="flex gap-3.5">
                      <span className="mt-0.5 grid size-7 flex-none place-items-center rounded-full bg-red-bg text-red-text">
                        <MapPin size={14} />
                      </span>
                      <div>
                        <p className="text-[13px] font-semibold text-red-text">Drop</p>
                        <p className="mt-0.5 text-sm text-ink">{row.drop}</p>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </article>
          </div>

          <article className="rounded-2xl bg-surface p-6 shadow-sm ring-1 ring-line/70 transition-colors duration-300">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-blue-bg text-blue-text">
                <InfoIcon size={18} />
              </span>
              <h3 className="text-lg font-bold text-ink">{extra.infoTitle}</h3>
            </div>

            <div className="mt-5 space-y-1">
              {infoRows.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-4 rounded-xl px-1 py-3 transition-colors hover:bg-hover"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`grid size-9 place-items-center rounded-lg ${
                        item.tone === "amber"
                          ? "bg-amber-bg text-amber-text"
                          : "bg-red-bg text-red-text"
                      }`}
                    >
                      <item.Icon size={16} />
                    </span>
                    <span className="text-sm text-ink-soft">{item.label}</span>
                  </div>
                  <span
                    className={`text-right text-sm font-semibold ${
                      item.tone === "amber" ? "text-amber-text" : "text-ink"
                    }`}
                  >
                    {item.display}
                  </span>
                </div>
              ))}
            </div>
          </article>

          <div>
            <SectionTitle icon={Timer} title="Activity" />

            <article className="rounded-2xl bg-surface p-6 shadow-sm ring-1 ring-line/70 transition-colors duration-300">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-violet-bg text-violet-text">
                  <Timer size={18} />
                </span>
                <h3 className="text-lg font-bold text-ink">Trip Timeline</h3>
              </div>

              <ul className="mt-5 space-y-0">
                {timeline.map((step, index) => (
                  <li key={step.label} className="relative flex gap-4 pb-6 last:pb-0">
                    {index !== timeline.length - 1 && (
                      <span className="absolute left-[19px] top-10 h-[calc(100%-2.5rem)] border-l border-dashed border-line" />
                    )}
                    <span
                      className={`grid size-10 flex-none place-items-center rounded-full transition-colors ${
                        step.state === "done"
                          ? "bg-blue-bg text-blue-text"
                          : step.state === "done-warn"
                            ? "bg-amber-bg text-amber-text"
                            : "bg-input text-ink-muted"
                      }`}
                    >
                      {step.state === "done" || step.state === "done-warn" ? (
                        <CheckCircle2 size={18} />
                      ) : index === 1 ? (
                        <Car size={17} />
                      ) : (
                        <Flag size={17} />
                      )}
                    </span>
                    <div className="pt-1">
                      <p className="text-sm font-semibold text-ink">{step.label}</p>
                      <p className="mt-0.5 text-[13px] text-ink-muted">{step.time}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </article>

            {isCancelled && (
              <article className="mt-6 rounded-2xl bg-surface p-6 shadow-sm ring-1 ring-line/70 transition-colors duration-300">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-xl bg-red-bg text-red-text">
                    <Ban size={18} />
                  </span>
                  <h3 className="text-lg font-bold text-ink">Cancellation</h3>
                </div>

                <div className="mt-4 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl px-1 py-3">
                    <div className="flex items-center gap-3">
                      <span className="grid size-9 place-items-center rounded-lg bg-red-bg text-red-text">
                        <Ban size={15} />
                      </span>
                      <span className="text-sm text-ink-soft">Cancelled By</span>
                    </div>
                    <span className="text-sm font-semibold text-ink">{row.cancelledBy}</span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl px-1 py-3">
                    <div className="flex items-center gap-3">
                      <span className="grid size-9 place-items-center rounded-lg bg-red-bg text-red-text">
                        <Tag size={15} />
                      </span>
                      <span className="text-sm text-ink-soft">Reason</span>
                    </div>
                    <span className="text-sm font-semibold text-ink">{row.cancelReason}</span>
                  </div>
                </div>
              </article>
            )}
          </div>
        </div>

        {/* right column */}
        <div className="space-y-6">
          <div>
            <SectionTitle icon={Users} title="People" />

            <article className="rounded-2xl bg-surface p-6 shadow-sm ring-1 ring-line/70 transition-colors duration-300">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-violet-bg text-violet-text">
                  <Users size={18} />
                </span>
                <h3 className="text-lg font-bold text-ink">Customer</h3>
              </div>

              <div className="mt-5 flex items-center gap-4">
                <span className="grid size-16 flex-none place-items-center rounded-full bg-avatar text-ink-muted ring-2 ring-violet-bg">
                  <Users size={26} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-base font-bold text-ink">{row.customer}</p>
                  <p className="mt-1 flex items-center gap-2 truncate text-[13px] text-ink-soft">
                    <Mail size={14} className="flex-none" />
                    {row.customerEmail}
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-[13px] text-ink-soft">
                    <Phone size={14} className="flex-none" />
                    {row.customerPhone}
                  </p>
                </div>
              </div>
            </article>
          </div>

          <div>
            <SectionTitle icon={CreditCard} title="Billing" />

            <article className="rounded-2xl bg-surface p-6 shadow-sm ring-1 ring-line/70 transition-colors duration-300">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-amber-bg text-amber-text">
                  <Wallet size={18} />
                </span>
                <h3 className="text-lg font-bold text-ink">Payment Summary</h3>
              </div>

              <div className="mt-5 flex items-center justify-between gap-4 rounded-xl bg-gradient-to-r from-accent-amber to-accent-gold p-5 text-white shadow-sm">
                <div>
                  <p className="text-[12px] font-semibold text-white/85">Total Amount</p>
                  <p className="mt-1 text-2xl font-extrabold">{row.total}</p>
                </div>
                <span className="grid size-12 place-items-center rounded-full bg-white/25">
                  <Wallet size={22} />
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-line-soft pt-4 text-sm">
                <span className="text-ink-soft">Subtotal</span>
                <span className="font-semibold text-ink">{row.total}</span>
              </div>
            </article>
          </div>
        </div>
      </div>
    </div>
  );
}
