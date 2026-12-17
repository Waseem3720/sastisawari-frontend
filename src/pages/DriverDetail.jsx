import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BadgeCheck,
  Banknote,
  Calendar,
  Car,
  Check,
  CircleSlash,
  Clock,
  CreditCard,
  ExternalLink,
  FileCheck2,
  FileText,
  Gift,
  Landmark,
  Loader2,
  Mail,
  Package,
  Pencil,
  Phone,
  Plus,
  Receipt,
  ShieldCheck,
  Star,
  Trophy,
  User,
  Users,
  Wallet,
  X,
  ZoomIn,
} from "lucide-react";
import { useDriversStore } from "../store/driverStore";
import { api } from "../api/client.js";
import { showToast } from "../store/toastStore.js";
import EmptyPage from "./EmptyPage.jsx";
import { formatRs } from "../utils/format.js";

const tabs = [
  { id: "details", label: "Details", icon: User },
  { id: "wallet", label: "Wallet", icon: Wallet },
  { id: "withdrawals", label: "Withdrawals", icon: Banknote },
  { id: "subscription", label: "Subscription", icon: CreditCard },
  { id: "documents", label: "Documents", icon: FileText },
  { id: "bank", label: "Bank", icon: Landmark },
  { id: "bookings", label: "Rides", icon: Car },
  { id: "vehicle", label: "Vehicle", icon: Car },
  { id: "incentive", label: "Incentive", icon: Gift },
  { id: "achievements", label: "Achievements", icon: Trophy },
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

const Card = ({ accent = "bg-brand", title, subtitle, action, children }) => (
  <section className="mt-6 animate-fade-in rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-line/70 transition-colors duration-300 sm:p-6">
    <div className="flex flex-wrap items-start gap-3">
      <span className={`mt-1.5 size-2.5 flex-none rounded-full ${accent}`} />
      <div>
        <h3 className="text-lg font-bold text-ink">{title}</h3>
        {subtitle && <p className="mt-0.5 text-sm text-ink-muted">{subtitle}</p>}
      </div>
      {action && <div className="ml-auto">{action}</div>}
    </div>
    {children}
  </section>
);

const StatTile = ({ icon: Icon, label, value, sub, tone }) => (
  <div className="flex items-center gap-3.5 rounded-xl border border-line p-4 transition-colors duration-200 hover:bg-hover">
    <span className={`grid size-11 flex-none place-items-center rounded-lg ${tone}`}>
      <Icon size={18} />
    </span>
    <div>
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
        {label}
      </p>
      <p className="text-lg font-bold text-ink">{value}</p>
      <p className="text-[12px] text-ink-muted">{sub}</p>
    </div>
  </div>
);

const statusTone = (status) => {
  if (status === "Approved" || status === "Active" || status === "Verified") {
    return "bg-green-bg text-green-text";
  }
  if (status === "Pending") return "bg-amber-bg text-amber-text";
  if (status === "Rejected" || status === "Expired") return "bg-red-bg text-red-text";
  return "bg-input text-ink-soft";
};

const DOCUMENT_TYPE_LABELS = {
  cnic_front: "CNIC Front",
  cnic_back: "CNIC Back",
  license_front: "Driving License Front",
  license_back: "Driving License Back",
  registration_front: "Vehicle Registration Front",
  registration_back: "Vehicle Registration Back",
  police_certificate: "Police Clearance Certificate",
  profile_photo: "Profile Photo",
};

function formatDocumentType(docType) {
  const key = String(docType || "").trim().toLowerCase();
  if (DOCUMENT_TYPE_LABELS[key]) return DOCUMENT_TYPE_LABELS[key];
  if (!key) return "Document";
  return key
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function normalizeDocStatus(doc) {
  const raw = String(doc?.status || "").trim().toLowerCase();
  if (raw === "approved" || raw === "verified") return "approved";
  if (raw === "rejected") return "rejected";
  if (raw === "pending") return "pending";
  return doc?.verified ? "approved" : "pending";
}

function docStatusLabel(status) {
  if (status === "approved") return "Approved";
  if (status === "rejected") return "Rejected";
  return "Pending";
}

function isPdfDocumentUrl(url) {
  const raw = String(url || "").trim().toLowerCase();
  if (!raw) return false;
  const pathOnly = raw.split("?")[0];
  return pathOnly.endsWith(".pdf") || raw.includes("/raw/upload/");
}

function formatDocumentDate(value) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function DocumentPreviewTile({ url, label, isPdf, onPreview }) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [url]);

  if (!url) {
    return (
      <div className="flex h-44 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-surface text-ink-muted">
        <FileText size={26} />
        <span className="text-xs font-medium">No file URL recorded</span>
      </div>
    );
  }

  if (isPdf) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-44 w-full flex-col items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-center transition hover:border-brand hover:bg-hover"
      >
        <span className="grid size-12 place-items-center rounded-xl bg-brand-soft text-brand">
          <FileText size={24} />
        </span>
        <span className="text-xs font-bold uppercase tracking-wide text-ink">PDF Document</span>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand">
          Open PDF <ExternalLink size={13} />
        </span>
      </a>
    );
  }

  if (imgFailed) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-44 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-surface px-4 text-center transition hover:border-brand"
      >
        <FileText size={24} className="text-ink-muted" />
        <span className="text-xs font-semibold text-ink-soft">Preview unavailable</span>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand">
          Open file <ExternalLink size={13} />
        </span>
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={onPreview}
      className="group relative block h-44 w-full overflow-hidden rounded-xl border border-line bg-surface text-left"
    >
      <img
        src={url}
        alt={label}
        onError={() => setImgFailed(true)}
        className="h-full w-full object-cover transition duration-200 group-hover:scale-[1.03]"
      />
      <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-lg bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white">
        <ZoomIn size={13} /> Preview
      </span>
    </button>
  );
}

