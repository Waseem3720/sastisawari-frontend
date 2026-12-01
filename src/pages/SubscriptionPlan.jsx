import { useState } from "react";
import { useRemoteList } from "../api/collection.js";
import PageHero from "../components/PageHero.jsx";
import { confirmDelete } from "../store/confirmStore.js";
import { Link } from "react-router-dom";
import { Pencil, Plus, Star, Trash2, X, CreditCard } from "lucide-react";
import { showToast } from "../store/toastStore.js";
import { formatBookingDate, formatRs } from "../utils/format.js";

const inputClass =
  "h-12 w-full rounded-xl border border-line bg-surface px-4 text-sm text-ink outline-none transition focus:border-brand placeholder:text-ink-muted";

function StatusSwitch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      onClick={onChange}
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`relative inline-flex h-6 w-11 flex-none items-center rounded-full px-0.5 transition-colors duration-300 ${
        checked ? "bg-brand" : "bg-line"
      }`}
    >
      <span
        className={`block size-5 rounded-full bg-surface shadow-sm transition-transform duration-300 ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}

function PlanModal({ mode, plan, onClose, onSave }) {
  const isEdit = mode === "edit";

  const [form, setForm] = useState({
    name: plan?.name ?? "",
    description: plan?.description ?? "",
    price: plan?.price ?? "",
    expireDays: plan?.expireDays ?? "",
    bookings: plan?.bookings ?? "",
    type: plan?.type ?? "Free",
    active: plan?.active ?? false,
  });
  const [error, setError] = useState("");

  const setField = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = (event) => {
    event.preventDefault();
    setError("");

    if (!form.name.trim()) {
      setError("Plan name is required.");
      return;
    }
    if (form.price === "" || Number.isNaN(Number(form.price)) || Number(form.price) < 0) {
      setError("Please enter a valid price.");
      return;
    }
    if (form.expireDays === "" || Number.isNaN(Number(form.expireDays))) {
      setError("Please enter expire days (-1 for unlimited).");
      return;
    }
    if (form.bookings === "" || Number.isNaN(Number(form.bookings))) {
      setError("Please enter number of bookings (-1 for unlimited).");
      return;
    }

    onSave({
      name: form.name.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      expireDays: Number(form.expireDays),
      bookings: Number(form.bookings),
      type: form.type,
      active: form.active,
      createdAt: plan?.createdAt ?? formatBookingDate(new Date()).split(" ").slice(0, 3).join(" "),
      subscribers: plan?.subscribers ?? 0,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <form
        onSubmit={submit}
        className="max-h-[92vh] w-full max-w-[880px] animate-pop overflow-y-auto rounded-2xl bg-surface shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-input px-7 py-5">
          <h3 className="text-xl font-bold text-ink">Subscription Plan</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-hover hover:text-ink"
          >
            <X size={22} />
          </button>
        </div>

        <div className="px-7 py-6">
          <p className="text-[14px] font-medium text-brand">
            If -1 is added, the Bookings and Expiry Days will be set to unlimited.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Name</span>
              <input
                type="text"
                value={form.name}
                onChange={setField("name")}
                placeholder="Enter Name"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Price</span>
              <input
                type="number"
                min="0"
                value={form.price}
                onChange={setField("price")}
                placeholder="Enter Price"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="text-[13px] font-semibold text-ink">Description</span>
              <input
                type="text"
                value={form.description}
                onChange={setField("description")}
                placeholder="Enter Description"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Expire Days</span>
              <input
                type="number"
                value={form.expireDays}
                onChange={setField("expireDays")}
                placeholder="ex. 30"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <div>
              <span className="text-[13px] font-semibold text-ink">Type</span>
              <div className="mt-3 flex items-center gap-7">
                {["Free", "Paid"].map((type) => (
                  <label
                    key={type}
                    className="flex cursor-pointer items-center gap-2 text-[15px] font-medium text-ink"
                  >
                    <input
                      type="radio"
                      name="planType"
                      value={type}
                      checked={form.type === type}
                      onChange={() => setForm((current) => ({ ...current, type }))}
                      className="size-[18px] cursor-pointer accent-brand"
                    />
                    {type}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <span className="text-[13px] font-semibold text-ink">Status</span>
              <div className="mt-3">
                <StatusSwitch
                  checked={form.active}
                  onChange={() => setForm((current) => ({ ...current, active: !current.active }))}
                  label="Plan status"
                />
              </div>
            </div>
          </div>

          <h4 className="mt-7 text-lg font-bold text-ink">Features</h4>

          <label className="mt-3 block">
            <span className="text-[13px] font-semibold text-ink">Number of Bookings</span>
            <input
              type="number"
              value={form.bookings}
              onChange={setField("bookings")}
              placeholder="ex. 3"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          {error && (
            <p className="mt-4 rounded-xl bg-red-bg px-4 py-2.5 text-[13px] font-semibold text-red-text">
              {error}
            </p>
          )}
        </div>

        <div className="sticky bottom-0 flex items-center justify-end gap-3 border-t border-line bg-surface px-7 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl bg-input px-6 text-sm font-semibold text-ink transition hover:bg-line"
          >
            Cancel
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

export default function SubscriptionPlan() {
  const [plans, setPlans, listStatus] = useRemoteList("/admin/subscriptions/plans");
  const [modal, setModal] = useState(null);

  const savePlan = (values) => {
    setPlans((current) => {
      if (modal.mode === "edit") {
        return current.map((plan) =>
          plan.id === modal.plan.id ? { ...plan, ...values } : plan
        );
      }

      return [...current, { ...values, id: `sub-plan-${Date.now().toString(36)}` }];
    });

    showToast(
      modal.mode === "edit"
        ? "Subscription plan updated successfully"
        : "Subscription plan added successfully"
    );
  };

  const removePlan = (id) => {
    setPlans((current) => current.filter((plan) => plan.id !== id));
    showToast("Subscription plan deleted", "error");
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Subscription Plan" icon={CreditCard} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
        <button
            type="button"
            onClick={() => setModal({ mode: "add" })}
            className="flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white shadow-md shadow-brand/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark active:scale-95"
          >
            <Plus size={17} />
            Add Subscription
          </button>
        </div>

        <div className="mt-6 rounded-2xl border border-line p-5">
          <h3 className="text-lg font-bold text-ink">Overview</h3>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className="flex items-center gap-3 rounded-xl bg-input px-4 py-4 transition-colors duration-300"
              >
                <span className="grid size-11 flex-none place-items-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-white">
                  <Star size={22} fill="currentColor" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-bold text-ink">{plan.name}</p>
                  <p className="mt-0.5 text-[13.5px] font-semibold text-ink-soft">
                    {formatRs(plan.price)}
                  </p>
                  <p className="mt-0.5 truncate text-[12.5px] text-ink-muted">
                    Total Subscribers : {plan.subscribers}
                  </p>
                </div>
              </div>
            ))}

            {plans.length === 0 && (
              <p className="col-span-full py-4 text-sm text-ink-muted">
                No subscription plans yet.
              </p>
            )}
          </div>
        </div>

        <div className="mt-5 overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[1180px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {[
                  "Name",
                  "Description",
                  "Price",
                  "Expire Days",
                  "Bookings",
                  "Type",
                  "Status",
                  "Created Date",
                  "Actions",
                ].map((label) => (
                  <th
                    key={label}
                    className="whitespace-nowrap bg-table-head px-4 py-3.5 text-left font-semibold text-ink last:text-left"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {plans.map((plan) => (
                <tr key={plan.id} className="transition hover:bg-hover">
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-4 font-semibold text-ink">
                    {plan.name}
                  </td>
                  <td className="border-b border-line-soft px-4 py-4 text-ink-soft">
                    <span className="line-clamp-2 block max-w-[330px]">{plan.description || "—"}</span>
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-4 text-ink">
                    {formatRs(plan.price)}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-4 text-ink">
                    {plan.expireDays}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-4 text-ink">
                    {plan.bookings}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-4 text-ink">
                    {plan.type}
                  </td>
                  <td className="border-b border-line-soft px-4 py-4">
                    <StatusSwitch
                      checked={plan.active}
                      onChange={() =>
                        setPlans((current) =>
                          current.map((item) =>
                            item.id === plan.id ? { ...item, active: !item.active } : item
                          )
                        )
                      }
                      label={`Status for ${plan.name}`}
                    />
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-4 text-ink-soft">
                    {plan.createdAt}
                  </td>
                  <td className="border-b border-line-soft px-4 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setModal({ mode: "edit", plan })}
                        aria-label={`Edit ${plan.name}`}
                        className="grid size-9 place-items-center rounded-xl text-ink-soft transition hover:bg-input hover:text-ink active:scale-95"
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmDelete(() => removePlan(plan.id), "Delete this subscription plan?")}
                        aria-label={`Delete ${plan.name}`}
                        className="grid size-9 place-items-center rounded-xl text-brand transition hover:bg-brand-soft active:scale-95"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {plans.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-ink-muted">
                    No subscription plans yet. Use “Add Subscription” to create one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {modal && (
        <PlanModal
          mode={modal.mode}
          plan={modal.plan}
          onClose={() => setModal(null)}
          onSave={savePlan}
        />
      )}
    </div>
  );
}
