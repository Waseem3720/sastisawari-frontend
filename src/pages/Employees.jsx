import { useRef, useState } from "react";
import { useRemoteList } from "../api/collection.js";
import { confirmDelete } from "../store/confirmStore.js";
import { Link } from "react-router-dom";
import { Eye, EyeOff, Pencil, Plus, Trash2, Upload, User, X, Users } from "lucide-react";
import Dropdown from "../components/Dropdown.jsx";
import PhoneField from "../components/PhoneField.jsx";
import PageHero from "../components/PageHero.jsx";
import { showToast } from "../store/toastStore.js";
import { employeeRoleOptions } from "../config/options.js";

const inputClass =
  "h-12 w-full rounded-xl border border-line bg-input px-4 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 placeholder:text-ink-muted";

function PasswordInput({ value, onChange, placeholder }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="flex h-12 items-center rounded-xl border border-line bg-input pr-3 transition focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
      <input
        type={visible ? "text" : "password"}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete="new-password"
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

function EmployeeModal({ mode, employee, employees, onClose, onSave }) {
  const isEdit = mode === "edit";
  const fileRef = useRef(null);

  const [form, setForm] = useState({
    firstName: employee?.firstName ?? "",
    lastName: employee?.lastName ?? "",
    phone: employee?.phone ?? "",
    email: employee?.email ?? "",
    password: "",
    confirmPassword: "",
    role: employee?.role ?? "",
    avatar: employee?.avatar ?? "",
  });
  const [error, setError] = useState("");

  const setField = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const pickAvatar = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () =>
      setForm((current) => ({ ...current, avatar: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const submit = (event) => {
    event.preventDefault();
    setError("");

    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError("First name and last name are required.");
      return;
    }
    if (!form.phone.trim()) {
      setError("Phone number is required.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (
      employees.some(
        (item) =>
          item.id !== employee?.id &&
          item.email.toLowerCase() === form.email.trim().toLowerCase()
      )
    ) {
      setError("This email is already used by another employee.");
      return;
    }
    if (!form.role) {
      setError("Please select a role.");
      return;
    }
    if (!isEdit || form.password || form.confirmPassword) {
      if (form.password.length < 6) {
        setError("Password must be at least 6 characters.");
        return;
      }
      if (form.password !== form.confirmPassword) {
        setError("Password and confirm password do not match.");
        return;
      }
    }

    onSave({
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      role: form.role,
      avatar: form.avatar,
    });

    showToast(isEdit ? "Employee updated successfully" : "Employee added successfully");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <form
        onSubmit={submit}
        className="max-h-[92vh] w-full max-w-[760px] animate-pop overflow-y-auto rounded-2xl bg-surface shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-input px-6 py-4">
          <h3 className="text-lg font-bold text-ink">{isEdit ? "Edit User" : "Add User"}</h3>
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
              className="flex w-[300px] flex-col items-center justify-center gap-1 rounded-xl bg-input px-4 py-5 text-center transition hover:bg-hover"
            >
              {form.avatar ? (
                <img
                  src={form.avatar}
                  alt="Employee profile"
                  className="size-14 rounded-full object-cover"
                />
              ) : (
                <Upload size={22} className="text-ink-soft" />
              )}
              <span className="mt-1 text-[13px] font-semibold text-ink">
                Upload the Employee Profile
              </span>
              <span className="text-[11px] font-medium text-brand">image must be a .jpg, .jpeg</span>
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

            <div>
              <span className="text-[13px] font-semibold text-ink">Phone Number</span>
              <PhoneField
                value={form.phone}
                onChange={setField("phone")}
                className="mt-1.5"
                placeholder="Enter Phone number"
              />
            </div>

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
              <span className="text-[13px] font-semibold text-ink">Password</span>
              <div className="mt-1.5">
                <PasswordInput
                  value={form.password}
                  onChange={setField("password")}
                  placeholder={isEdit ? "Leave blank to keep current" : "Enter Password"}
                />
              </div>
            </div>

            <div>
              <span className="text-[13px] font-semibold text-ink">Confirm Password</span>
              <div className="mt-1.5">
                <PasswordInput
                  value={form.confirmPassword}
                  onChange={setField("confirmPassword")}
                  placeholder={isEdit ? "Leave blank to keep current" : "Enter Confirm Password"}
                />
              </div>
            </div>

            <div className="sm:col-span-1">
              <span className="text-[13px] font-semibold text-ink">Role</span>
              <Dropdown
                value={form.role}
                options={employeeRoleOptions}
                onChange={(role) => setForm((current) => ({ ...current, role }))}
                placeholder="Select Role"
                variant="filled"
                className="mt-1.5"
              />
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

function EmployeeDetails({ employee, onClose }) {
  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <div className="w-full max-w-[480px] animate-pop overflow-hidden rounded-2xl bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-line bg-input px-6 py-4">
          <h3 className="text-lg font-bold text-ink">Employee Details</h3>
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
            {employee.avatar ? (
              <img
                src={employee.avatar}
                alt={`${employee.firstName} ${employee.lastName}`}
                className="size-16 rounded-full object-cover"
              />
            ) : (
              <span className="grid size-16 flex-none place-items-center rounded-full bg-avatar text-ink-muted">
                <User size={30} />
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-lg font-bold text-ink">
                {employee.firstName} {employee.lastName}
              </p>
              <span className="mt-1 inline-flex rounded-full bg-brand-soft px-2.5 py-0.5 text-[12px] font-semibold text-brand">
                {employee.role}
              </span>
            </div>
          </div>

          <dl className="mt-6 space-y-3.5 border-t border-line pt-5 text-sm">
            {[
              ["Email", employee.email],
              ["Phone Number", employee.phone],
              ["Role", employee.role],
              ["Created At", employee.createdAt],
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

export default function Employees() {
  const [employees, setEmployees, listStatus] = useRemoteList("/admin/employees");
  const [modal, setModal] = useState(null);
  const [viewEmployee, setViewEmployee] = useState(null);

  const saveEmployee = (values) =>
    setEmployees((current) => {
      if (modal.mode === "edit") {
        return current.map((item) =>
          item.id === modal.employee.id ? { ...item, ...values } : item
        );
      }

      return [
        {
          ...values,
          id: `emp-${Date.now().toString(36)}`,
          createdAt: new Date().toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "long",
            year: "numeric",
          }),
        },
        ...current,
      ];
    });

  const removeEmployee = (id) => {
    setEmployees((current) => current.filter((item) => item.id !== id));
    showToast("Employee deleted", "error");
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Employees" icon={Users} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
        <button
            type="button"
            onClick={() => setModal({ mode: "add" })}
            className="flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white shadow-md shadow-brand/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark active:scale-95"
          >
            <Plus size={17} />
            Add Employee
          </button>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[980px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {["Profile", "Name", "Email", "Phone Number", "Role", "Actions"].map((label) => (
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
              {employees.map((employee) => (
                <tr key={employee.id} className="transition hover:bg-hover">
                  <td className="border-b border-line-soft px-4 py-3">
                    {employee.avatar ? (
                      <img
                        src={employee.avatar}
                        alt={`${employee.firstName} ${employee.lastName}`}
                        className="size-11 rounded-full object-cover"
                      />
                    ) : (
                      <span className="grid size-11 place-items-center rounded-full bg-avatar text-ink-muted">
                        <User size={22} />
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 font-semibold text-ink">
                    {employee.firstName} {employee.lastName}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {employee.email}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {employee.phone}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3">
                    <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[12px] font-semibold text-brand">
                      {employee.role}
                    </span>
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setViewEmployee(employee)}
                        aria-label={`View ${employee.firstName}`}
                        className="grid size-9 place-items-center rounded-xl text-ink-soft transition hover:bg-input hover:text-brand active:scale-95"
                      >
                        <Eye size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setModal({ mode: "edit", employee })}
                        aria-label={`Edit ${employee.firstName}`}
                        className="grid size-9 place-items-center rounded-xl text-ink-soft transition hover:bg-input hover:text-ink active:scale-95"
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmDelete(() => removeEmployee(employee.id), "Delete this employee?")}
                        aria-label={`Delete ${employee.firstName}`}
                        className="grid size-9 place-items-center rounded-xl text-brand transition hover:bg-brand-soft active:scale-95"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {employees.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-14 text-center text-sm text-ink-muted">
                    No employees yet. Use “Add Employee” to create one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {modal && (
        <EmployeeModal
          mode={modal.mode}
          employee={modal.employee}
          employees={employees}
          onClose={() => setModal(null)}
          onSave={saveEmployee}
        />
      )}

      {viewEmployee && (
        <EmployeeDetails employee={viewEmployee} onClose={() => setViewEmployee(null)} />
      )}
    </div>
  );
}