function DocumentRejectModal({ doc, onClose, onConfirm, busy }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  const submit = (event) => {
    event.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed) {
      setError("Please enter a rejection reason.");
      return;
    }
    onConfirm(trimmed);
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center bg-black/45 p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-[480px] animate-pop overflow-hidden rounded-2xl bg-surface shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h3 className="text-lg font-bold text-ink">
            Reject {formatDocumentType(doc?.document_type)}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-hover hover:text-ink"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-6 py-5">
          <label className="block text-sm font-semibold text-ink" htmlFor="doc-reject-reason">
            Rejection Reason *
          </label>
          <textarea
            id="doc-reject-reason"
            rows={3}
            autoFocus
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              if (error) setError("");
            }}
            placeholder="e.g. Photo is blurry or CNIC expiry date is unreadable"
            className="mt-2 w-full rounded-xl border border-line bg-input px-4 py-3 text-sm text-ink outline-none transition focus:border-brand"
          />
          {error && (
            <p className="mt-2 text-xs font-semibold text-red-text">{error}</p>
          )}

          <div className="mt-5 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="h-10 rounded-xl bg-input px-4 text-sm font-semibold text-ink transition hover:bg-line"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="h-10 rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark disabled:opacity-60"
            >
              {busy ? "Rejecting…" : "Reject Document"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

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
        className="w-full max-w-[520px] animate-pop overflow-hidden rounded-2xl bg-surface shadow-2xl"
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
          <label className="text-sm font-semibold text-ink" htmlFor="driver-amount">
            {label}
          </label>
          <input
            id="driver-amount"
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

function VehicleModal({ vehicle, onClose, onSave }) {
  const [form, setForm] = useState({
    license_plate: vehicle.plate ?? "",
    color: vehicle.color ?? "",
    model_year: vehicle.year ?? "",
  });
  const [error, setError] = useState("");

  const readOnly = [
    { label: "Brand", value: vehicle.brand },
    { label: "Model", value: vehicle.model },
    { label: "Vehicle Type", value: vehicle.type },
  ];

  const fields = [
    { key: "license_plate", label: "Plate Number", placeholder: "e.g. ABC-1234" },
    { key: "color", label: "Color", placeholder: "e.g. White" },
    { key: "model_year", label: "Model Year", placeholder: "e.g. 2021" },
  ];

  const submit = (event) => {
    event.preventDefault();
    setError("");

    const plate = form.license_plate.trim();
    if (!plate) return setError("Plate number is required.");
    if (plate.length > 20) return setError("Plate number cannot be longer than 20 characters.");

    let year = null;
    if (String(form.model_year).trim() !== "") {
      year = Number(form.model_year);
      if (!Number.isInteger(year) || year < 1900 || year > 2100) {
        return setError("Model year must be a year between 1900 and 2100.");
      }
    }

    const color = form.color.trim();
    if (color.length > 30) return setError("Color cannot be longer than 30 characters.");

    onSave({ license_plate: plate, color: color || null, model_year: year });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center bg-black/45 p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-[560px] animate-pop overflow-hidden rounded-2xl bg-surface shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h3 className="text-lg font-bold text-ink">Edit Vehicle</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-hover hover:text-ink"
          >
            <X size={20} />
          </button>
        </div>

        <div className="grid gap-4 px-6 py-6 sm:grid-cols-2">
          {readOnly.map((field) => (
            <label key={field.label} className="block">
              <span className="text-[13px] font-semibold text-ink">{field.label}</span>
              <input
                type="text"
                value={field.value || "—"}
                readOnly
                disabled
                className="mt-1.5 h-12 w-full cursor-not-allowed rounded-xl border border-line bg-input px-4 text-sm text-ink-muted outline-none"
              />
            </label>
          ))}

          {fields.map((field) => (
            <label key={field.key} className="block">
              <span className="text-[13px] font-semibold text-ink">{field.label}</span>
              <input
                type="text"
                value={form[field.key]}
                placeholder={field.placeholder}
                onChange={(event) => setForm({ ...form, [field.key]: event.target.value })}
                className="mt-1.5 h-12 w-full rounded-xl border border-line bg-surface px-4 text-sm text-ink outline-none transition focus:border-brand"
              />
            </label>
          ))}

          {error && (
            <p className="rounded-xl bg-red-bg px-4 py-2.5 text-[13px] font-semibold text-red-text sm:col-span-2">
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-line px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl bg-input px-5 text-sm font-semibold text-ink transition hover:bg-line"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="h-11 rounded-xl bg-brand px-6 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
          >
            Save
          </button>
        </div>
      </form>
    </div>
  );
}

function StatRing({ icon: Icon, value, label, progress, ring, text }) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.min(Math.max(progress, 0), 1));

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative grid size-[92px] place-items-center">
        <svg viewBox="0 0 80 80" className="absolute inset-0 size-full -rotate-90">
          <circle cx="40" cy="40" r={radius} fill="none" strokeWidth="4" className="stroke-line" />
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className={`${ring} transition-[stroke-dashoffset] duration-700`}
          />
        </svg>
        <div className="relative text-center">
          <Icon size={13} className={`mx-auto ${text}`} />
          <p className="text-[13px] font-bold text-ink">{value}</p>
        </div>
      </div>
      <p className="text-[12px] font-medium text-ink-muted">{label}</p>
    </div>
  );
}

