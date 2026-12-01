import { showToast } from "../store/toastStore.js";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Camera, Check, User, X } from "lucide-react";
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
  const { customers, updateCustomer, changeCustomerPassword } = useCustomersStore();
  const customer = customers.find((item) => item.id === id);

  const [form, setForm] = useState(() => ({
    image: customer?.image ?? null,
    firstName: customer?.firstName ?? "",
    lastName: customer?.lastName ?? "",
    phone: customer?.phone ?? "",
    email: customer?.email ?? "",
  }));
  const [passwordForm, setPasswordForm] = useState({ current: "", next: "", confirm: "" });
  const [notice, setNotice] = useState(null);
  const [passwordNotice, setPasswordNotice] = useState(null);

  if (!customer) return <EmptyPage title="Customer not found" section="404" />;

  const setField = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const setPasswordField = (key) => (event) =>
    setPasswordForm({ ...passwordForm, [key]: event.target.value });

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

    if (!firstName || !lastName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setNotice({ type: "error", text: "All required fields (*) must be filled with a valid email." });
      return;
    }

    const saved = await updateCustomer(customer.id, {
      image: form.image,
      firstName,
      lastName,
      name: `${firstName} ${lastName}`.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
    });
    setNotice(saved.ok ? { type: "success", text: "Profile updated successfully." } : { type: "error", text: saved.message });
  };

  const handlePassword = async (event) => {
    event.preventDefault();

    if (!passwordForm.current) {
      setPasswordNotice({ type: "error", text: "Current password is required." });
      return;
    }
    if (passwordForm.next.length < 8) {
      setPasswordNotice({ type: "error", text: "New password must be at least 8 characters." });
      return;
    }
    if (!passwordForm.next || passwordForm.next !== passwordForm.confirm) {
      setPasswordNotice({
        type: "error",
        text: "New password and confirm password do not match.",
      });
      return;
    }

    const result = await changeCustomerPassword(
      customer.id,
      passwordForm.current,
      passwordForm.next
    );

    if (!result.ok) {
      setPasswordNotice({ type: "error", text: result.message });
      return;
    }

    setPasswordForm({ current: "", next: "", confirm: "" });
    setPasswordNotice({ type: "success", text: result.message });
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

            <Field label="Last Name" required>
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

            <Field label="Email" required>
              <input
                type="email"
                value={form.email}
                onChange={setField("email")}
                className={inputClass}
              />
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

        {/* password form */}
        <form
          onSubmit={handlePassword}
          className="animate-rise h-fit rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-line/70 transition-colors duration-300 sm:p-6"
        >
          <h2 className="text-lg font-bold text-ink">Change Password</h2>
          <p className="mt-0.5 text-sm text-ink-muted">Set a new password for this account</p>

          <div className="mt-5 space-y-4">
            <Field label="Current Password">
              <input
                type="password"
                value={passwordForm.current}
                onChange={setPasswordField("current")}
                placeholder="Current password"
                className={inputClass}
              />
            </Field>

            <Field label="New Password">
              <input
                type="password"
                value={passwordForm.next}
                onChange={setPasswordField("next")}
                placeholder="New password"
                className={inputClass}
              />
            </Field>

            <Field label="Confirm Password">
              <input
                type="password"
                value={passwordForm.confirm}
                onChange={setPasswordField("confirm")}
                placeholder="Confirm password"
                className={inputClass}
              />
            </Field>
          </div>

          {passwordNotice && (
            <p
              className={`mt-4 rounded-xl px-4 py-2.5 text-[13px] font-semibold ${
                passwordNotice.type === "error"
                  ? "bg-red-bg text-red-text"
                  : "bg-green-bg text-green-text"
              }`}
            >
              {passwordNotice.text}
            </p>
          )}

          <button
            type="submit"
            className="mt-6 h-11 w-full rounded-xl bg-brand text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
          >
            Update Password
          </button>
        </form>
      </div>
    </div>
  );
}
