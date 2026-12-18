import { showToast } from "../store/toastStore.js";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BadgeCheck,
  Banknote,
  Briefcase,
  Calendar,
  Car,
  CreditCard,
  Gift,
  Mail,
  Nfc,
  Phone,
  Plus,
  Receipt,
  ShieldCheck,
  Sparkles,
  Star,
  User,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useCustomersStore } from "../store/customerStore";
import { api } from "../api/client.js";
import EmptyPage from "./EmptyPage.jsx";
import { formatRs } from "../utils/format.js";

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

const tabs = [
  { id: "details", label: "Details", icon: User },
  { id: "wallet", label: "Wallet", icon: Wallet },
  { id: "loyalty", label: "Loyalty", icon: Gift },
  { id: "bookings", label: "Bookings", icon: Car },
];

const bookingTabs = [
  { id: "cab", label: "Cab" },
  { id: "city-to-city", label: "City to City" },
  { id: "parcel", label: "Courier" },
  { id: "freight", label: "Freight" },
  { id: "rental", label: "Rental" },
];

const InfoBox = ({ icon: Icon, label, value, valueClass = "text-ink" }) => (
  <div className="flex items-center gap-3.5 rounded-xl bg-input p-4 transition-colors duration-200 hover:bg-hover">
    <span className="grid size-10 flex-none place-items-center rounded-lg bg-brand-soft text-brand">
      <Icon size={16} />
    </span>
    <div className="min-w-0">
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
        {label}
      </p>
      <p className={`mt-0.5 truncate text-sm font-semibold ${valueClass}`}>{value}</p>
    </div>
  </div>
);

