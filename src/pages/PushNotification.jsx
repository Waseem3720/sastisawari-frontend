import { useState } from "react";
import { useRemoteList } from "../api/collection.js";
import { confirmDelete } from "../store/confirmStore.js";
import { Link } from "react-router-dom";
import { Plus, Trash2, X, Bell } from "lucide-react";
import Dropdown from "../components/Dropdown.jsx";
import PageHero from "../components/PageHero.jsx";
import { api } from "../api/client.js";
import { showToast } from "../store/toastStore.js";
import { pushUserTypes } from "../config/options.js";

const inputClass =
  "h-12 w-full rounded-xl border border-line bg-input px-4 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 placeholder:text-ink-muted";

function NewNotificationModal({ onClose, onSend }) {
  const [form, setForm] = useState({ title: "", description: "", type: "" });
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
    if (!form.description.trim()) {
      setError("Description is required.");
      return;
    }
    if (!form.type) {
      setError("Please select a user type.");
      return;
    }

    onSend({
      title: form.title.trim(),
      description: form.description.trim(),
      type: form.type,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-[700px] animate-pop overflow-hidden rounded-2xl bg-surface shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line bg-input px-6 py-4">
          <h3 className="text-lg font-bold text-ink">Push Notification</h3>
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
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-[13px] font-semibold text-ink">Title</span>
              <input
                type="text"
                value={form.title}
                onChange={setField("title")}
                placeholder="Enter Title"
                autoFocus
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <div>
              <span className="text-[13px] font-semibold text-ink">User Type</span>
              <Dropdown
                value={form.type}
                options={pushUserTypes}
                onChange={(type) => setForm((current) => ({ ...current, type }))}
                placeholder="Select User Type"
                variant="filled"
                className="mt-1.5"
              />
            </div>
          </div>

          <label className="mt-4 block">
            <span className="text-[13px] font-semibold text-ink">Description</span>
            <textarea
              value={form.description}
              onChange={setField("description")}
              placeholder="Enter Description"
              rows={3}
              className="mt-1.5 w-full resize-none rounded-xl border border-line bg-input px-4 py-3 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 placeholder:text-ink-muted"
            />
          </label>

          {error && (
            <p className="mt-4 rounded-xl bg-red-bg px-4 py-2.5 text-[13px] font-semibold text-red-text">
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-line bg-surface px-6 py-4">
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
            Send
          </button>
        </div>
      </form>
    </div>
  );
}

export default function PushNotification() {
  const [notifications, setNotifications, listStatus] = useRemoteList("/admin/notifications/push");
  const [addOpen, setAddOpen] = useState(false);

  const addNotification = (values) =>
    setNotifications((current) => [
      { ...values, id: `push-${Date.now().toString(36)}` },
      ...current,
    ]);

  const resend = async (notification) => {
    try {
      await api.post(`/admin/notifications/push/${notification.id}/resend`);
      showToast(`"${notification.title}" notification resent successfully`);
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  const remove = (id) => {
    setNotifications((current) => current.filter((item) => item.id !== id));
    showToast("Notification deleted", "error");
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Push Notification" icon={Bell} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
        <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white shadow-md shadow-brand/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark active:scale-95"
          >
            <Plus size={17} />
            New Notification
          </button>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[900px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {["Title", "Description", "Type", "Actions"].map((label) => (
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
              {notifications.map((notification) => (
                <tr key={notification.id} className="transition hover:bg-hover">
                  <td className="border-b border-line-soft px-4 py-3 font-semibold text-ink">
                    {notification.title}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3 text-ink">
                    {notification.description}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {notification.type}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => resend(notification)}
                        className="h-9 rounded-xl bg-brand px-4 text-[13px] font-semibold text-white shadow-sm shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
                      >
                        Resend
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmDelete(() => remove(notification.id), "Delete this notification?")}
                        aria-label={`Delete ${notification.title} notification`}
                        className="grid size-9 place-items-center rounded-xl text-brand transition hover:bg-brand-soft active:scale-95"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {notifications.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-14 text-center text-sm text-ink-muted">
                    No notifications yet. Use “New Notification” to send one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {addOpen && (
        <NewNotificationModal
          onClose={() => setAddOpen(false)}
          onSend={addNotification}
        />
      )}
    </div>
  );
}
