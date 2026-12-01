import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Camera, Eye, EyeOff, Lock, User } from "lucide-react";
import PhoneField from "../components/PhoneField.jsx";
import { useAuthStore } from "../store/authStore.js";
import { showToast } from "../store/toastStore.js";

const inputClass =
  "h-12 w-full rounded-xl border border-line bg-input px-4 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 placeholder:text-ink-muted";

function Label({ children, required = false }) {
  return (
    <span className="text-[13.5px] font-semibold text-ink">
      {children}
      {required && <span className="ml-0.5 text-brand">*</span>}
    </span>
  );
}

function PasswordField({ id, value, onChange, placeholder, autoComplete }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="flex h-12 items-center rounded-xl border border-line bg-input pr-3 transition focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
      <input
        id={id}
        type={visible ? "text" : "password"}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="h-full w-full rounded-xl bg-transparent px-4 text-sm text-ink outline-none placeholder:text-ink-muted"
      />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="grid size-7 flex-none place-items-center text-ink-muted transition hover:text-ink"
      >
        {visible ? <Eye size={18} /> : <EyeOff size={18} />}
      </button>
    </div>
  );
}

export default function AdminProfile() {
  const { profile, updateAdminProfile, changeAdminPassword } = useAuthStore();
  const fileRef = useRef(null);

  const [form, setForm] = useState(() => ({ ...profile }));
  const [profileError, setProfileError] = useState("");

  const [passwords, setPasswords] = useState({
    current: "",
    next: "",
    confirm: "",
  });
  const [passwordError, setPasswordError] = useState("");

  const setField = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const pickAvatar = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => setForm((current) => ({ ...current, avatar: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const saveProfile = (event) => {
    event.preventDefault();
    setProfileError("");

    if (!form.firstName.trim() || !form.lastName.trim()) {
      setProfileError("First name and last name are required.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setProfileError("Please enter a valid email address.");
      return;
    }

    updateAdminProfile({
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      avatar: form.avatar,
    });

    showToast("Profile updated successfully");
  };

  const updatePassword = async (event) => {
    event.preventDefault();
    setPasswordError("");

    if (!passwords.current || !passwords.next || !passwords.confirm) {
      setPasswordError("Please fill in all password fields.");
      return;
    }
    if (passwords.next.length < 8) {
      setPasswordError("New password must be at least 8 characters.");
      return;
    }
    if (passwords.next !== passwords.confirm) {
      setPasswordError("New password and confirm password do not match.");
      return;
    }

    const result = await changeAdminPassword(passwords.current, passwords.next);
    if (!result.ok) {
      setPasswordError(result.error);
      return;
    }

    setPasswords({ current: "", next: "", confirm: "" });
    showToast("Password updated successfully");
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1340px] animate-rise space-y-5">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">Admin Profile</h2>
          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm font-semibold text-brand">
            <Link to="/" className="text-ink-soft transition hover:text-brand">
              Dashboard
            </Link>
            <span className="font-medium text-ink-soft">/</span>
            Admin Profile
          </p>
        </div>

        <div className="rounded-xl bg-brand-soft px-5 py-4 text-[13.5px] leading-relaxed text-red-text">
          <p className="font-bold">Notes:</p>
          <p className="mt-1">
            1. If you want to update email, we&apos;ll send a verification link to your new email
            address. Your email will only be updated after you verify through that link.
          </p>
          <p className="mt-0.5">
            2. Your login password can be changed from the Change Password card on the right.
          </p>
        </div>

        <div className="grid gap-5 xl:grid-cols-[1.05fr_1fr]">
          <form
            onSubmit={saveProfile}
            className="rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-line/70 transition-colors duration-300 sm:p-7"
          >
            <h3 className="text-xl font-bold text-ink">Profile</h3>

            <div className="mt-5">
              <div className="relative inline-block">
                {form.avatar ? (
                  <img
                    src={form.avatar}
                    alt="Admin avatar"
                    className="size-[108px] rounded-full object-cover"
                  />
                ) : (
                  <span className="grid size-[108px] place-items-center rounded-full bg-avatar text-ink-muted">
                    <User size={58} strokeWidth={1.4} />
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  aria-label="Change profile picture"
                  className="absolute bottom-1 right-1 grid size-8 place-items-center rounded-full bg-surface text-ink-soft shadow-md ring-1 ring-line transition hover:text-brand"
                >
                  <Camera size={16} />
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={pickAvatar}
                  className="hidden"
                />
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <Label required>First Name</Label>
                <input
                  type="text"
                  value={form.firstName}
                  onChange={setField("firstName")}
                  placeholder="Enter first name"
                  className={`mt-1.5 ${inputClass}`}
                />
              </label>

              <label className="block">
                <Label required>Last Name</Label>
                <input
                  type="text"
                  value={form.lastName}
                  onChange={setField("lastName")}
                  placeholder="Enter last name"
                  className={`mt-1.5 ${inputClass}`}
                />
              </label>

              <div>
                <Label>Phone Number</Label>
                <PhoneField
                  value={form.phone}
                  onChange={setField("phone")}
                  className="mt-1.5"
                  placeholder="Enter phone number"
                />
              </div>

              <label className="block">
                <Label required>Email</Label>
                <input
                  type="email"
                  value={form.email}
                  onChange={setField("email")}
                  placeholder="Enter email"
                  className={`mt-1.5 ${inputClass}`}
                />
              </label>

              <div className="sm:col-span-2 sm:max-w-[calc(50%-0.5rem)]">
                <Label required>Current Password</Label>
                <PasswordField
                  id="profile-current-password"
                  value={passwords.current}
                  onChange={(event) =>
                    setPasswords((current) => ({ ...current, current: event.target.value }))
                  }
                  placeholder="Enter current password"
                  autoComplete="current-password"
                />
              </div>
            </div>

            {profileError && (
              <p className="mt-4 rounded-xl bg-red-bg px-4 py-2.5 text-[13px] font-semibold text-red-text">
                {profileError}
              </p>
            )}

            <div className="mt-6 flex justify-end">
              <button
                type="submit"
                className="h-11 rounded-xl bg-brand px-8 text-sm font-semibold text-white shadow-md shadow-brand/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark active:scale-95"
              >
                Save
              </button>
            </div>
          </form>

          <form
            onSubmit={updatePassword}
            className="rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-line/70 transition-colors duration-300 sm:p-7"
          >
            <div className="flex items-start gap-4">
              <span className="grid size-12 flex-none place-items-center rounded-xl bg-brand-soft text-brand">
                <Lock size={22} />
              </span>
              <div>
                <h3 className="text-xl font-bold text-ink">Change Password</h3>
                <p className="mt-1 text-[13.5px] text-ink-soft">
                  Update your account password for security
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-4 border-t border-line pt-6">
              <div>
                <Label>Current Password</Label>
                <div className="mt-1.5">
                  <PasswordField
                    id="current-password"
                    value={passwords.current}
                    onChange={(event) =>
                      setPasswords((current) => ({ ...current, current: event.target.value }))
                    }
                    placeholder="Enter current password"
                    autoComplete="current-password"
                  />
                </div>
              </div>

              <div>
                <Label>New Password</Label>
                <div className="mt-1.5">
                  <PasswordField
                    id="new-password"
                    value={passwords.next}
                    onChange={(event) =>
                      setPasswords((current) => ({ ...current, next: event.target.value }))
                    }
                    placeholder="Min 8 characters"
                    autoComplete="new-password"
                  />
                </div>
              </div>

              <div>
                <Label>Confirm New Password</Label>
                <div className="mt-1.5">
                  <PasswordField
                    id="confirm-password"
                    value={passwords.confirm}
                    onChange={(event) =>
                      setPasswords((current) => ({ ...current, confirm: event.target.value }))
                    }
                    placeholder="Re-enter new password"
                    autoComplete="new-password"
                  />
                </div>
              </div>

              {passwordError && (
                <p className="rounded-xl bg-red-bg px-4 py-2.5 text-[13px] font-semibold text-red-text">
                  {passwordError}
                </p>
              )}

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  className="flex h-11 items-center gap-2 rounded-xl bg-brand px-6 text-sm font-semibold text-white shadow-md shadow-brand/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark active:scale-95"
                >
                  <Lock size={16} />
                  Update Password
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