export default function DriverDetail() {
  const { id } = useParams();
  const { drivers, topUpDriverWallet, updateDriverVehicle } = useDriversStore();
  const storeDriver = drivers.find((item) => item.id === id);

  const [activeTab, setActiveTab] = useState("details");
  const [bookingTab, setBookingTab] = useState("cab");
  const [modal, setModal] = useState(null);
  const [detailDriver, setDetailDriver] = useState(null);
  const [vehicleRow, setVehicleRow] = useState(null);
  const [vehicleLoading, setVehicleLoading] = useState(true);
  const [documentRows, setDocumentRows] = useState([]);
  const [documentsLoading, setDocumentsLoading] = useState(true);
  const [documentsError, setDocumentsError] = useState("");
  const [previewDoc, setPreviewDoc] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [verifyingDocId, setVerifyingDocId] = useState(null);
  const [verifyingBank, setVerifyingBank] = useState(false);
  const [driverBookings, setDriverBookings] = useState(null);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  /* GET /admin/drivers/:id — hydrate vehicle, KYC documents, wallet ledger, subscriptions, and driver detail. */
  useEffect(() => {
    let alive = true;
    setVehicleLoading(true);
    setDocumentsLoading(true);
    setDocumentsError("");

    api
      .get(`/admin/drivers/${id}`)
      .then((response) => {
        if (!alive) return;
        const rows = Array.isArray(response?.vehicles) ? response.vehicles : [];
        const active = rows.find((row) => row.is_active_vehicle) ?? rows[0] ?? null;
        setVehicleRow(active);
        setDocumentRows(Array.isArray(response?.documents) ? response.documents : []);
        if (response?.driver) {
          const d = response.driver;
          const statusStr = String(d.approval_status || "pending");
          const rawGender = String(d.gender_formatted || d.gender || "").trim();
          const formattedGender = rawGender
            ? rawGender.charAt(0).toUpperCase() + rawGender.slice(1)
            : "—";
          const sub = response?.subscription ?? d.subscription ?? {
            status: "Inactive",
            planName: "—",
            start: null,
            end: null,
            amount: 0,
            paymentMethod: "—",
          };
          const subHistory = Array.isArray(response?.subscription_history)
            ? response.subscription_history
            : [];
          const walletSummary = response?.wallet_summary ?? null;
          const walletTransactions = Array.isArray(response?.wallet_transactions)
            ? response.wallet_transactions
            : [];
          const withdrawalSummary = response?.withdrawal_summary ?? null;
          const withdrawalsList = Array.isArray(response?.withdrawals)
            ? response.withdrawals
            : [];
          const bankDetail = response?.bank ?? d.bank ?? null;
          const incentiveSummary = response?.incentive_summary ?? null;
          const incentiveDistributions = Array.isArray(response?.incentive_distributions)
            ? response.incentive_distributions
            : [];
          const referralStats = response?.referral_stats ?? null;
          const referralUplines = Array.isArray(response?.referral_uplines)
            ? response.referral_uplines
            : [];
          const achievementsData = response?.achievements ?? d.achievements ?? null;
          setDetailDriver({
            ...d,
            name: d.full_name || "Unnamed Driver",
            phone: d.phone_number || "—",
            email: d.email || "—",
            image: d.avatar_url || "",
            gender: formattedGender,
            online: Boolean(d.is_online),
            verified: Boolean(d.is_driver_verified),
            active: d.user_status ? d.user_status === "active" : Boolean(d.active),
            status: statusStr.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
            rating: Number(d.rating_avg || 0),
            rides: d.total_trips_completed || 0,
            earnings: 0,
            walletBalance: Number(walletSummary?.balance ?? d.wallet_balance ?? 0),
            walletSummary,
            walletTx: walletTransactions,
            withdrawalSummary,
            withdrawals: withdrawalsList,
            bank: bankDetail,
            incentiveSummary,
            incentiveDistributions,
            referralStats,
            referralUplines,
            achievements: achievementsData,
            memberSince: d.created_at,
            loginType: d.login_type || "OTP",
            subscription: sub,
            subscriptionHistory: subHistory,
          });
        }
      })
      .catch((err) => {
        if (!alive) return;
        setVehicleRow(null);
        setDocumentRows([]);
        setDocumentsError(err?.message || "Failed to load driver details.");
      })
      .finally(() => {
        if (alive) {
          setVehicleLoading(false);
          setDocumentsLoading(false);
        }
      });

    return () => {
      alive = false;
    };
  }, [id, refreshTick]);

  const driver = useMemo(
    () => (detailDriver ? { ...(storeDriver ?? {}), ...detailDriver } : storeDriver),
    [storeDriver, detailDriver]
  );

  const driverUserId = driver?.user_id || null;

  useEffect(() => {
    if (!driverUserId) return undefined;
    let alive = true;
    setBookingsLoading(true);
    api
      .get(`/admin/bookings/driver/${driverUserId}`)
      .then((res) => {
        if (!alive) return;
        setDriverBookings(res || null);
        const s = res?.summary;
        if (s) {
          const totalR = Number(s.total_rides || 0);
          const completedR = Number(s.completed_rides || 0);
          const cancelledR = Number(s.cancelled_rides || 0);
          const totalE = Number(s.total_earnings || 0);
          const cancelPct = totalR > 0 ? Number(((cancelledR / totalR) * 100).toFixed(2)) : 0;
          api
            .get(`/admin/drivers/${id}/achievements?rides=${completedR}&earnings=${totalE}&cancel_rate=${cancelPct}`)
            .then((ach) => {
              if (!alive || !ach) return;
              setDetailDriver((current) => (current ? { ...current, achievements: ach } : current));
            })
            .catch(() => {});
        }
      })
      .catch(() => {
        if (!alive) return;
        setDriverBookings(null);
      })
      .finally(() => {
        if (alive) setBookingsLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [driverUserId, refreshTick]);

  const driverRides = useMemo(() => {
    const empty = { cab: [], "city-to-city": [], parcel: [], freight: [], rental: [] };
    const byType = driverBookings?.rides_by_type;
    if (!byType) return empty;
    return {
      cab: Array.isArray(byType.cab) ? byType.cab : [],
      "city-to-city": Array.isArray(byType["city-to-city"]) ? byType["city-to-city"] : [],
      parcel: Array.isArray(byType.parcel) ? byType.parcel : [],
      freight: Array.isArray(byType.freight) ? byType.freight : [],
      rental: Array.isArray(byType.rental) ? byType.rental : [],
    };
  }, [driverBookings]);

  const incentiveSummary = driver?.incentiveSummary ?? {
    total_earned: 0,
    qualified_count: 0,
    withheld_count: 0,
    total_distributions: 0,
    by_level: [],
  };
  const incentiveDistributions = Array.isArray(driver?.incentiveDistributions)
    ? driver.incentiveDistributions
    : [];
  const referralStats = driver?.referralStats ?? {
    direct_referrals_count: 0,
    total_downlines_count: 0,
    uplines_count: 0,
  };
  const referralUplines = Array.isArray(driver?.referralUplines)
    ? driver.referralUplines
    : [];

  if (!driver && documentsLoading) {
    return (
      <div className="flex items-center justify-center gap-2 p-12 text-sm text-ink-muted">
        <Loader2 size={18} className="animate-spin" /> Loading driver details…
      </div>
    );
  }
  if (!driver) return <EmptyPage title="Driver not found" section="404" />;

  const walletTx = driver.walletTx ?? [];
  const walletSummary = driver.walletSummary ?? null;
  const creditCount = walletSummary
    ? Number(walletSummary.credit_count ?? 0)
    : walletTx.filter((tx) => tx.type === "credit").length;
  const debitCount = walletSummary
    ? Number(walletSummary.debit_count ?? 0)
    : walletTx.filter((tx) => tx.type === "debit").length;
  const inflow = walletSummary
    ? Number(walletSummary.inflow ?? 0)
    : walletTx
        .filter((tx) => tx.type === "credit")
        .reduce((sum, tx) => sum + tx.amount, 0);
  const outflow = walletSummary
    ? Number(walletSummary.outflow ?? 0)
    : walletTx
        .filter((tx) => tx.type === "debit")
        .reduce((sum, tx) => sum + tx.amount, 0);
  const totalTxCount = walletSummary
    ? Number(walletSummary.total_transactions ?? walletTx.length)
    : walletTx.length;

  const withdrawals = driver.withdrawals ?? [];
  const withdrawalSummary = driver.withdrawalSummary ?? null;
  const withdrawalTotal = withdrawalSummary
    ? Number(withdrawalSummary.total_amount ?? 0)
    : withdrawals.reduce((sum, item) => sum + item.amount, 0);
  const approvedTotal = withdrawalSummary
    ? Number(withdrawalSummary.approved_amount ?? 0)
    : withdrawals
        .filter((item) => item.status === "Approved")
        .reduce((sum, item) => sum + item.amount, 0);
  const pendingTotal = withdrawalSummary
    ? Number(withdrawalSummary.pending_amount ?? 0)
    : withdrawals
        .filter((item) => item.status === "Pending")
        .reduce((sum, item) => sum + item.amount, 0);
  const totalWithdrawalCount = withdrawalSummary
    ? Number(withdrawalSummary.total_count ?? withdrawals.length)
    : withdrawals.length;
  const pendingCount = withdrawalSummary
    ? Number(withdrawalSummary.pending_count ?? 0)
    : withdrawals.filter((item) => item.status === "Pending").length;
  const approvedCount = withdrawalSummary
    ? Number(withdrawalSummary.approved_count ?? 0)
    : withdrawals.filter((item) => item.status === "Approved").length;
  const rejectedCount = withdrawalSummary
    ? Number(withdrawalSummary.rejected_count ?? 0)
    : withdrawals.filter((item) => item.status === "Rejected").length;

  const documents = documentRows;
  const approvedDocs = documents.filter((doc) => normalizeDocStatus(doc) === "approved").length;
  const pendingDocs = documents.filter((doc) => normalizeDocStatus(doc) === "pending").length;
  const rejectedDocs = documents.filter((doc) => normalizeDocStatus(doc) === "rejected").length;

  const verifySingleDocument = async (doc, status, rejectionReason = "") => {
    if (!doc?.id) return;
    setVerifyingDocId(doc.id);
    try {
      const updated = await api.post(`/admin/drivers/${id}/documents/${doc.id}/verify`, {
        status,
        ...(status === "rejected" ? { rejection_reason: rejectionReason } : {}),
      });
      if (updated) {
        setDocumentRows((current) =>
          current.map((row) => (row.id === doc.id ? { ...row, ...updated } : row))
        );
      }
      showToast(
        status === "approved"
          ? `${formatDocumentType(doc.document_type)} approved`
          : `${formatDocumentType(doc.document_type)} rejected`
      );
      setRejectTarget(null);
    } catch (err) {
      showToast(err?.message || "Failed to update document status", "error");
    } finally {
      setVerifyingDocId(null);
    }
  };

  const toggleBankVerification = async (nextVerified) => {
    setVerifyingBank(true);
    try {
      const res = await api.post(`/admin/drivers/${id}/bank/verify`, { verified: nextVerified });
      if (res?.bank) {
        setDetailDriver((current) => (current ? { ...current, bank: res.bank } : current));
      }
      showToast(nextVerified ? "Bank account verified" : "Bank account marked unverified");
    } catch (err) {
      showToast(err?.message || "Failed to update bank verification", "error");
    } finally {
      setVerifyingBank(false);
    }
  };

  const bookingSummary = driverBookings?.summary ?? null;
  const failedRides = bookingSummary
    ? Number(bookingSummary.cancelled_rides ?? 0)
    : Object.values(driverRides)
        .flat()
        .filter((row) => /cancelled|rejected/i.test(String(row.rideStatus || ""))).length;
  const totalRides = bookingSummary
    ? Number(bookingSummary.total_rides ?? 0)
    : Object.values(driverRides).flat().length;
  const cancelledPercent = totalRides ? (failedRides / totalRides) * 100 : 0;
  const displayEarnings = bookingSummary
    ? Number(bookingSummary.total_earnings ?? 0)
    : Number(driver.earnings ?? 0);
  const displayRidesCount = bookingSummary
    ? Number(bookingSummary.completed_rides ?? driver.rides ?? 0)
    : Number(driver.rides ?? 0);

  const subscription = driver.subscription ?? {
    status: "Inactive",
    planName: "—",
    start: null,
    end: null,
    amount: 0,
    paymentMethod: "—",
  };
  const subscriptionHistory =
    Array.isArray(driver.subscriptionHistory) && driver.subscriptionHistory.length > 0
      ? driver.subscriptionHistory
      : subscription.planName && subscription.planName !== "—"
        ? [subscription]
        : [];
  const activePlan = subscription.status === "Active";
  const vehicle = {
    brand: vehicleRow?.brand_name ?? "",
    model: vehicleRow?.model_name ?? "",
    type: vehicleRow?.vehicle_type_title ?? "",
    typeCode: vehicleRow?.vehicle_type_code ?? "",
    plate: vehicleRow?.license_plate ?? "",
    color: vehicleRow?.color ?? "",
    year: vehicleRow?.model_year ?? "",
    hasVehicle: Boolean(vehicleRow),
  };
  const bank = driver.bank ?? {};
  const achievements = {
    systemEnabled: true,
    badgesEarned: 0,
    badgesTotal: 0,
    earnedBadges: [],
    ...(driver.achievements ?? {}),
  };
  const earnedBadges = Array.isArray(achievements.earnedBadges) ? achievements.earnedBadges : [];

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-5 flex flex-wrap items-center gap-1.5 text-sm font-semibold text-ink-muted">
        <Link to="/" className="transition hover:text-brand">
          Dashboard
        </Link>
        <span>/</span>
        <Link to="/drivers/all" className="transition hover:text-brand">
          All Drivers
        </Link>
        <span>/</span>
        <span className="text-brand">Driver Detail</span>
      </div>

      {/* header */}
      <section className="animate-rise relative overflow-hidden rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-line/70 transition-colors duration-300 sm:p-6">
        <span className="pointer-events-none absolute -right-12 -top-20 size-64 rounded-full bg-brand-soft opacity-70" />

        <div className="relative flex flex-wrap items-center gap-5">
          <span className="relative">
            {driver.image ? (
              <img
                src={driver.image}
                alt={driver.name}
                className="size-20 rounded-full object-cover ring-4 ring-brand/60 sm:size-24"
              />
            ) : (
              <span className="grid size-20 place-items-center rounded-full bg-avatar text-ink-muted ring-4 ring-brand/60 sm:size-24">
                <User size={40} />
              </span>
            )}
            <span
              className={`absolute bottom-1 right-1 size-4 rounded-full border-2 border-surface ${
                driver.online ? "bg-green-text" : "bg-ink-muted"
              }`}
            />
          </span>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-bold text-ink sm:text-2xl">{driver.name}</h2>
              {driver.verified && <BadgeCheck size={20} className="text-brand" />}
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1.5 rounded-full bg-input px-3 py-1 text-[12px] font-semibold text-ink-soft">
                <span
                  className={`size-1.5 rounded-full ${driver.online ? "bg-green-text" : "bg-ink-muted"}`}
                />
                {driver.online ? "Online" : "Offline"}
              </span>
              <span className="flex items-center gap-1.5 rounded-full bg-input px-3 py-1 text-[12px] font-semibold text-ink-soft">
                <Car size={12} /> {vehicle.hasVehicle ? vehicle.plate : "No vehicle"}
              </span>
            </div>

            <p className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-soft">
              <span className="flex items-center gap-1.5">
                <Mail size={14} /> {driver.email}
              </span>
              <span className="flex items-center gap-1.5">
                <Phone size={14} /> {driver.phone}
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
                  {formatRs(driver.walletBalance)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-green-bg px-4 py-2.5">
              <span className="grid size-8 place-items-center rounded-lg bg-white/60 text-green-text">
                <Banknote size={15} />
              </span>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-green-text">
                  Earnings
                </p>
                <p className="text-sm font-bold text-green-text">{formatRs(displayEarnings)}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-blue-bg px-4 py-2.5">
              <span className="grid size-8 place-items-center rounded-lg bg-white/60 text-blue-text">
                <Car size={15} />
              </span>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-blue-text">
                  Rides
                </p>
                <p className="text-sm font-bold text-blue-text">{displayRidesCount}</p>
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
      <div className="mt-6 flex flex-wrap gap-2 rounded-xl bg-input p-1.5">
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
            </button>
          );
        })}
      </div>

      {/* details */}
      {activeTab === "details" && (
        <Card accent="bg-brand" title="Profile Details" subtitle="Account metadata and identifiers">
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <InfoBox icon={Mail} label="Email" value={driver.email} />
            <InfoBox icon={Phone} label="Phone" value={driver.phone} />
            <InfoBox icon={Users} label="Gender" value={driver.gender || "—"} />
            <InfoBox icon={LoginIcon} label="Login Type" value={driver.loginType || "OTP"} />
            <InfoBox
              icon={Clock}
              label="Online"
              value={driver.online ? "Online" : "Offline"}
              valueClass={driver.online ? "text-green-text" : "text-ink-muted"}
            />
            <InfoBox
              icon={BadgeCheck}
              label="Verified"
              value={driver.verified ? "Yes" : "No"}
              valueClass={driver.verified ? "text-green-text" : "text-red-text"}
            />
            <InfoBox
              icon={ShieldCheck}
              label="Active"
              value={driver.active ? "Yes" : "No"}
              valueClass={driver.active ? "text-green-text" : "text-red-text"}
            />
            <InfoBox icon={CreditCard} label="Status" value={driver.status} />
            <InfoBox icon={Star} label="Rating" value={driver.rating.toFixed(1)} />
            <InfoBox icon={Gift} label="Subscription Plan" value={subscription.planName || "—"} />
            <InfoBox icon={Calendar} label="Member Since" value={driver.memberSince} />
          </div>
        </Card>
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
                  Driver Wallet
                </span>
              </div>
              <Wallet size={20} className="text-white/70" />
            </div>

            <p className="relative mt-8 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/70">
              Current Balance
            </p>
            <p className="relative mt-1 text-3xl font-extrabold sm:text-4xl">
              {formatRs(driver.walletBalance)}
            </p>

            <p className="relative mt-7 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/70">
              Account Holder
            </p>
            <p className="relative mt-1 text-sm font-bold uppercase tracking-wide">{driver.name}</p>

            <button
              type="button"
              onClick={() => setModal("topup")}
              className="absolute bottom-6 right-6 flex items-center gap-1.5 rounded-xl bg-surface px-4 py-2.5 text-sm font-semibold text-brand shadow-sm transition hover:-translate-y-0.5 hover:bg-white/90"
            >
              <Plus size={15} /> Add money
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <StatTile
              icon={ArrowDownLeft}
              label="Inflow"
              value={formatRs(inflow)}
              sub={`${creditCount} credits`}
              tone="bg-green-bg text-green-text"
            />
            <StatTile
              icon={ArrowUpRight}
              label="Outflow"
              value={formatRs(outflow)}
              sub={`${debitCount} debits`}
              tone="bg-red-bg text-red-text"
            />
            <StatTile
              icon={Receipt}
              label="Transactions"
              value={String(totalTxCount)}
              sub="Lifetime"
              tone="bg-blue-bg text-blue-text"
            />
          </div>

          <Card
            accent="bg-green-text"
            title="Transaction History"
            subtitle="Wallet credits and debits"
            action={
              <button
                type="button"
                onClick={() => setModal("topup")}
                className="flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:-translate-y-0.5 hover:bg-brand-dark active:scale-95"
              >
                <Plus size={15} /> Add money
              </button>
            }
          >
            {walletTx.length === 0 ? (
              <div className="mt-6 flex flex-col items-center justify-center gap-2 py-10 text-center">
                <Banknote size={26} className="text-ink-muted" />
                <p className="text-sm text-ink-muted">No wallet transactions yet</p>
              </div>
            ) : (
              <ul className="mt-4 space-y-2">
                {walletTx.map((tx) => (
                  <li
                    key={tx.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-input px-4 py-3 text-sm transition hover:bg-hover"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`grid size-8 flex-none place-items-center rounded-lg ${
                          tx.type === "credit"
                            ? "bg-green-bg text-green-text"
                            : "bg-red-bg text-red-text"
                        }`}
                      >
                        {tx.type === "credit" ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink">{tx.note}</p>
                        {tx.category && (
                          <p className="text-[11.5px] text-ink-muted">
                            {formatDocumentType(tx.category)}
                            {tx.balanceAfter !== undefined && tx.balanceAfter !== null
                              ? ` · Bal: ${formatRs(tx.balanceAfter)}`
                              : ""}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="text-xs text-ink-muted">{formatDocumentDate(tx.date)}</span>
                    <span
                      className={`font-bold ${
                        tx.type === "credit" ? "text-green-text" : "text-red-text"
                      }`}
                    >
                      {tx.type === "credit" ? "+" : "−"} {formatRs(tx.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>
      )}

      {/* withdrawals */}
      {activeTab === "withdrawals" && (
        <Card accent="bg-amber-text" title="Withdrawals" subtitle="Payout requests history">
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <StatTile
              icon={Banknote}
              label="Total Requested"
              value={formatRs(withdrawalTotal)}
              sub={`${totalWithdrawalCount} requests`}
              tone="bg-blue-bg text-blue-text"
            />
            <StatTile
              icon={Check}
              label="Approved"
              value={formatRs(approvedTotal)}
              sub={`${approvedCount} approved`}
              tone="bg-green-bg text-green-text"
            />
            <StatTile
              icon={Clock}
              label="Pending"
              value={formatRs(pendingTotal)}
              sub={`${pendingCount} pending · ${rejectedCount} rejected`}
              tone="bg-amber-bg text-amber-text"
            />
          </div>

          {withdrawals.length === 0 ? (
            <div className="mt-6 flex flex-col items-center justify-center gap-2 py-10 text-center">
              <Banknote size={26} className="text-ink-muted" />
              <p className="text-sm text-ink-muted">No withdrawals</p>
            </div>
          ) : (
            <ul className="mt-5 space-y-2">
              {withdrawals.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-input px-4 py-3 text-sm transition hover:bg-hover"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="grid size-8 flex-none place-items-center rounded-lg bg-amber-bg text-amber-text">
                      <Banknote size={15} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink">{item.method}</p>
                      {(item.accountTitle || item.accountNumberIban) && (
                        <p className="truncate text-[11.5px] text-ink-muted">
                          {[item.accountTitle, item.accountNumberIban].filter(Boolean).join(" · ")}
                        </p>
                      )}
                      {item.rejectionReason && (
                        <p className="truncate text-[11.5px] text-red-text">
                          Reason: {item.rejectionReason}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="text-xs text-ink-muted">{formatDocumentDate(item.date)}</span>
                  <span className="flex items-center gap-3">
                    <span className="font-bold text-ink">{formatRs(item.amount)}</span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${statusTone(
                        item.status
                      )}`}
                    >
                      {item.status}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {/* subscription */}
      {activeTab === "subscription" && (
        <Card accent="bg-violet-text" title="Subscription" subtitle="Subscription plan history">
          <div className="mt-5 flex flex-wrap items-center gap-4 rounded-xl bg-input p-5">
            <span className="grid size-14 place-items-center rounded-xl bg-violet-bg text-violet-text">
              <CreditCard size={24} />
            </span>
            <div className="min-w-0">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                Current Plan
              </p>
              <p className="text-lg font-bold text-ink">
                {activePlan ? subscription.planName : "No active plan"}
              </p>
            </div>
            <div className="ml-auto flex flex-wrap items-center gap-6">
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                  Expires
                </p>
                <p className="text-sm font-semibold text-ink">
                  {activePlan && subscription.end ? formatDocumentDate(subscription.end) : "—"}
                </p>
              </div>
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                  Amount
                </p>
                <p className="text-sm font-semibold text-ink">
                  {activePlan ? formatRs(subscription.amount) : "—"}
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-[11.5px] font-semibold ${
                  activePlan ? "bg-green-bg text-green-text" : "bg-input text-ink-muted"
                }`}
              >
                {subscription.status || "Inactive"}
              </span>
            </div>
          </div>

          {subscriptionHistory.length === 0 ? (
            <div className="mt-5 flex flex-col items-center justify-center gap-2 py-8 text-center">
              <CreditCard size={24} className="text-ink-muted" />
              <p className="text-sm text-ink-muted">No subscription plans purchased yet</p>
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto rounded-xl bg-table-head">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr>
                    {["Plan Name", "Start Date", "End Date", "Amount", "Status"].map((label) => (
                      <th key={label} className="px-4 py-3 text-left font-semibold text-ink">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {subscriptionHistory.map((item, idx) => (
                    <tr key={item.id || `${item.planName}-${idx}`} className="bg-surface">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-ink">{item.planName || "—"}</p>
                        <p className="text-[12px] text-ink-muted">{item.paymentMethod || "—"}</p>
                      </td>
                      <td className="px-4 py-3 text-ink-soft">{formatDocumentDate(item.start)}</td>
                      <td className="px-4 py-3 text-ink-soft">{formatDocumentDate(item.end)}</td>
                      <td className="px-4 py-3 font-semibold text-ink">
                        {formatRs(item.amount || 0)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${statusTone(
                            item.status
                          )}`}
                        >
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* documents */}
      {activeTab === "documents" && (
        <Card
          accent="bg-blue-text"
          title="Documents"
          subtitle="Uploaded KYC documents — preview images, open PDFs, and verify each document"
        >
          <div className="mt-5 flex flex-wrap items-center gap-4 rounded-xl border border-blue-bg bg-blue-bg/40 p-5">
            <span className="grid size-12 place-items-center rounded-xl bg-blue-bg text-blue-text">
              <FileCheck2 size={22} />
            </span>
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                Verification Summary
              </p>
              <p className="text-lg font-bold text-ink">
                {documentsLoading
                  ? "Loading documents…"
                  : documents.length === 0
                    ? "No documents uploaded"
                    : `${approvedDocs} of ${documents.length} approved`}
              </p>
            </div>
            <div className="ml-auto flex items-center gap-6">
              {[
                { label: "Total", value: documents.length },
                { label: "Approved", value: approvedDocs, tone: "text-green-text" },
                { label: "Pending", value: pendingDocs, tone: "text-amber-text" },
                { label: "Rejected", value: rejectedDocs, tone: "text-red-text" },
              ].map((item) => (
                <div key={item.label} className="text-center">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                    {item.label}
                  </p>
                  <p className={`text-base font-bold ${item.tone ?? "text-ink"}`}>{item.value}</p>
                </div>
              ))}
            </div>
          </div>

          {documentsLoading && (
            <div className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-input px-4 py-8 text-sm text-ink-muted">
              <Loader2 size={18} className="animate-spin" /> Loading driver KYC documents…
            </div>
          )}

          {!documentsLoading && documentsError && (
            <p className="mt-5 rounded-xl bg-red-bg px-4 py-3 text-sm font-semibold text-red-text">
              {documentsError}
            </p>
          )}

          {!documentsLoading && !documentsError && documents.length === 0 && (
            <div className="mt-5 flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line px-4 py-10 text-center">
              <FileText size={26} className="text-ink-muted" />
              <p className="text-sm text-ink-muted">
                No KYC documents have been submitted for this driver yet.
              </p>
            </div>
          )}

          {!documentsLoading && !documentsError && documents.length > 0 && (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {documents.map((doc) => {
                const status = normalizeDocStatus(doc);
                const statusLabel = docStatusLabel(status);
                const docLabel = formatDocumentType(doc.document_type);
                const isPdf = isPdfDocumentUrl(doc.document_url);
                const isBusy = verifyingDocId === doc.id;

                return (
                  <div
                    key={doc.id || doc.document_type}
                    className="flex flex-col gap-3 rounded-2xl border border-line bg-input p-4 transition hover:border-brand/40"
                  >
                    <DocumentPreviewTile
                      url={doc.document_url}
                      label={docLabel}
                      isPdf={isPdf}
                      onPreview={() => setPreviewDoc({ ...doc, label: docLabel })}
                    />

                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-ink">{docLabel}</p>
                        <p className="font-mono text-[11.5px] text-ink-muted">{doc.document_type}</p>
                      </div>
                      <span
                        className={`flex-none rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${statusTone(
                          statusLabel
                        )}`}
                      >
                        {statusLabel}
                      </span>
                    </div>

                    <div className="space-y-1 text-[12px] text-ink-muted">
                      <p>Uploaded: {formatDocumentDate(doc.updated_at || doc.created_at)}</p>
                      {doc.expiry_date && <p>Expiry: {String(doc.expiry_date).slice(0, 10)}</p>}
                      {doc.rejection_reason && (
                        <p className="font-medium text-red-text">Reason: {doc.rejection_reason}</p>
                      )}
                    </div>

                    <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line/70 pt-3">
                      {doc.document_url && (
                        <a
                          href={doc.document_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-ink transition hover:border-brand hover:text-brand"
                        >
                          <ExternalLink size={13} /> {isPdf ? "Open PDF" : "Open File"}
                        </a>
                      )}

                      <div className="ml-auto flex items-center gap-2">
                        {status !== "approved" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => verifySingleDocument(doc, "approved")}
                            className="inline-flex h-8 items-center gap-1 rounded-lg bg-green-bg px-3 text-xs font-semibold text-green-text transition hover:opacity-85 disabled:opacity-50"
                          >
                            <Check size={14} /> {isBusy ? "Saving…" : "Approve"}
                          </button>
                        )}
                        {status !== "rejected" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setRejectTarget(doc)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg bg-red-bg px-3 text-xs font-semibold text-red-text transition hover:opacity-85 disabled:opacity-50"
                          >
                            <X size={14} /> Reject
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* bank */}
      {activeTab === "bank" && (
        <Card
          accent="bg-teal-text"
          title="Bank Account"
          subtitle="Payout account of this driver"
          action={
            bank.source === "bank_account" ? (
              <button
                type="button"
                disabled={verifyingBank}
                onClick={() => toggleBankVerification(!bank.verified)}
                className={`flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${
                  bank.verified
                    ? "bg-input text-ink hover:bg-line"
                    : "bg-brand text-white shadow-md shadow-brand/25 hover:bg-brand-dark"
                }`}
              >
                <ShieldCheck size={15} />
                {verifyingBank
                  ? "Saving…"
                  : bank.verified
                    ? "Mark Unverified"
                    : "Verify Bank"}
              </button>
            ) : null
          }
        >
          <div className="relative mt-5 flex flex-wrap items-center gap-4 overflow-hidden rounded-2xl bg-gradient-to-br from-ink via-brand-dark to-brand p-5 text-white shadow-lg shadow-brand/20">
            <span className="pointer-events-none absolute -bottom-14 -right-8 size-44 rounded-full bg-white/10" />
            <span className="relative grid size-12 flex-none place-items-center rounded-xl bg-white/20">
              <Landmark size={22} />
            </span>
            <div className="relative min-w-0">
              <p className="truncate text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white/75">
                {bank.bankName || "Bank not provided"}
              </p>
              <p className="truncate text-lg font-bold">{bank.accountTitle || "—"}</p>
            </div>
            <div className="relative ml-auto flex items-center gap-2">
              {bank.source === "payout_request" && (
                <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white/90">
                  From payout request
                </span>
              )}
              <span className="rounded-full bg-white/20 px-3 py-1 text-[11.5px] font-semibold text-white">
                {bank.verified ? "Verified" : "Not verified"}
              </span>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <InfoBox icon={User} label="Account Title" value={bank.accountTitle || "—"} />
            <InfoBox icon={Landmark} label="Bank Name" value={bank.bankName || "—"} />
            <InfoBox icon={CreditCard} label="Account Number" value={bank.accountNumber || "—"} />
            <InfoBox icon={Receipt} label="IBAN" value={bank.iban || "—"} />
            <InfoBox icon={Package} label="Branch" value={bank.branch || "—"} />
            <InfoBox
              icon={ShieldCheck}
              label="Verification"
              value={bank.verified ? "Verified" : "Pending"}
              valueClass={bank.verified ? "text-green-text" : "text-amber-text"}
            />
          </div>
        </Card>
      )}

      {/* bookings */}
      {activeTab === "bookings" && (
        <Card accent="bg-blue-text" title="Rides" subtitle="All ride history across services">
          <div className="mt-5 flex flex-wrap gap-2 rounded-xl bg-input p-1.5">
            {bookingTabs.map((tab) => {
              const active = tab.id === bookingTab;
              const count = driverRides[tab.id]?.length ?? 0;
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

          {bookingsLoading ? (
            <div className="mt-8 flex items-center justify-center gap-2 py-10 text-sm text-ink-muted">
              <Loader2 size={18} className="animate-spin" /> Loading driver rides…
            </div>
          ) : driverRides[bookingTab]?.length === 0 ? (
            <div className="mt-8 flex flex-col items-center justify-center gap-2 py-10 text-center">
              <Car size={26} className="text-ink-muted" />
              <p className="text-sm text-ink-muted">No {bookingTab} rides yet</p>
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] border-separate border-spacing-0 text-sm">
                <thead>
                  <tr>
                    {["Booking Id", "Booking Date", "Customer", "Status", "Total"].map((label) => (
                      <th
                        key={label}
                        className="whitespace-nowrap bg-table-head px-4 py-3 text-left font-semibold text-ink"
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {driverRides[bookingTab].map((row) => (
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
                        {formatDocumentDate(row.date)}
                      </td>
                      <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                        {row.customer}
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
        </Card>
      )}

      {/* incentive */}
      {activeTab === "incentive" && (
        <section className="mt-6 animate-fade-in space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <StatTile
              icon={Gift}
              label="Total MLM Earned"
              value={formatRs(incentiveSummary.total_earned || 0)}
              sub={`${incentiveSummary.qualified_count || 0} qualified payouts`}
              tone="bg-violet-bg text-violet-text"
            />
            <StatTile
              icon={Clock}
              label="Withheld / Missed"
              value={String(incentiveSummary.withheld_count || 0)}
              sub={`of ${incentiveSummary.total_distributions || 0} total events`}
              tone="bg-amber-bg text-amber-text"
            />
            <StatTile
              icon={Users}
              label="Referral Network"
              value={`${referralStats.direct_referrals_count || 0} direct`}
              sub={`${referralStats.total_downlines_count || 0} downlines · ${referralStats.uplines_count || 0} uplines`}
              tone="bg-green-bg text-green-text"
            />
          </div>

          <Card
            accent="bg-violet-text"
            title="MLM Level Breakdown"
            subtitle="20-level referral earnings from downline driver subscriptions"
          >
            {(!incentiveSummary.by_level || incentiveSummary.by_level.length === 0) ? (
              <div className="mt-5 flex flex-col items-center justify-center gap-2 py-8 text-center">
                <Gift size={24} className="text-ink-muted" />
                <p className="text-sm text-ink-muted">No MLM incentives distributed to this driver yet</p>
              </div>
            ) : (
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {incentiveSummary.by_level.map((lvl) => (
                  <div
                    key={lvl.depthLevel}
                    className="flex items-center justify-between rounded-xl bg-input px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-bold text-ink">Level {lvl.depthLevel}</p>
                      <p className="text-[11.5px] text-ink-muted">
                        {lvl.qualifiedCount} qualified / {lvl.count} total
                      </p>
                    </div>
                    <span className="font-bold text-green-text">{formatRs(lvl.totalAmount)}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card
            accent="bg-brand"
            title="MLM Incentive Distributions"
            subtitle="Real payout ledger from referred captains' subscription fees"
          >
            {incentiveDistributions.length === 0 ? (
              <div className="mt-5 flex flex-col items-center justify-center gap-2 py-8 text-center">
                <Receipt size={24} className="text-ink-muted" />
                <p className="text-sm text-ink-muted">No MLM distribution events recorded</p>
              </div>
            ) : (
              <ul className="mt-4 space-y-2">
                {incentiveDistributions.map((dist) => {
                  const isQualified = dist.qualificationStatus === "qualified";
                  return (
                    <li
                      key={dist.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-input px-4 py-3 text-sm transition hover:bg-hover"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="rounded-lg bg-violet-bg px-2.5 py-1 text-xs font-bold text-violet-text">
                          L{dist.depthLevel}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink">
                            From {dist.sourceDriverName}
                          </p>
                          {dist.sourceDriverPhone && (
                            <p className="text-[11.5px] text-ink-muted">{dist.sourceDriverPhone}</p>
                          )}
                        </div>
                      </div>
                      <span className="text-xs text-ink-muted">{formatDocumentDate(dist.date)}</span>
                      <span className="flex items-center gap-2.5">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            isQualified
                              ? "bg-green-bg text-green-text"
                              : "bg-amber-bg text-amber-text"
                          }`}
                        >
                          {dist.statusLabel}
                        </span>
                        <span className={`font-bold ${isQualified ? "text-green-text" : "text-ink-muted"}`}>
                          {isQualified ? `+ ${formatRs(dist.amount)}` : formatRs(dist.amount)}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card
            accent="bg-green-text"
            title="Upline Referral Chain"
            subtitle="Registered sponsors above this driver (up to 20 levels)"
          >
            {referralUplines.length === 0 ? (
              <p className="mt-4 text-sm text-ink-muted">No upline referrers linked to this account.</p>
            ) : (
              <ul className="mt-4 space-y-2">
                {referralUplines.map((upline) => (
                  <li
                    key={`${upline.ancestor_driver_id}-${upline.depth}`}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-input px-4 py-2.5 text-sm"
                  >
                    <span className="flex items-center gap-2.5 font-semibold text-ink">
                      <span className="rounded-md bg-brand-soft px-2 py-0.5 text-xs font-bold text-brand">
                        Level {upline.depth}
                      </span>
                      {upline.full_name || "Unnamed Driver"}
                    </span>
                    <span className="text-xs text-ink-muted">{upline.phone_number || "—"}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>
      )}

      {/* vehicle */}
      {activeTab === "vehicle" && (
        <Card
          accent="bg-teal-text"
          title="Vehicle"
          subtitle="Vehicle assigned to this driver — admin can correct type / make / model"
          action={
            vehicle.hasVehicle ? (
              <button
                type="button"
                onClick={() => setModal("vehicle")}
                className="flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:-translate-y-0.5 hover:bg-brand-dark active:scale-95"
              >
                <Pencil size={15} /> Edit vehicle
              </button>
            ) : null
          }
        >
          {vehicleLoading && (
            <p className="mt-5 rounded-xl bg-input px-4 py-6 text-center text-sm text-ink-muted">
              Loading vehicle…
            </p>
          )}

          {!vehicleLoading && !vehicle.hasVehicle && (
            <div className="mt-5 flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line px-4 py-10 text-center">
              <Car size={26} className="text-ink-muted" />
              <p className="text-sm text-ink-muted">
                No vehicle is assigned to this driver yet.
              </p>
            </div>
          )}

          {!vehicleLoading && vehicle.hasVehicle && (
            <>
              <div className="relative mt-5 flex flex-wrap items-center gap-4 overflow-hidden rounded-2xl bg-gradient-to-br from-ink via-brand-dark to-brand p-5 text-white shadow-lg shadow-brand/20">
                <span className="pointer-events-none absolute -bottom-14 -right-8 size-44 rounded-full bg-white/10" />
                <span className="relative grid size-14 flex-none place-items-center rounded-xl bg-white/20">
                  <Car size={26} />
                </span>
                <div className="relative min-w-0">
                  <p className="truncate text-lg font-bold">
                    {vehicle.brand} {vehicle.model}
                  </p>
                  <p className="truncate text-[12.5px] text-white/80">
                    {vehicle.type}
                    {vehicle.typeCode ? ` · ${vehicle.typeCode}` : ""}
                  </p>
                </div>
                <span className="relative ml-auto rounded-xl bg-white px-4 py-2 text-sm font-bold tracking-wide text-ink">
                  {vehicle.plate}
                </span>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <InfoBox icon={Car} label="Brand" value={vehicle.brand || "—"} />
                <InfoBox icon={Package} label="Model" value={vehicle.model || "—"} />
                <InfoBox icon={Car} label="Vehicle Type" value={vehicle.type || "—"} />
                <InfoBox icon={FileText} label="Type Code" value={vehicle.typeCode || "—"} />
                <InfoBox icon={Receipt} label="Plate Number" value={vehicle.plate || "—"} />
                <InfoBox icon={Package} label="Color" value={vehicle.color || "—"} />
                <InfoBox icon={Calendar} label="Model Year" value={vehicle.year || "—"} />
              </div>
            </>
          )}
        </Card>
      )}

      {/* achievements */}
      {activeTab === "achievements" && (
        <Card accent="bg-brand" title="Achievements" subtitle="Driver achievement badges">
          <div className="mt-5 flex flex-wrap items-center justify-around gap-6 rounded-xl border border-line px-4 py-6">
            <StatRing
              icon={Car}
              value={displayRidesCount}
              label="Rides"
              progress={Math.min(displayRidesCount / 40, 1)}
              ring="stroke-blue-text"
              text="text-blue-text"
            />
            <StatRing
              icon={Star}
              value={driver.rating.toFixed(1)}
              label="Rating"
              progress={driver.rating / 5}
              ring="stroke-brand"
              text="text-brand"
            />
            <StatRing
              icon={Gift}
              value={`${achievements.badgesEarned}/${achievements.badgesTotal}`}
              label="Earned"
              progress={
                achievements.badgesTotal
                  ? achievements.badgesEarned / achievements.badgesTotal
                  : 0
              }
              ring="stroke-green-text"
              text="text-green-text"
            />
            <StatRing
              icon={CircleSlash}
              value={`${cancelledPercent.toFixed(1)}%`}
              label="Cancelled"
              progress={cancelledPercent / 100}
              ring="stroke-brand"
              text="text-brand"
            />
          </div>

          {earnedBadges.length === 0 ? (
            <div className="mt-6 flex flex-col items-center justify-center gap-2 py-8 text-center">
              <Trophy size={26} className="text-ink-muted" />
              <p className="text-sm text-ink-muted">
                {achievements.badgesTotal === 0
                  ? "No achievement badges configured yet in Rewards → Achievement Badges."
                  : "The driver hasn't earned any achievement badges yet."}
              </p>
            </div>
          ) : (
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {earnedBadges.map((badge) => (
                <li
                  key={badge.id}
                  className="flex items-start gap-3 rounded-xl bg-input px-4 py-3 text-sm"
                >
                  <span className="grid size-10 flex-none place-items-center overflow-hidden rounded-lg bg-amber-bg text-lg text-amber-text">
                    {badge.image ? (
                      <img src={badge.image} alt={badge.name} className="size-full object-cover" />
                    ) : (
                      <span>{badge.icon || "🏆"}</span>
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="truncate font-bold text-ink">{badge.name}</p>
                      <span className="rounded-full bg-surface px-2 py-0.5 text-[10.5px] font-semibold uppercase text-ink-muted">
                        {badge.badgeType}
                      </span>
                    </div>
                    {badge.perks && (
                      <p className="mt-0.5 text-xs text-ink-soft">{badge.perks}</p>
                    )}
                    {badge.earnedAt && (
                      <p className="mt-1 text-[11px] text-ink-muted">
                        Earned {formatDocumentDate(badge.earnedAt)}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {modal === "topup" && (
        <AmountModal
          title="Top Up Wallet"
          label="Top up Amount"
          placeholder="Enter top up amount"
          submitLabel="Top up"
          onClose={() => setModal(null)}
          onSubmit={(amount) => {
            topUpDriverWallet(driver.id, amount).then((result) => {
              if (result?.ok) {
                setRefreshTick((tick) => tick + 1);
              }
            });
            setActiveTab("wallet");
          }}
        />
      )}

      {modal === "vehicle" && (
        <VehicleModal
          vehicle={vehicle}
          onClose={() => setModal(null)}
          onSave={(values) => {
            updateDriverVehicle(driver.id, values).then((result) => {
              if (result?.ok && result.vehicle) {
                setVehicleRow((current) => ({ ...(current ?? {}), ...result.vehicle }));
              }
            });
          }}
        />
      )}

      {previewDoc && (
        <div
          className="fixed inset-0 z-50 grid animate-fade-in place-items-center bg-black/70 p-4"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="w-full max-w-[820px] animate-pop overflow-hidden rounded-2xl bg-surface shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div>
                <h3 className="text-lg font-bold text-ink">{previewDoc.label}</h3>
                <p className="font-mono text-xs text-ink-muted">{previewDoc.document_type}</p>
              </div>
              <div className="flex items-center gap-2">
                {previewDoc.document_url && (
                  <a
                    href={previewDoc.document_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-input px-3 text-xs font-semibold text-ink transition hover:border-brand hover:text-brand"
                  >
                    <ExternalLink size={14} /> Open Original
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  aria-label="Close"
                  className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-hover hover:text-ink"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
            <div className="flex max-h-[75vh] items-center justify-center bg-black/5 p-4">
              <img
                src={previewDoc.document_url}
                alt={previewDoc.label}
                className="max-h-[68vh] max-w-full rounded-xl object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {rejectTarget && (
        <DocumentRejectModal
          doc={rejectTarget}
          busy={verifyingDocId === rejectTarget.id}
          onClose={() => setRejectTarget(null)}
          onConfirm={(reason) => verifySingleDocument(rejectTarget, "rejected", reason)}
        />
      )}
    </div>
  );
}

/** Details tab ke Login Type box ka icon. */
function LoginIcon(props) {
  return <User {...props} />;
}
