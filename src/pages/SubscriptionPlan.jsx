import { useState } from "react";
import { CreditCard, Pencil, Plus, RefreshCw, Trash2, X } from "lucide-react";
import { api } from "../api/client.js";
import { useRemoteList } from "../api/collection.js";
import PageHero from "../components/PageHero.jsx";
import { confirmDelete } from "../store/confirmStore.js";
import { showToast } from "../store/toastStore.js";
import { formatBookingDate, formatRs } from "../utils/format.js";

const inputClass =
  "h-12 w-full rounded-xl border border-line bg-surface px-4 text-sm text-ink outline-none transition focus:border-brand placeholder:text-ink-muted";

function formatDuration(plan) {
  const hours = Number(plan?.duration_hours);
  if (Number.isFinite(hours) && hours > 0) {
    return `${hours} hour${hours === 1 ? "" : "s"}`;
  }
  const days = Number(plan?.duration_days);
  if (Number.isFinite(days) && days > 0) {
    return `${days} day${days === 1 ? "" : "s"}`;
  }
  return "Invalid duration";
}

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return formatBookingDate(d);
}

function StatusSwitch({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      onClick={onChange}
      disabled={disabled}
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`relative inline-flex h-6 w-11 flex-none items-center rounded-full px-0.5 transition-colors duration-300 disabled:opacity-50 ${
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
  const initialUnit = Number(plan?.duration_hours) > 0 ? "hours" : "days";
  const initialDurationValue =
    initialUnit === "hours"
      ? String(plan?.duration_hours ?? "")
      : plan?.duration_days != null && Number(plan.duration_days) > 0
        ? String(plan.duration_days)
        : "";

  const [form, setForm] = useState({
    name: plan?.name ?? "",
    description: plan?.description ?? "",
    price_pkr: plan?.price_pkr != null ? String(plan.price_pkr) : "",
    durationUnit: initialUnit,
    durationValue: initialDurationValue,
    max_bookings: plan?.max_bookings != null ? String(plan.max_bookings) : "-1",
    plan_type: plan?.plan_type ?? "paid",
    is_active: plan?.is_active ?? true,
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const setField = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    const cleanName = form.name.trim();
    if (!cleanName) {
      setError("Plan name is required.");
      return;
    }

    if (form.price_pkr === "" || Number.isNaN(Number(form.price_pkr)) || Number(form.price_pkr) < 0) {
      setError("Please enter a valid non-negative price in PKR.");
      return;
    }

    const durationNum = Number(form.durationValue);
    if (
      form.durationValue === "" ||
      !Number.isInteger(durationNum) ||
      durationNum < 1
    ) {
      setError(
        `Please enter a positive integer duration in ${form.durationUnit === "hours" ? "hours" : "days"}.`
      );
      return;
    }

    const bookingsNum = Number(form.max_bookings);
    if (
      form.max_bookings === "" ||
      !Number.isInteger(bookingsNum) ||
      (bookingsNum !== -1 && bookingsNum < 1)
    ) {
      setError("Max bookings must be -1 (unlimited) or a positive integer.");
      return;
    }

    const payload = {
      name: cleanName,
      description: form.description.trim() || null,
      price_pkr: Number(Number(form.price_pkr).toFixed(2)),
      duration_days: form.durationUnit === "days" ? durationNum : 0,
      duration_hours: form.durationUnit === "hours" ? durationNum : null,
      max_bookings: bookingsNum,
      plan_type: form.plan_type,
      is_active: Boolean(form.is_active),
    };

    setSubmitting(true);
    try {
      await onSave(payload);
      onClose();
    } catch (err) {
      setError(err.message || "Failed to save subscription plan.");
    } finally {
      setSubmitting(false);
    }
  };

  const previewDuration =
    Number.isInteger(Number(form.durationValue)) && Number(form.durationValue) > 0
      ? `${Number(form.durationValue)} ${form.durationUnit === "hours" ? "hour(s)" : "day(s)"}`
      : "—";

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <form
        onSubmit={submit}
        className="max-h-[92vh] w-full max-w-[880px] animate-pop overflow-y-auto rounded-2xl bg-surface shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-input px-7 py-5">
          <h3 className="text-xl font-bold text-ink">
            {isEdit ? "Edit Subscription Plan" : "Add Subscription Plan"}
          </h3>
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
          <p className="text-[13.5px] font-medium text-ink-soft">
            Choose either <strong>Days</strong> or <strong>Hours</strong> for plan expiry. Set Max
            Bookings to <strong>-1</strong> for unlimited rides within the active window.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Name</span>
              <input
                type="text"
                value={form.name}
                onChange={setField("name")}
                placeholder="e.g. Daily Pass, 12-Hour Rush Pass"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Price (PKR)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.price_pkr}
                onChange={setField("price_pkr")}
                placeholder="e.g. 200"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="text-[13px] font-semibold text-ink">Description</span>
              <input
                type="text"
                value={form.description}
                onChange={setField("description")}
                placeholder="Enter Description (optional)"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <div>
              <span className="text-[13px] font-semibold text-ink">Duration Unit</span>
              <div className="mt-2.5 flex items-center gap-6">
                {[
                  { id: "days", label: "Days" },
                  { id: "hours", label: "Hours" },
                ].map((opt) => (
                  <label
                    key={opt.id}
                    className="flex cursor-pointer items-center gap-2 text-[14.5px] font-medium text-ink"
                  >
                    <input
                      type="radio"
                      name="durationUnit"
                      value={opt.id}
                      checked={form.durationUnit === opt.id}
                      onChange={() =>
                        setForm((current) => ({ ...current, durationUnit: opt.id }))
                      }
                      className="size-[18px] cursor-pointer accent-brand"
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
            </div>

            <label className="block">
              <span className="text-[13px] font-semibold text-ink">
                Duration ({form.durationUnit === "hours" ? "Hours" : "Days"})
              </span>
              <input
                type="number"
                min="1"
                step="1"
                value={form.durationValue}
                onChange={setField("durationValue")}
                placeholder={form.durationUnit === "hours" ? "e.g. 12 or 24" : "e.g. 1, 7, 30"}
                className={`mt-1.5 ${inputClass}`}
              />
              <span className="mt-1 block text-[11.5px] text-ink-soft">
                Expires after: <strong>{previewDuration}</strong>
              </span>
            </label>

            <div>
              <span className="text-[13px] font-semibold text-ink">Plan Type</span>
              <div className="mt-3 flex flex-wrap items-center gap-6">
                {[
                  { id: "paid", label: "Paid" },
                  { id: "promotional", label: "Promotional" },
                  { id: "free", label: "Free" },
                ].map((opt) => (
                  <label
                    key={opt.id}
                    className="flex cursor-pointer items-center gap-2 text-[14.5px] font-medium text-ink"
                  >
                    <input
                      type="radio"
                      name="plan_type"
                      value={opt.id}
                      checked={form.plan_type === opt.id}
                      onChange={() =>
                        setForm((current) => ({ ...current, plan_type: opt.id }))
                      }
                      className="size-[18px] cursor-pointer accent-brand"
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <span className="text-[13px] font-semibold text-ink">Active Status</span>
              <div className="mt-3 flex items-center gap-3">
                <StatusSwitch
                  checked={form.is_active}
                  onChange={() =>
                    setForm((current) => ({ ...current, is_active: !current.is_active }))
                  }
                  label="Plan status"
                />
                <span className="text-xs font-semibold text-ink-soft">
                  {form.is_active ? "Visible to drivers" : "Hidden / Inactive"}
                </span>
              </div>
            </div>
          </div>

          <h4 className="mt-7 text-lg font-bold text-ink">Features</h4>

          <label className="mt-3 block">
            <span className="text-[13px] font-semibold text-ink">
              Max Bookings (-1 for Unlimited)
            </span>
            <input
              type="number"
              min="-1"
              step="1"
              value={form.max_bookings}
              onChange={setField("max_bookings")}
              placeholder="e.g. -1 or 15"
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
            disabled={submitting}
            className="h-11 rounded-xl bg-input px-6 text-sm font-semibold text-ink transition hover:bg-line"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="h-11 rounded-xl bg-brand px-8 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95 disabled:opacity-60"
          >
            {submitting ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function SubscriptionPlan() {
  const [plans, , listStatus] = useRemoteList("/admin/subscriptions/plans");
  const [modal, setModal] = useState(null);
  const [busyId, setBusyId] = useState("");

  const savePlan = async (payload) => {
    if (modal.mode === "edit") {
      await api.put(`/admin/subscriptions/plans/${encodeURIComponent(modal.plan.id)}`, payload);
      showToast("Subscription plan updated successfully");
    } else {
      await api.post("/admin/subscriptions/plans", payload);
      showToast("Subscription plan added successfully");
    }
    await listStatus.reload();
  };

  const toggleStatus = async (plan) => {
    setBusyId(plan.id);
    try {
      await api.put(`/admin/subscriptions/plans/${encodeURIComponent(plan.id)}`, {
        is_active: !plan.is_active,
      });
      await listStatus.reload();
      showToast(`Plan ${!plan.is_active ? "enabled" : "disabled"}`);
    } catch (err) {
      showToast(err.message || "Failed to update plan status", "error");
    } finally {
      setBusyId("");
    }
  };

  const removePlan = async (id) => {
    setBusyId(id);
    try {
      await api.delete(`/admin/subscriptions/plans/${encodeURIComponent(id)}`);
      await listStatus.reload();
      showToast("Subscription plan deleted");
    } catch (err) {
      showToast(err.message || "Failed to delete subscription plan", "error");
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Subscription Plan" icon={CreditCard} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setModal({ mode: "add" })}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
            >
              <Plus size={17} />
              Add Subscription
            </button>
            <button
              type="button"
              onClick={() => listStatus.reload()}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold text-ink transition hover:bg-hover active:scale-95"
            >
              <RefreshCw size={16} className={listStatus.loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>
          <p className="text-xs font-semibold text-ink-soft">
            {plans.length} subscription plan{plans.length === 1 ? "" : "s"}
          </p>
        </div>

        {listStatus.error && (
          <div className="mt-4 rounded-xl bg-red-bg px-4 py-3 text-sm font-medium text-red-text">
            {listStatus.error}
          </div>
        )}

        <div className="mt-6 overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[1040px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {[
                  "Name",
                  "Description",
                  "Price",
                  "Duration",
                  "Max Bookings",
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
                    <span className="line-clamp-2 block max-w-[330px]">
                      {plan.description || "—"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-4 font-semibold text-ink">
                    {formatRs(plan.price_pkr)}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-4 text-ink">
                    {formatDuration(plan)}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-4 text-ink">
                    {Number(plan.max_bookings) === -1 ? "Unlimited" : plan.max_bookings}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-4 capitalize text-ink">
                    {plan.plan_type || "paid"}
                  </td>
                  <td className="border-b border-line-soft px-4 py-4">
                    <StatusSwitch
                      checked={Boolean(plan.is_active)}
                      disabled={busyId === plan.id}
                      onChange={() => toggleStatus(plan)}
                      label={`Status for ${plan.name}`}
                    />
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-4 text-ink-soft">
                    {formatDate(plan.created_at)}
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
                        disabled={busyId === plan.id}
                        onClick={() =>
                          confirmDelete(
                            () => removePlan(plan.id),
                            "Delete this subscription plan?"
                          )
                        }
                        aria-label={`Delete ${plan.name}`}
                        className="grid size-9 place-items-center rounded-xl text-brand transition hover:bg-brand-soft active:scale-95 disabled:opacity-50"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {listStatus.loading && plans.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-ink-muted">
                    Loading subscription plans...
                  </td>
                </tr>
              )}

              {!listStatus.loading && plans.length === 0 && (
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
