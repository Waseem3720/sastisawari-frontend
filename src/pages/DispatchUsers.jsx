import { useMemo, useRef, useState } from "react";
import { useRemoteList } from "../api/collection.js";
import { confirmDelete } from "../store/confirmStore.js";
import { Link } from "react-router-dom";
import { Eye, EyeOff, Plus, Search, Trash2, Upload, User, X, Headphones } from "lucide-react";
import Dropdown from "../components/Dropdown.jsx";
import Pagination from "../components/Pagination.jsx";
import PhoneField from "../components/PhoneField.jsx";
import PageHero from "../components/PageHero.jsx";
import { showToast } from "../store/toastStore.js";
import { perPageOptions } from "../config/options.js";

const inputClass =
  "h-12 w-full rounded-xl border border-line bg-input px-4 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 placeholder:text-ink-muted";

function PasswordInput({ value, onChange, placeholder, autoComplete }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="flex h-12 items-center rounded-xl border border-line bg-input pr-3 transition focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
      <input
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

function AddDispatchUserModal({ onClose, onAdd, users }) {
  const fileRef = useRef(null);

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    avatar: "",
  });
  const [error, setError] = useState("");

  const setField = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const pickAvatar = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => setForm((current) => ({ ...current, avatar: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const submit = (event) => {
    event.preventDefault();
    setError("");

    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError("First name and last name are required.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (
      users.some(
        (user) => user.email.toLowerCase() === form.email.trim().toLowerCase()
      )
    ) {
      setError("This email is already used by another dispatch user.");
      return;
    }
    if (!form.phone.trim()) {
      setError("Phone number is required.");
      return;
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Password and confirm password do not match.");
      return;
    }

    onAdd({
      id: `dis-${Date.now().toString(36)}`,
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      active: true,
      createdAt: new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      avatar: form.avatar,
    });

    showToast("Dispatch user added successfully");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <form
        onSubmit={submit}
        className="max-h-[92vh] w-full max-w-[720px] animate-pop overflow-y-auto rounded-2xl bg-surface shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-input px-6 py-4">
          <h3 className="text-lg font-bold text-ink">Add Dispatch User</h3>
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
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex w-[150px] flex-col items-center justify-center gap-1 rounded-xl bg-input px-4 py-5 text-center transition hover:bg-hover"
            >
              {form.avatar ? (
                <img
                  src={form.avatar}
                  alt="Dispatch user profile"
                  className="size-14 rounded-full object-cover"
                />
              ) : (
                <Upload size={22} className="text-ink-soft" />
              )}
              <span className="mt-1 text-[13px] font-semibold text-ink">Upload Profile</span>
              <span className="text-[11px] font-medium text-brand">jpg / jpeg / .png</span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={pickAvatar}
              className="hidden"
            />
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-[13px] font-semibold text-ink">First Name</span>
              <input
                type="text"
                value={form.firstName}
                onChange={setField("firstName")}
                placeholder="Enter First Name"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Last Name</span>
              <input
                type="text"
                value={form.lastName}
                onChange={setField("lastName")}
                placeholder="Enter Last Name"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Email</span>
              <input
                type="email"
                value={form.email}
                onChange={setField("email")}
                placeholder="Enter Email"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <div>
              <span className="text-[13px] font-semibold text-ink">Phone Number</span>
              <PhoneField
                value={form.phone}
                onChange={setField("phone")}
                className="mt-1.5"
                placeholder="Enter Phone number"
              />
            </div>

            <div>
              <span className="text-[13px] font-semibold text-ink">Password</span>
              <div className="mt-1.5">
                <PasswordInput
                  value={form.password}
                  onChange={setField("password")}
                  placeholder="Enter Password"
                  autoComplete="new-password"
                />
              </div>
            </div>

            <div>
              <span className="text-[13px] font-semibold text-ink">Confirm Password</span>
              <div className="mt-1.5">
                <PasswordInput
                  value={form.confirmPassword}
                  onChange={setField("confirmPassword")}
                  placeholder="Confirm Password"
                  autoComplete="new-password"
                />
              </div>
            </div>
          </div>

          {error && (
            <p className="mt-4 rounded-xl bg-red-bg px-4 py-2.5 text-[13px] font-semibold text-red-text">
              {error}
            </p>
          )}
        </div>

        <div className="sticky bottom-0 flex items-center justify-end gap-3 border-t border-line bg-surface px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl bg-input px-6 text-sm font-semibold text-ink transition hover:bg-line"
          >
            Close
          </button>
          <button
            type="submit"
            className="h-11 rounded-xl bg-brand px-8 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
          >
            Save
          </button>
        </div>
      </form>
    </div>
  );
}

function DispatchUserDetails({ user, onClose }) {
  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <div className="w-full max-w-[480px] animate-pop overflow-hidden rounded-2xl bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-line bg-input px-6 py-4">
          <h3 className="text-lg font-bold text-ink">Dispatch User Details</h3>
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
          <div className="flex items-center gap-4">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={`${user.firstName} ${user.lastName}`}
                className="size-16 rounded-full object-cover"
              />
            ) : (
              <span className="grid size-16 flex-none place-items-center rounded-full bg-avatar text-ink-muted">
                <User size={30} />
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-lg font-bold text-ink">
                {user.firstName} {user.lastName}
              </p>
              <span
                className={`mt-1 inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                  user.active ? "bg-green-bg text-green-text" : "bg-red-bg text-red-text"
                }`}
              >
                {user.active ? "Active" : "Inactive"}
              </span>
            </div>
          </div>

          <dl className="mt-6 space-y-3.5 border-t border-line pt-5 text-sm">
            {[
              ["Email", user.email],
              ["Phone Number", user.phone],
              ["Role", "Dispatcher"],
              ["Created At", user.createdAt],
            ].map(([label, value]) => (
              <div key={label} className="flex items-start justify-between gap-4">
                <dt className="font-semibold text-ink-soft">{label}</dt>
                <dd className="text-right font-medium text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="flex justify-end border-t border-line bg-surface px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl bg-input px-6 text-sm font-semibold text-ink transition hover:bg-line"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DispatchUsers() {
  const [users, setUsers, listStatus] = useRemoteList("/admin/dispatch/users");
  const [query, setQuery] = useState("");
  const [perPage, setPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [addOpen, setAddOpen] = useState(false);
  const [viewUser, setViewUser] = useState(null);

  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase();
    if (!text) return users;

    return users.filter((user) =>
      `${user.firstName} ${user.lastName}`.toLowerCase().includes(text) ||
      user.email.toLowerCase().includes(text) ||
      user.phone.toLowerCase().includes(text)
    );
  }, [users, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const currentPage = Math.min(page, totalPages);
  const visibleRows = filtered.slice(
    (currentPage - 1) * perPage,
    (currentPage - 1) * perPage + perPage
  );

  const toggleActive = (id) =>
    setUsers((current) =>
      current.map((user) => (user.id === id ? { ...user, active: !user.active } : user))
    );

  const removeUser = (id) => {
    setUsers((current) => current.filter((user) => user.id !== id));
    showToast("Dispatch user deleted", "error");
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Dispatch Users" icon={Headphones} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex h-12 w-[190px] items-center gap-2 rounded-xl bg-input px-4 transition focus-within:ring-2 focus-within:ring-brand/20 sm:w-[230px]">
              <input
                type="text"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                placeholder="Search here"
                aria-label="Search dispatch users"
                className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
              />
              <Search size={18} className="flex-none text-ink-muted" />
            </div>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2.5">
            <Dropdown
              value={perPage}
              options={perPageOptions}
              onChange={(value) => {
                setPerPage(Number(value));
                setPage(1);
              }}
              className="w-[96px] sm:w-[104px]"
            />

            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="flex h-12 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-md shadow-brand/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark active:scale-95"
            >
              <Plus size={17} />
              Add Dispatch User
            </button>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[980px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {["Profile", "Name", "Email", "Phone Number", "Created At", "Status", "Action"].map(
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
              {visibleRows.map((user) => (
                <tr key={user.id} className="transition hover:bg-hover">
                  <td className="border-b border-line-soft px-4 py-3">
                    {user.avatar ? (
                      <img
                        src={user.avatar}
                        alt={`${user.firstName} ${user.lastName}`}
                        className="size-11 rounded-full object-cover"
                      />
                    ) : (
                      <span className="grid size-11 place-items-center rounded-full bg-avatar text-ink-muted">
                        <User size={22} />
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 font-semibold text-ink">
                    {user.firstName} {user.lastName}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {user.email}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {user.phone}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink-soft">
                    {user.createdAt}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleActive(user.id)}
                      role="switch"
                      aria-checked={user.active}
                      aria-label={`Active status for ${user.firstName} ${user.lastName}`}
                      className={`relative inline-flex h-6 w-11 flex-none items-center rounded-full px-0.5 transition-colors duration-300 ${
                        user.active ? "bg-brand" : "bg-line"
                      }`}
                    >
                      <span
                        className={`block size-5 rounded-full bg-surface shadow-sm transition-transform duration-300 ${
                          user.active ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setViewUser(user)}
                        aria-label={`View ${user.firstName}`}
                        className="grid size-9 place-items-center rounded-xl text-ink-soft transition hover:bg-input hover:text-brand active:scale-95"
                      >
                        <Eye size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmDelete(() => removeUser(user.id), "Delete this dispatch user?")}
                        aria-label={`Delete ${user.firstName}`}
                        className="grid size-9 place-items-center rounded-xl text-brand transition hover:bg-brand-soft active:scale-95"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {visibleRows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-14 text-center text-sm text-ink-muted">
                    No Data available
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
      </section>

      {addOpen && (
        <AddDispatchUserModal
          users={users}
          onClose={() => setAddOpen(false)}
          onAdd={(user) => setUsers((current) => [user, ...current])}
        />
      )}

      {viewUser && (
        <DispatchUserDetails user={viewUser} onClose={() => setViewUser(null)} />
      )}
    </div>
  );
}