function AmountModal({ title, label, placeholder, submitLabel, onClose, onSubmit }) {
  const [value, setValue] = useState("");

  const submit = (event) => {
    event.preventDefault();
    const number = Number(value);
    if (!Number.isFinite(number) || number <= 0) return;
    onSubmit(number);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center bg-black/45 p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-[560px] animate-pop overflow-hidden rounded-2xl bg-surface shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h3 className="text-lg font-bold text-ink">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-hover hover:text-ink"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-6 py-6">
          <label className="text-sm font-semibold text-ink" htmlFor="amount">
            {label}
          </label>
          <input
            id="amount"
            type="number"
            min="1"
            autoFocus
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder={placeholder}
            className="mt-2 h-12 w-full rounded-xl border border-line bg-surface px-4 text-sm text-ink outline-none transition focus:border-brand"
          />

          <div className="mt-6 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-xl bg-input px-5 text-sm font-semibold text-ink transition hover:bg-line"
            >
              Close
            </button>
            <button
              type="submit"
              className="h-11 rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
            >
              {submitLabel}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export default function CustomerDetail() {
  const { id } = useParams();
  const {
    customers,
    fetchCustomerDetail,
    topUpWallet,
    addLoyaltyPoints,
    convertPoints,
  } = useCustomersStore();
  const listCustomer = customers.find((item) => item.id === id);

  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(true);
  const [detailError, setDetailError] = useState("");
  const [bookingsData, setBookingsData] = useState({
    loading: true,
    summary: { total_rides: 0, completed_rides: 0, cancelled_rides: 0, total_spent: 0 },
    rides_by_type: { cab: [], "city-to-city": [], parcel: [], freight: [], rental: [] },
  });

  const [activeTab, setActiveTab] = useState("details");
  const [bookingTab, setBookingTab] = useState("cab");
  const [modal, setModal] = useState(null);
  const [convertValue, setConvertValue] = useState("");
  const [convertMessage, setConvertMessage] = useState(null);

  useEffect(() => {
    let alive = true;
    setDetailLoading(true);
    setDetailError("");
    setDetailData(null);

    fetchCustomerDetail(id)
      .then((res) => {
        if (!alive) return;
        setDetailData(res || null);
      })
      .catch((err) => {
        if (!alive) return;
        setDetailError(err.message || "Customer not found");
      })
      .finally(() => {
        if (alive) setDetailLoading(false);
      });

    setBookingsData({
      loading: true,
      summary: { total_rides: 0, completed_rides: 0, cancelled_rides: 0, total_spent: 0 },
      rides_by_type: { cab: [], "city-to-city": [], parcel: [], freight: [], rental: [] },
    });

    api
      .get(`/admin/bookings/customer/${id}`)
      .then((res) => {
        if (!alive) return;
        setBookingsData({
          loading: false,
          summary: res?.summary || { total_rides: 0, completed_rides: 0, cancelled_rides: 0, total_spent: 0 },
          rides_by_type: res?.rides_by_type || {
            cab: [],
            "city-to-city": [],
            parcel: [],
            freight: [],
            rental: [],
          },
        });
      })
      .catch(() => {
        if (!alive) return;
        setBookingsData((prev) => ({ ...prev, loading: false }));
      });

    return () => {
      alive = false;
    };
  }, [id, fetchCustomerDetail]);

  const customer = detailData?.customer || listCustomer;

  const walletSummary = detailData?.wallet_summary || customer?.walletSummary || {};
  const walletTx = detailData?.wallet_transactions ?? customer?.walletTx ?? [];
  const inflow =
    walletSummary.inflow ??
    walletTx.filter((tx) => tx.type === "credit").reduce((sum, tx) => sum + tx.amount, 0);
  const outflow =
    walletSummary.outflow ??
    walletTx.filter((tx) => tx.type === "debit").reduce((sum, tx) => sum + tx.amount, 0);
  const creditCount =
    walletSummary.credit_count ?? walletTx.filter((tx) => tx.type === "credit").length;
  const debitCount =
    walletSummary.debit_count ?? walletTx.filter((tx) => tx.type === "debit").length;
  const walletTxCount = walletSummary.total_transactions ?? walletTx.length;

  const loyaltySummary = detailData?.loyalty_summary || customer?.loyaltySummary || {};
  const loyaltyTx = detailData?.loyalty_transactions ?? customer?.loyaltyTx ?? [];
  const loyaltyRules = detailData?.loyalty_rules || customer?.loyaltyRules || {};
  const earned =
    loyaltySummary.earned ??
    loyaltyTx.filter((tx) => tx.type === "earn").reduce((sum, tx) => sum + tx.points, 0);
  const redeemed =
    loyaltySummary.redeemed ??
    loyaltyTx.filter((tx) => tx.type === "redeem").reduce((sum, tx) => sum + tx.points, 0);
  const earnedCount =
    loyaltySummary.earned_count ?? loyaltyTx.filter((tx) => tx.type === "earn").length;
  const redeemedCount =
    loyaltySummary.redeemed_count ?? loyaltyTx.filter((tx) => tx.type === "redeem").length;
  const loyaltyTxCount = loyaltySummary.total_transactions ?? loyaltyTx.length;

  const customerBookings = bookingsData.rides_by_type?.[bookingTab] || [];
  const customerTotalBookings = bookingsData.summary?.total_rides ?? customer?.rides ?? 0;

  if (!customer && detailLoading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <div className="animate-pulse rounded-2xl bg-surface p-8 text-sm text-ink-muted shadow-sm ring-1 ring-line/70">
          Loading customer details...
        </div>
      </div>
    );
  }

  if (!customer) {
    return <EmptyPage title={detailError || "Customer not found"} section="404" />;
  }

  const handleConvert = async (event) => {
    event.preventDefault();
    const result = await convertPoints(customer.id, convertValue);
    if (result.ok && result.data) {
      setDetailData(result.data);
    }
    setConvertMessage({ ok: result.ok, text: result.message });
    if (result.ok) setConvertValue("");
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-5 flex flex-wrap items-center gap-1.5 text-sm font-semibold text-ink-muted">
        <Link to="/" className="transition hover:text-brand">
          Dashboard
        </Link>
        <span>/</span>
        <Link to="/customers" className="transition hover:text-brand">
          Customers
        </Link>
        <span>/</span>
        <span className="text-brand">Customer Detail</span>
      </div>

      {/* header card */}
      <section className="animate-rise relative overflow-hidden rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-line/70 transition-colors duration-300 sm:p-6">
        <span className="pointer-events-none absolute -right-12 -top-20 size-64 rounded-full bg-brand-soft opacity-70" />

        <div className="relative flex flex-wrap items-center gap-5">
          <span className="relative">
            {customer.image ? (
              <img
                src={customer.image}
                alt={customer.name}
                className="size-20 rounded-full object-cover ring-4 ring-brand/60 sm:size-24"
              />
            ) : (
              <span className="grid size-20 place-items-center rounded-full bg-avatar text-ink-muted ring-4 ring-brand/60 sm:size-24">
                <User size={40} />
              </span>
            )}
            <span
              className={`absolute bottom-1 right-1 size-4 rounded-full border-2 border-surface ${
                customer.active ? "bg-green-text" : "bg-ink-muted"
              }`}
            />
          </span>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-bold text-ink sm:text-2xl">{customer.name}</h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                  customer.active ? "bg-green-bg text-green-text" : "bg-input text-ink-muted"
                }`}
              >
                {customer.active ? "Active" : "Inactive"}
              </span>
            </div>

            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-soft">
              <span className="flex items-center gap-1.5">
                <Mail size={14} /> {customer.email}
              </span>
              <span className="flex items-center gap-1.5">
                <Phone size={14} /> {customer.phone}
              </span>
              <span className="flex items-center gap-1.5">
                <Users size={14} /> {customer.gender}
              </span>
            </p>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 rounded-xl bg-amber-bg px-4 py-2.5">
              <span className="grid size-8 place-items-center rounded-lg bg-white/60 text-amber-text">
                <Wallet size={15} />
              </span>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-amber-text">
                  Wallet
                </p>
                <p className="text-sm font-bold text-amber-text">
                  {formatRs(customer.walletBalance)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-blue-bg px-4 py-2.5">
              <span className="grid size-8 place-items-center rounded-lg bg-white/60 text-blue-text">
                <Car size={15} />
              </span>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-blue-text">
                  Bookings
                </p>
                <p className="text-sm font-bold text-blue-text">{customerTotalBookings}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-violet-bg px-4 py-2.5">
              <span className="grid size-8 place-items-center rounded-lg bg-white/60 text-violet-text">
                <Gift size={15} />
              </span>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-violet-text">
                  Loyalty
                </p>
                <p className="text-sm font-bold text-violet-text">{customer.loyaltyPoints} pts</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setModal("topup")}
              className="flex items-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white shadow-md shadow-brand/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark active:scale-95"
            >
              <Plus size={16} /> Top up wallet
            </button>
          </div>
        </div>
      </section>

      {/* tabs */}
      <div className="mt-6 flex gap-2 overflow-x-auto rounded-xl bg-input p-1.5">
        {tabs.map((tab) => {
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-none items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${
                active
                  ? "bg-brand text-white shadow-md shadow-brand/25"
                  : "text-ink-soft hover:bg-hover hover:text-ink"
              }`}
            >
              <tab.icon size={16} />
              {tab.label}
              {tab.id === "bookings" && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                    active ? "bg-white/25 text-white" : "bg-surface text-ink-soft"
                  }`}
                >
                  {customerTotalBookings}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* details */}
      {activeTab === "details" && (
        <section className="mt-6 animate-fade-in rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-line/70 transition-colors duration-300 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="mt-1.5 size-2.5 flex-none rounded-full bg-brand" />
            <div>
              <h3 className="text-lg font-bold text-ink">Profile Details</h3>
              <p className="mt-0.5 text-sm text-ink-muted">Account metadata and identifiers</p>
            </div>
            <Link
              to={`/customers/${customer.id}/edit`}
              className="ml-auto rounded-xl bg-input px-4 py-2 text-sm font-semibold text-ink transition hover:bg-line"
            >
              Edit profile
            </Link>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <InfoBox icon={Mail} label="Email" value={customer.email || "—"} />
            <InfoBox icon={Phone} label="Phone" value={customer.phone || "—"} />
            <InfoBox icon={Users} label="Gender" value={customer.gender || "—"} />
            <InfoBox icon={Briefcase} label="Login Type" value={customer.loginType || "OTP"} />
            <InfoBox
              icon={ShieldCheck}
              label="Status"
              value={customer.active ? "Active" : "Inactive"}
              valueClass={customer.active ? "text-green-text" : "text-ink-muted"}
            />
            <InfoBox icon={Calendar} label="Member Since" value={formatDateTime(customer.memberSince)} />
            <InfoBox icon={BadgeCheck} label="Referral Code" value={customer.referral_code || "—"} />
            <InfoBox
              icon={Star}
              label="Rating"
              value={customer.rating ? Number(customer.rating).toFixed(2) : "—"}
            />
          </div>
        </section>
      )}

      {/* wallet */}
      {activeTab === "wallet" && (
        <section className="mt-6 animate-fade-in space-y-5">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-ink via-brand-dark to-brand p-6 text-white shadow-lg shadow-brand/20">
            <span className="pointer-events-none absolute -bottom-16 -right-10 size-56 rounded-full bg-white/10" />

            <div className="relative flex items-start justify-between">
              <div className="flex items-center gap-3">
                <span className="grid h-7 w-10 place-items-center rounded-md bg-gradient-to-br from-accent-yellow to-accent-amber text-amber-text">
                  <CreditCard size={16} />
                </span>
                <span className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
                  Wallet
                </span>
              </div>
              <Nfc size={20} className="text-white/70" />
            </div>

            <p className="relative mt-8 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/70">
              Current Balance
            </p>
            <p className="relative mt-1 text-3xl font-extrabold sm:text-4xl">
              {formatRs(customer.walletBalance)}
            </p>

            <p className="relative mt-7 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/70">
              Card Holder
            </p>
            <p className="relative mt-1 text-sm font-bold uppercase tracking-wide">
              {customer.name}
            </p>

            <button
              type="button"
              onClick={() => setModal("topup")}
              className="absolute bottom-6 right-6 flex items-center gap-1.5 rounded-xl bg-surface px-4 py-2.5 text-sm font-semibold text-brand shadow-sm transition hover:-translate-y-0.5 hover:bg-white/90"
            >
              <Plus size={15} /> Top up
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {[
              {
                label: "Inflow",
                value: formatRs(inflow),
                sub: `${creditCount} credits`,
                icon: ArrowDownLeft,
                tone: "bg-green-bg text-green-text",
              },
              {
                label: "Outflow",
                value: formatRs(outflow),
                sub: `${debitCount} debits`,
                icon: ArrowUpRight,
                tone: "bg-red-bg text-red-text",
              },
              {
                label: "Transactions",
                value: String(walletTxCount),
                sub: "Lifetime",
                icon: Receipt,
                tone: "bg-blue-bg text-blue-text",
              },
            ].map((card) => (
              <div
                key={card.label}
                className="flex items-center gap-3.5 rounded-xl border border-line p-4 transition-colors duration-200 hover:bg-hover"
              >
                <span className={`grid size-11 flex-none place-items-center rounded-lg ${card.tone}`}>
                  <card.icon size={18} />
                </span>
                <div>
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                    {card.label}
                  </p>
                  <p className="text-lg font-bold text-ink">{card.value}</p>
                  <p className="text-[12px] text-ink-muted">{card.sub}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-line/70 transition-colors duration-300 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="mt-1.5 size-2.5 flex-none rounded-full bg-brand" />
              <div>
                <h3 className="text-lg font-bold text-ink">Transaction History</h3>
                <p className="mt-0.5 text-sm text-ink-muted">Wallet credits and debits</p>
              </div>
            </div>

            {walletTx.length === 0 ? (
              <div className="mt-6 flex flex-col items-center justify-center gap-2 py-10 text-center">
                <Banknote size={26} className="text-ink-muted" />
                <p className="text-sm text-ink-muted">No wallet transactions</p>
              </div>
            ) : (
              <ul className="mt-4 space-y-2">
                {walletTx.map((tx) => {
                  const isCredit = tx.type === "credit";
                  return (
                    <li
                      key={tx.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-input px-4 py-3 text-sm transition hover:bg-hover"
                    >
                      <span className="flex items-center gap-2.5 font-semibold text-ink">
                        <span
                          className={`grid size-8 place-items-center rounded-lg ${
                            isCredit ? "bg-green-bg text-green-text" : "bg-red-bg text-red-text"
                          }`}
                        >
                          {isCredit ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}
                        </span>
                        {tx.note}
                      </span>
                      <span className="text-ink-muted">{formatDateTime(tx.date)}</span>
                      <span
                        className={`font-bold ${isCredit ? "text-green-text" : "text-red-text"}`}
                      >
                        {isCredit ? "+" : "−"} {formatRs(tx.amount)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* loyalty */}
      {activeTab === "loyalty" && (
        <section className="mt-6 animate-fade-in space-y-5">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-ink via-brand-dark to-brand p-6 text-white shadow-lg shadow-brand/20">
            <span className="pointer-events-none absolute -bottom-20 -right-8 size-60 rounded-full bg-white/10" />
            <Star size={16} className="absolute right-8 top-8 text-white/70" fill="currentColor" />
            <Star size={22} className="absolute right-16 top-12 text-white/60" fill="currentColor" />

            <div className="relative flex items-center gap-4">
              <span className="grid size-12 place-items-center rounded-full bg-white/20">
                <BadgeCheck size={22} />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/80">
                  Available Points
                </p>
                <p className="text-3xl font-extrabold">
                  {customer.loyaltyPoints} <span className="text-sm font-semibold">pts</span>
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { label: "Earned", value: `${earned} pts`, sub: `${earnedCount} awards`, icon: Plus, tone: "bg-green-bg text-green-text" },
              { label: "Redeemed", value: `${redeemed} pts`, sub: `${redeemedCount} redemptions`, icon: Gift, tone: "bg-amber-bg text-amber-text" },
              { label: "Transactions", value: String(loyaltyTxCount), sub: "Lifetime", icon: Sparkles, tone: "bg-violet-bg text-violet-text" },
            ].map((card) => (
              <div
                key={card.label}
                className="flex items-center gap-3.5 rounded-xl border border-line p-4 transition-colors duration-200 hover:bg-hover"
              >
                <span className={`grid size-11 flex-none place-items-center rounded-lg ${card.tone}`}>
                  <card.icon size={18} />
                </span>
                <div>
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                    {card.label}
                  </p>
                  <p className="text-lg font-bold text-ink">{card.value}</p>
                  <p className="text-[12px] text-ink-muted">{card.sub}</p>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleConvert}
            className="rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-line/70 transition-colors duration-300 sm:p-6"
          >
            <div className="flex items-start gap-3">
              <span className="mt-1.5 size-2.5 flex-none rounded-full bg-brand" />
              <div>
                <h3 className="text-lg font-bold text-ink">Points Converter</h3>
                <p className="mt-0.5 text-sm text-ink-muted">
                  Convert loyalty points to wallet balance manually
                </p>
              </div>
            </div>

            <p className="mt-4 rounded-xl bg-input px-4 py-3 text-[13px] leading-relaxed text-ink-soft">
              Minimum <strong className="text-ink">{loyaltyRules.minRedeemable || "—"} points</strong> can be converted.{" "}
              <strong className="text-ink">{loyaltyRules.conversionRate || "—"} points = Rs 1</strong>. Points below the minimum stay in the balance.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <input
                type="number"
                min={loyaltyRules.minRedeemable || 1}
                value={convertValue}
                onChange={(event) => {
                  setConvertValue(event.target.value);
                  setConvertMessage(null);
                }}
                placeholder="Enter points to convert"
                aria-label="Points to convert"
                className="h-12 w-full max-w-[300px] rounded-xl border border-line bg-surface px-4 text-sm text-ink outline-none transition focus:border-brand"
              />

              <button
                type="submit"
                className="h-12 rounded-xl bg-brand px-6 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
              >
                Convert
              </button>

              <span className="text-[13px] text-ink-muted">
                Available: <strong className="text-ink">{customer.loyaltyPoints} pts</strong>
              </span>
            </div>

            {convertMessage && (
              <p
                className={`mt-3 rounded-xl px-4 py-2.5 text-[13px] font-semibold ${
                  convertMessage.ok ? "bg-green-bg text-green-text" : "bg-red-bg text-red-text"
                }`}
              >
                {convertMessage.text}
              </p>
            )}
          </form>

          <div className="rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-line/70 transition-colors duration-300 sm:p-6">
            <div className="flex flex-wrap items-start gap-3">
              <span className="mt-1.5 size-2.5 flex-none rounded-full bg-brand" />
              <div>
                <h3 className="text-lg font-bold text-ink">Loyalty History</h3>
                <p className="mt-0.5 text-sm text-ink-muted">Earned and redeemed credits</p>
              </div>

              <button
                type="button"
                onClick={() => setModal("points")}
                className="ml-auto flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:-translate-y-0.5 hover:bg-brand-dark active:scale-95"
              >
                <Plus size={15} /> Add points
              </button>
            </div>

            <p className="mt-2 rounded-xl bg-input px-4 py-2.5 text-[13px] text-ink-soft">
              Points are credited to the wallet only when you convert them manually above.
            </p>

            {loyaltyTx.length === 0 ? (
              <div className="mt-5 flex flex-col items-center justify-center gap-2 py-10 text-center">
                <BadgeCheck size={26} className="text-ink-muted" />
                <p className="text-sm text-ink-muted">No loyalty transactions</p>
              </div>
            ) : (
              <ul className="mt-4 space-y-2">
                {loyaltyTx.map((tx) => (
                  <li
                    key={tx.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-input px-4 py-3 text-sm transition hover:bg-hover"
                  >
                    <span className="flex items-center gap-2.5 font-semibold text-ink">
                      <span
                        className={`grid size-8 place-items-center rounded-lg ${
                          tx.type === "earn"
                            ? "bg-green-bg text-green-text"
                            : "bg-amber-bg text-amber-text"
                        }`}
                      >
                        {tx.type === "earn" ? <Plus size={15} /> : <Gift size={15} />}
                      </span>
                      {tx.note}
                    </span>
                    <span className="text-ink-muted">{formatDateTime(tx.date)}</span>
                    <span
                      className={`font-bold ${
                        tx.type === "earn" ? "text-green-text" : "text-amber-text"
                      }`}
                    >
                      {tx.type === "earn" ? "+" : "−"} {tx.points} pts
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* bookings */}
      {activeTab === "bookings" && (
        <section className="mt-6 animate-fade-in rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-line/70 transition-colors duration-300 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="mt-1.5 size-2.5 flex-none rounded-full bg-brand" />
            <div>
              <h3 className="text-lg font-bold text-ink">Bookings</h3>
              <p className="mt-0.5 text-sm text-ink-muted">All ride history across services</p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2 rounded-xl bg-input p-1.5">
            {bookingTabs.map((tab) => {
              const active = tab.id === bookingTab;
              const count = bookingsData.rides_by_type?.[tab.id]?.length ?? 0;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setBookingTab(tab.id)}
                  className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-all duration-200 ${
                    active
                      ? "bg-surface text-brand shadow-sm"
                      : "text-ink-soft hover:bg-hover hover:text-ink"
                  }`}
                >
                  {tab.label}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                      active ? "bg-brand-soft text-brand" : "bg-surface text-ink-muted"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {bookingsData.loading ? (
            <div className="mt-8 py-10 text-center text-sm text-ink-muted">Loading bookings...</div>
          ) : customerBookings.length === 0 ? (
            <div className="mt-8 flex flex-col items-center justify-center gap-2 py-10 text-center">
              <Car size={26} className="text-ink-muted" />
              <p className="text-sm text-ink-muted">No {bookingTab === "city-to-city" ? "city to city" : bookingTab} bookings yet</p>
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[700px] border-separate border-spacing-0 text-sm">
                <thead>
                  <tr>
                    {["Booking Id", "Booking Date", "Driver", "Route", "Status", "Total"].map((label) => (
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
                  {customerBookings.map((row) => (
                    <tr key={row.orderId} className="transition hover:bg-hover">
                      <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 font-semibold">
                        <Link
                          to={`/booking-history/${bookingTab}/${encodeURIComponent(row.orderId)}`}
                          className="text-ink transition hover:text-brand hover:underline"
                        >
                          {row.orderId}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink-soft">
                        {formatDateTime(row.date)}
                      </td>
                      <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                        {row.driver || "—"}
                      </td>
                      <td className="max-w-[260px] truncate border-b border-line-soft px-4 py-3 text-ink-soft" title={`${row.pickup} → ${row.dropoff}`}>
                        {row.pickup} → {row.dropoff}
                      </td>
                      <td className="border-b border-line-soft px-4 py-3 text-ink">
                        {row.rideStatus}
                      </td>
                      <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 font-semibold text-ink">
                        {formatRs(row.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {modal === "topup" && (
        <AmountModal
          title="Top Up"
          label="Top up Amount"
          placeholder="Enter Top up Amount"
          submitLabel="Top up"
          onClose={() => setModal(null)}
          onSubmit={async (amount) => {
            const result = await topUpWallet(customer.id, amount);
            if (!result.ok) showToast(result.message, "error");
            else {
              if (result.data) setDetailData(result.data);
              showToast(result.message || "Wallet topped up", "success");
            }
            setActiveTab("wallet");
          }}
        />
      )}

      {modal === "points" && (
        <AmountModal
          title="Add Loyalty Points"
          label="Points"
          placeholder="Enter points"
          submitLabel="Add points"
          onClose={() => setModal(null)}
          onSubmit={async (points) => {
            const result = await addLoyaltyPoints(customer.id, points);
            if (!result.ok) showToast(result.message, "error");
            else {
              if (result.data) setDetailData(result.data);
              showToast(result.message || "Loyalty points added", "success");
            }
            setActiveTab("loyalty");
          }}
        />
      )}
    </div>
  );
}
