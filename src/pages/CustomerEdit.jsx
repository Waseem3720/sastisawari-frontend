import { showToast } from "../store/toastStore.js";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Camera, Check, ShieldCheck, User, X } from "lucide-react";
import { useCustomersStore } from "../store/customerStore.js";
import EmptyPage from "./EmptyPage.jsx";

const Field = ({ label, required, children }) => (
  <label className="block">
    <span className="text-[13px] font-semibold text-ink">
      {label}
      {required && <span className="ml-0.5 text-brand">*</span>}
    </span>
    <div className="mt-1.5">{children}</div>
  </label>
);

const inputClass =
  "h-12 w-full rounded-xl border border-line bg-surface px-4 text-sm text-ink outline-none transition focus:border-brand";

export default function CustomerEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { customers, fetchCustomerDetail, updateCustomer, toggleCustomerActive } = useCustomersStore();
  const listCustomer = customers.find((item) => item.id === id);

  const [detailCustomer, setDetailCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(() => ({
    image: listCustomer?.image ?? null,
    firstName: listCustomer?.firstName ?? "",
    lastName: listCustomer?.lastName ?? "",
    phone: listCustomer?.rawPhone ?? (listCustomer?.phone !== "—" ? listCustomer?.phone || "" : ""),
    email: listCustomer?.rawEmail ?? (listCustomer?.email !== "—" ? listCustomer?.email || "" : ""),
    gender: listCustomer?.rawGender ?? "",
  }));
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetchCustomerDetail(id)
      .then((res) => {
        if (!alive || !res?.customer) return;
        const c = res.customer;
        setDetailCustomer(c);
        setForm({
          image: c.image ?? null,
          firstName: c.firstName ?? "",
          lastName: c.lastName ?? "",
          phone: c.rawPhone ?? "",
          email: c.rawEmail ?? "",
          gender: c.rawGender ?? "",
        });
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [id, fetchCustomerDetail]);

  const customer = detailCustomer || listCustomer;

  if (!customer && loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <div className="animate-pulse rounded-2xl bg-surface p-8 text-sm text-ink-muted shadow-sm ring-1 ring-line/70">
          Loading customer profile...
        </div>
      </div>
    );
  }

  if (!customer) return <EmptyPage title="Customer not found" section="404" />;

  const setField = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  const handleImage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => setForm((current) => ({ ...current, image: reader.result }));
    reader.readAsDataURL(file);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();
    const trimmedEmail = form.email.trim();

    if (!firstName) {
      setNotice({ type: "error", text: "First name is required." });
      return;
    }
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setNotice({ type: "error", text: "Enter a valid email address." });
      return;
    }

    const saved = await updateCustomer(customer.id, {
      image: form.image,
      firstName,
      lastName,
      name: `${firstName} ${lastName}`.trim(),
      phone: form.phone.trim(),
      email: trimmedEmail,
      gender: form.gender,
    });
    if (saved.ok && saved.customer) {
      setDetailCustomer(saved.customer);
    }
    setNotice(
      saved.ok
        ? { type: "success", text: saved.message || "Profile updated successfully." }
        : { type: "error", text: saved.message }
    );
  };

  const handleToggleStatus = async () => {
    const result = await toggleCustomerActive(customer.id);
    if (!result.ok) {
      showToast(result.message, "error");
      return;
    }
    if (result.customer) setDetailCustomer(result.customer);
    showToast(result.message || "Customer status updated", "success");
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
        <Link to={`/customers/${customer.id}`} className="transition hover:text-brand">
          {customer.name}
        </Link>
        <span>/</span>
        <span className="text-brand">Edit Profile</span>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* profile form */}
        <form
          onSubmit={handleSave}
          className="animate-rise rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-line/70 transition-colors duration-300 sm:p-6"
        >
          <div className="flex items-start gap-3">
            <span className="mt-1.5 size-2.5 flex-none rounded-full bg-brand" />
            <div>
              <h2 className="text-lg font-bold text-ink">Edit Profile</h2>
              <p className="mt-0.5 text-sm text-ink-muted">
                Update the profile image, name, phone and email
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-4">
            <div className="relative">
              {form.image ? (
                <img
                  src={form.image}
                  alt={customer.name}
                  className="size-20 rounded-full object-cover ring-4 ring-brand/40"
                />
              ) : (
                <span className="grid size-20 place-items-center rounded-full bg-avatar text-ink-muted ring-4 ring-brand/30">
                  <User size={34} />
                </span>
              )}
              <label
                htmlFor="customer-image"
                className="absolute -bottom-1 -right-1 grid size-8 cursor-pointer place-items-center rounded-full bg-brand text-white shadow-md transition hover:bg-brand-dark"
                title="Change image"
              >
                <Camera size={15} />
              </label>
              <input
                id="customer-image"
                type="file"
                accept="image/*"
                onChange={handleImage}
                className="hidden"
              />
            </div>
            <div>
              <p className="text-[13px] font-semibold text-ink">
                Profile image <span className="text-brand">*</span>
              </p>
              <p className="mt-1 text-[12.5px] text-ink-muted">
                JPG / PNG · a square image looks best
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Field label="First Name" required>
              <input
                type="text"
                value={form.firstName}
                onChange={setField("firstName")}
                className={inputClass}
              />
            </Field>

            <Field label="Last Name">
              <input
                type="text"
                value={form.lastName}
                onChange={setField("lastName")}
                className={inputClass}
              />
            </Field>

            <Field label="Phone Number">
              <input
                type="text"
                value={form.phone}
                onChange={setField("phone")}
                className={inputClass}
              />
            </Field>

            <Field label="Email">
              <input
                type="email"
                value={form.email}
                onChange={setField("email")}
                disabled={Boolean(customer.is_google_linked)}
                title={customer.is_google_linked ? "Email is managed by Google Sign-In" : undefined}
                className={`${inputClass} ${customer.is_google_linked ? "cursor-not-allowed opacity-70" : ""}`}
              />
            </Field>

            <Field label="Gender">
              <select value={form.gender} onChange={setField("gender")} className={inputClass}>
                <option value="">Not specified</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </Field>

          </div>

          {notice && (
            <p
              className={`mt-4 flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-semibold ${
                notice.type === "error"
                  ? "bg-red-bg text-red-text"
                  : "bg-green-bg text-green-text"
              }`}
            >
              {notice.type === "error" ? <X size={15} /> : <Check size={15} />} {notice.text}
            </p>
          )}

          <div className="mt-6 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate(`/customers/${customer.id}`)}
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

        {/* auth & status card */}
        <div className="animate-rise h-fit rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-line/70 transition-colors duration-300 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="mt-1.5 size-2.5 flex-none rounded-full bg-brand" />
            <div>
              <h2 className="text-lg font-bold text-ink">Authentication & Status</h2>
              <p className="mt-0.5 text-sm text-ink-muted">
                Customers sign in via Phone OTP or Google Sign-In (passwordless).
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-xl bg-input px-4 py-3">
              <span className="text-ink-muted">Login Type</span>
              <span className="font-semibold text-ink">{customer.loginType || "OTP"}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-input px-4 py-3">
              <span className="text-ink-muted">Phone Verified</span>
              <span className="font-semibold text-ink">{customer.is_phone_verified ? "Yes" : "No"}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-input px-4 py-3">
              <span className="text-ink-muted">Email Verified</span>
              <span className="font-semibold text-ink">{customer.is_email_verified ? "Yes" : "No"}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-input px-4 py-3">
              <span className="text-ink-muted">Account Status</span>
              <span className={`font-semibold ${customer.active ? "text-green-text" : "text-red-text"}`}>
                {customer.active ? "Active" : "Suspended"}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleStatus}
            className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
          >
            <ShieldCheck size={16} />
            {customer.active ? "Suspend Account" : "Activate Account"}
          </button>
        </div>
      </div>
    </div>
  );
}
