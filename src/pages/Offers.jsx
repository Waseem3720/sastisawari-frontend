import { useState } from "react";
import { useRemoteList } from "../api/collection.js";
import PageHero from "../components/PageHero.jsx";
import { confirmDelete } from "../store/confirmStore.js";
import { Link } from "react-router-dom";
import { Pencil, Plus, Trash2, X, Ticket } from "lucide-react";
import { showToast } from "../store/toastStore.js";

const inputClass =
  "h-12 w-full rounded-xl border border-line bg-input px-4 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 placeholder:text-ink-muted";

const selectClass =
  "h-12 w-full appearance-none rounded-xl border border-line bg-input px-4 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15";

const commissionTypes = ["Percentage", "Fix"];
const couponTypes = ["Public", "Private"];

function StatusToggle({ checked, label, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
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

function OfferModal({ offer, onClose, onSave }) {
  const isEdit = Boolean(offer);

  const [form, setForm] = useState({
    title: offer?.title ?? "",
    code: offer?.code ?? "",
    minAmount: offer?.minAmount ?? 0,
    amount: offer?.amount ?? 0,
    commissionType: offer?.commissionType ?? "Percentage",
    couponType: offer?.couponType ?? "Public",
    expire: offer?.expire ?? "",
    status: offer?.status ?? true,
  });
  const [error, setError] = useState("");

  const setField = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = (event) => {
    event.preventDefault();
    setError("");

    if (!form.title.trim()) {
      setError("Title is required.");
      return;
    }
    if (!form.code.trim()) {
      setError("Code is required.");
      return;
    }
    if (!form.expire.trim()) {
      setError("Coupon Expire Date is required.");
      return;
    }

    onSave({
      ...form,
      title: form.title.trim(),
      code: form.code.trim().toUpperCase(),
      expire: form.expire.trim(),
      minAmount: Number(form.minAmount) || 0,
      amount: Number(form.amount) || 0,
    });

    showToast(isEdit ? "Coupon updated successfully" : "Coupon added successfully");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <form
        onSubmit={submit}
        className="max-h-[92vh] w-full max-w-[640px] animate-pop overflow-y-auto rounded-2xl bg-surface shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line bg-input px-6 py-4">
          <h3 className="text-lg font-bold text-ink">Offers</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-hover hover:text-ink"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4 px-6 py-6">
          <label className="block">
            <span className="text-[13px] font-semibold text-ink">Title</span>
            <input
              type="text"
              value={form.title}
              onChange={setField("title")}
              placeholder="Enter Title"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-[13px] font-semibold text-ink">Code</span>
            <input
              type="text"
              value={form.code}
              onChange={setField("code")}
              placeholder="Enter Code"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Minimum Amount</span>
              <input
                type="number"
                value={form.minAmount}
                onChange={setField("minAmount")}
                placeholder="0"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Amount</span>
              <input
                type="number"
                value={form.amount}
                onChange={setField("amount")}
                placeholder="0"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Commission Type</span>
              <select
                value={form.commissionType}
                onChange={setField("commissionType")}
                className={`mt-1.5 ${selectClass}`}
              >
                {commissionTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Coupon Type</span>
              <select
                value={form.couponType}
                onChange={setField("couponType")}
                className={`mt-1.5 ${selectClass}`}
              >
                {couponTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="text-[13px] font-semibold text-ink">Coupon Expire Date</span>
            <input
              type="text"
              value={form.expire}
              onChange={setField("expire")}
              placeholder="e.g. 30 December 2026"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <div>
            <span className="text-[13px] font-semibold text-ink">Status</span>
            <div className="mt-2">
              <StatusToggle
                checked={form.status}
                label="Coupon status"
                onChange={() => setForm((current) => ({ ...current, status: !current.status }))}
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-red-bg px-4 py-2.5 text-[13px] font-semibold text-red-text">
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-line px-6 py-4">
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
            {isEdit ? "Edit" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function Offers() {
  const [offers, setOffers, listStatus] = useRemoteList("/admin/offers");
  const [modal, setModal] = useState(null);

  const saveOffer = (values) =>
    setOffers((current) => {
      if (modal.mode === "edit") {
        return current.map((item) => (item.id === modal.offer.id ? { ...item, ...values } : item));
      }
      return [{ ...values, id: `offer-${Date.now().toString(36)}` }, ...current];
    });

  const toggleStatus = (id) =>
    setOffers((current) =>
      current.map((item) => (item.id === id ? { ...item, status: !item.status } : item))
    );

  const removeOffer = (id) => {
    setOffers((current) => current.filter((item) => item.id !== id));
    showToast("Coupon deleted", "error");
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Offers" icon={Ticket} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
        <button
            type="button"
            onClick={() => setModal({ mode: "add" })}
            className="flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white shadow-md shadow-brand/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark active:scale-95"
          >
            <Plus size={17} />
            Add Coupon
          </button>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[1120px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {[
                  "Title",
                  "Code",
                  "Expire",
                  "Active",
                  "Coupon Type",
                  "Commission Type",
                  "Min. Amount",
                  "Amount",
                  "Actions",
                ].map((label) => (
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
              {offers.map((offer) => (
                <tr key={offer.id} className="transition hover:bg-hover">
                  <td className="border-b border-line-soft px-4 py-3 font-semibold text-ink">
                    {offer.title}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {offer.code}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {offer.expire}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <StatusToggle
                      checked={offer.status}
                      label={`Active status for ${offer.code}`}
                      onChange={() => toggleStatus(offer.id)}
                    />
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {offer.couponType}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {offer.commissionType}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    Rs {Number(offer.minAmount).toFixed(2)}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {offer.commissionType === "Percentage"
                      ? `${offer.amount}%`
                      : `Rs ${Number(offer.amount).toFixed(2)}`}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setModal({ mode: "edit", offer })}
                        aria-label={`Edit ${offer.code} coupon`}
                        className="grid size-9 place-items-center rounded-xl text-ink-soft transition hover:bg-input hover:text-ink active:scale-95"
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmDelete(() => removeOffer(offer.id), "Delete this coupon?")}
                        aria-label={`Delete ${offer.code} coupon`}
                        className="grid size-9 place-items-center rounded-xl text-brand transition hover:bg-brand-soft active:scale-95"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {offers.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-14 text-center text-sm text-ink-muted">
                    No coupons yet. Use “Add Coupon” to create one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {modal && (
        <OfferModal offer={modal.offer} onClose={() => setModal(null)} onSave={saveOffer} />
      )}
    </div>
  );
}
