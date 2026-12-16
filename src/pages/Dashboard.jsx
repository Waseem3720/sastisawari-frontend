import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useRemoteList } from "../api/collection.js";
import {
  ArrowRight,
  CalendarCheck,
  CarTaxiFront,
  Coins,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import BookingStatusChart from "../components/BookingStatusChart.jsx";
import DashStatCard from "../components/DashStatCard.jsx";
import LiveRideMap from "../components/LiveRideMap.jsx";
import HeroArtwork from "../components/HeroArtwork.jsx";
import PromoBanner from "../components/PromoBanner.jsx";
import MonthlyEarningsChart from "../components/MonthlyEarningsChart.jsx";
import RecentBookings from "../components/RecentBookings.jsx";
import RecentUsers from "../components/RecentUsers.jsx";

const statIcons = {
  wallet: Wallet,
  coins: Coins,
  car: CarTaxiFront,
  users: Users,
  userRound: UserRound,
  bookings: CalendarCheck,
  drivers: CarTaxiFront,
  customers: Users,
  earnings: Coins,
};
const statDeltas = ["+12%", "+8%", "+10%", "+14%", "+9%"];

const rideTones = {
  blue: { circle: "bg-blue-bg", badge: "bg-blue-bg text-blue-text", text: "text-blue-text" },
  violet: { circle: "bg-violet-bg", badge: "bg-violet-bg text-violet-text", text: "text-violet-text" },
  teal: { circle: "bg-teal-bg", badge: "bg-teal-bg text-teal-text", text: "text-teal-text" },
  orange: { circle: "bg-orange-bg", badge: "bg-orange-bg text-orange-text", text: "text-orange-text" },
  pink: { circle: "bg-pink-bg", badge: "bg-pink-bg text-pink-text", text: "text-pink-text" },
  green: { circle: "bg-green-bg", badge: "bg-green-bg text-green-text", text: "text-green-text" },
  amber: { circle: "bg-amber-bg", badge: "bg-amber-bg text-amber-text", text: "text-amber-text" },
  red: { circle: "bg-red-bg", badge: "bg-red-bg text-red-text", text: "text-red-text" },
};

const RIDE_TYPE_CARDS = [
  { id: "cab", label: "Cab", tone: "blue" },
  { id: "city-to-city", label: "City to City", tone: "violet" },
  { id: "rental", label: "Rental", tone: "green" },
  { id: "parcel", label: "Parcel", tone: "amber" },
  { id: "freight", label: "Freight", tone: "red" },
];

export default function Dashboard() {
  const [overviewStats] = useRemoteList("/admin/dashboard/stats");
  const [rideTypeEarnings] = useRemoteList("/admin/dashboard/ride-types");
  const [monthlyEarnings] = useRemoteList("/admin/dashboard/monthly-earnings");
  const [cabBookings] = useRemoteList("/admin/bookings/cab");
  const [cityBookings] = useRemoteList("/admin/bookings/city-to-city");
  const [parcelBookings] = useRemoteList("/admin/bookings/parcel");
  const [freightBookings] = useRemoteList("/admin/bookings/freight");
  const [rentalBookings] = useRemoteList("/admin/bookings/rental");

  const rideCards = useMemo(() => {
    const list = Array.isArray(rideTypeEarnings) ? rideTypeEarnings : [];
    const byKey = new Map();
    list.forEach((item) => {
      const key = String(item?.service_type || item?.id || "").replace(/_/g, "-").toLowerCase();
      if (key) byKey.set(key, item);
    });
    return RIDE_TYPE_CARDS.map((card) => {
      const item = byKey.get(card.id);
      const rides = Number(item?.rides ?? item?.count ?? 0);
      const completed = Number(item?.completed ?? rides);
      const value = item?.value ?? `Rs ${Number(item?.total ?? 0).toLocaleString()}`;
      return {
        ...card,
        rides,
        completed,
        value,
        label: item?.label || card.label,
        tone: item?.tone || card.tone,
      };
    });
  }, [rideTypeEarnings]);

  const bookingStatus = useMemo(() => {
    const rows = [
      ...cabBookings,
      ...cityBookings,
      ...parcelBookings,
      ...freightBookings,
      ...rentalBookings,
    ];
    const counts = { completed: 0, ongoing: 0, pending: 0, cancelled: 0 };
    rows.forEach((row) => {
      const status = String(row.status || "").toLowerCase();
      if (status === "completed") counts.completed += 1;
      else if (["ongoing", "accepted", "arrived"].includes(status)) counts.ongoing += 1;
      else if (["cancelled", "rejected"].includes(status)) counts.cancelled += 1;
      else counts.pending += 1;
    });
    return {
      title: "Booking Status",
      subtitle: "",
      total: rows.length,
      segments: [
        { id: "completed", label: "Completed", value: counts.completed, color: "#22c55e" },
        { id: "ongoing", label: "Ongoing", value: counts.ongoing, color: "#a855f7" },
        { id: "pending", label: "Pending", value: counts.pending, color: "#f2a020" },
        { id: "cancelled", label: "Cancelled", value: counts.cancelled, color: "#ef4444" },
      ],
    };
  }, [cabBookings, cityBookings, parcelBookings, freightBookings, rentalBookings]);

  return (
    <div className="flex flex-col gap-5 p-4 sm:p-6 lg:p-7">
      {/* hero */}
      <section className="relative min-h-[168px] overflow-hidden rounded-[24px] bg-gradient-to-r from-brand-soft via-brand-soft to-surface px-5 pb-24 pt-6 sm:min-h-[158px] sm:px-7 sm:pb-7 sm:pt-7">
        <HeroArtwork carHeight="h-[92px] sm:h-[124px] lg:h-[134px]" />

        <div className="relative z-10 max-w-full sm:max-w-[46%] sm:min-w-[240px]">
          <h1 className="text-[24px] font-extrabold leading-tight tracking-tight text-ink sm:text-[31px]">
            Welcome back, <span className="text-brand">Admin</span>!
          </h1>
          <p className="mt-2 text-[13px] leading-relaxed text-ink-soft sm:text-[14px]">
            Here&apos;s what&apos;s happening with your SastiSawari platform today.
          </p>
          <span className="mt-4 block h-[3px] w-16 rounded-full bg-brand" />
        </div>
      </section>

      {/* stats */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {overviewStats.map((stat, index) => (
          <DashStatCard
            key={stat.id}
            label={stat.label}
            value={stat.value}
            delta={statDeltas[index] || "+10%"}
            Icon={statIcons[stat.icon] || Wallet}
            to={stat.to}
            delay={index * 70}
          />
        ))}
      </section>

      {/* chart + map */}
      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.95fr)_minmax(0,1fr)]">
        <article className="rounded-[24px] bg-surface shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70">
          <MonthlyEarningsChart data={monthlyEarnings} />
        </article>

        <LiveRideMap />
      </section>

      {/* recent rides + right column */}
      <section className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <RecentBookings
          bookings={{
            cab: cabBookings,
            "city-to-city": cityBookings,
            parcel: parcelBookings,
            freight: freightBookings,
            rental: rentalBookings,
          }}
        />

        <div className="flex flex-col gap-4">
          <article className="relative overflow-hidden rounded-[24px] bg-surface p-5 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70">
            <span className="pointer-events-none absolute -right-14 -top-20 size-56 rounded-full bg-brand/10 blur-2xl" />

            <div className="relative z-10 flex flex-wrap items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-11 flex-none place-items-center rounded-2xl bg-gradient-to-br from-brand to-brand-dark text-white shadow-[0_14px_26px_-16px_rgba(212,13,22,0.9)]">
                  <CalendarCheck size={20} />
                </span>
                <div className="min-w-0">
                  <h3 className="truncate text-[17px] font-extrabold tracking-tight text-ink">
                    {bookingStatus.title}
                  </h3>
                  <p className="mt-0.5 truncate text-[11.5px] text-ink-muted">
                    {bookingStatus.subtitle}
                  </p>
                </div>
              </div>

              <Link
                to="/booking-history/cab"
                className="inline-flex flex-none items-center gap-1 rounded-full border border-brand/25 px-2.5 py-1.5 text-[11px] font-bold text-brand transition hover:border-brand/50 hover:bg-brand-soft"
              >
                View Details
                <ArrowRight size={12} />
              </Link>
            </div>

            <div className="relative z-10">
              <BookingStatusChart segments={bookingStatus.segments} />
            </div>

            <div className="relative z-10 mt-4 flex items-center justify-between gap-2 overflow-hidden rounded-2xl bg-brand-soft px-3 py-2.5">
              <p className="flex flex-wrap items-center gap-1.5 text-[11.5px] font-semibold text-ink">
                <CalendarCheck size={15} className="text-brand" />
                Total Bookings
                <span className="font-bold text-ink">{bookingStatus.total}</span>
              </p>
              <img
                src="/images/sasti-car.png"
                alt=""
                aria-hidden="true"
                className="h-7 w-auto flex-none object-contain"
              />
            </div>
          </article>

          <PromoBanner />
        </div>
      </section>

      {/* earnings by ride type */}
      <section>
        <div className="mb-4 flex items-center gap-3">
          <span className="h-[22px] w-1 flex-none rounded bg-brand" />
          <h2 className="text-xl font-bold tracking-tight text-ink sm:text-[22px]">
            Earnings by Ride Type
          </h2>
        </div>

        <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {rideCards.map((ride, index) => {
            const tone = rideTones[ride.tone] || rideTones.blue;
            return (
              <Link
                key={ride.id}
                to={`/booking-history/${ride.id}`}
                aria-label={`${ride.label} history kholo`}
                style={{ animationDelay: `${index * 70}ms` }}
                className="group relative flex h-full min-h-[168px] animate-rise flex-col overflow-hidden rounded-[20px] bg-surface p-5 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_34px_-24px_rgba(212,13,22,0.35)]"
              >
                <span
                  className={`pointer-events-none absolute -right-10 -top-16 size-44 rounded-full transition-transform duration-500 group-hover:scale-110 ${tone.circle}`}
                />
                <div className="relative z-10 flex items-center justify-between gap-3">
                  <h3 className="text-[16px] font-semibold text-ink">{ride.label}</h3>
                  <span
                    className={`rounded-md px-2.5 py-0.5 text-[12.5px] font-semibold ${tone.badge}`}
                  >
                    {ride.rides}
                  </span>
                </div>
                <p className={`relative z-10 mt-auto pt-8 text-[26px] font-bold tracking-tight ${tone.text}`}>
                  {ride.value}
                </p>
                <p className="relative z-10 mt-1 text-[13px] text-ink-soft">
                  {ride.rides === 0 ? "No rides yet" : `${ride.completed} completed`}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      <section>
        <RecentUsers />
      </section>
    </div>
  );
}
