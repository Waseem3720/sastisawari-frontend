import { useState } from "react";
import { useRemoteList } from "../api/collection.js";
import { Link } from "react-router-dom";
import { Eye, Mail, Pencil, RotateCw, X } from "lucide-react";
import EmailPreview from "../components/EmailPreview.jsx";
import PageHero from "../components/PageHero.jsx";
import { fillEmailVariables } from "../utils/emailVariables.js";
import { showToast } from "../store/toastStore.js";

const inputClass =
  "h-12 w-full rounded-xl border border-line bg-input px-4 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 placeholder:text-ink-muted";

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

function PreviewModal({ template, onClose }) {
  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <div className="max-h-[94vh] w-full max-w-[1000px] animate-pop overflow-hidden rounded-2xl bg-surface shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
          <h3 className="text-lg font-bold text-ink">Preview: {template.title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="grid size-8 flex-none place-items-center rounded-lg text-ink-soft transition hover:bg-hover hover:text-ink"
          >
            <X size={20} />
          </button>
        </div>

        <div className="max-h-[82vh] overflow-y-auto px-6 py-5">
          <div className="rounded-xl bg-input px-4 py-3 text-sm font-medium text-ink">
            Subject: {fillEmailVariables(template.subject)}
          </div>

          <p className="mt-2 text-[12px] text-ink-muted">
            Preview only — variables are replaced with real data when the email is actually sent.
          </p>

          <div className="mt-4">
            <EmailPreview template={template} />
          </div>
        </div>
      </div>
    </div>
  );
}

function EditModal({ template, onClose, onSave }) {
  const [form, setForm] = useState({
    title: template.title,
    description: template.description,
    subject: template.subject,
    tags: template.tags.join(", "),
    status: template.status,
  });
  const [error, setError] = useState("");

  const submit = (event) => {
    event.preventDefault();
    setError("");

    if (!form.title.trim()) {
      setError("Template title is required.");
      return;
    }
    if (!form.subject.trim()) {
      setError("Subject is required.");
      return;
    }

    onSave({
      title: form.title.trim(),
      description: form.description.trim(),
      subject: form.subject.trim(),
      tags: form.tags
        .split(",")
        .map((tag) => tag.trim().replace(/[{}]/g, ""))
        .filter(Boolean),
      status: form.status,
    });

    showToast("Email template updated successfully");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <form
        onSubmit={submit}
        className="max-h-[92vh] w-full max-w-[640px] animate-pop overflow-y-auto rounded-2xl bg-surface shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line bg-input px-6 py-4">
          <h3 className="text-lg font-bold text-ink">Edit Email Template</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit"
            className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-hover hover:text-ink"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4 px-6 py-6">
          <label className="block">
            <span className="text-[13px] font-semibold text-ink">Template Title</span>
            <input
              type="text"
              value={form.title}
              onChange={(event) =>
                setForm((current) => ({ ...current, title: event.target.value }))
              }
              placeholder="Enter Template Title"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-[13px] font-semibold text-ink">Description</span>
            <input
              type="text"
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({ ...current, description: event.target.value }))
              }
              placeholder="When this email is sent"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-[13px] font-semibold text-ink">Subject</span>
            <input
              type="text"
              value={form.subject}
              onChange={(event) =>
                setForm((current) => ({ ...current, subject: event.target.value }))
              }
              placeholder="Enter Email Subject"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <label className="block">
            <span className="text-[13px] font-semibold text-ink">Variables</span>
            <input
              type="text"
              value={form.tags}
              onChange={(event) =>
                setForm((current) => ({ ...current, tags: event.target.value }))
              }
              placeholder="name, amount, support_email"
              className={`mt-1.5 ${inputClass}`}
            />
            <span className="mt-1.5 block text-[12px] text-ink-muted">
              Separate multiple variables with commas — they will appear on the card as {"{{name}}"}.
              Each placeholder is filled with real data (name, amount, booking id, etc.) when the
              email is sent.
            </span>
          </label>

          <div>
            <span className="text-[13px] font-semibold text-ink">Status</span>
            <div className="mt-2">
              <StatusToggle
                checked={form.status}
                label="Email template status"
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
            Edit
          </button>
        </div>
      </form>
    </div>
  );
}

export default function EmailTemplates() {
  const [templates, setTemplates, listStatus] = useRemoteList("/admin/email-templates");
  const [modal, setModal] = useState(null);

  const toggleStatus = (id) =>
    setTemplates((current) =>
      current.map((item) => (item.id === id ? { ...item, status: !item.status } : item))
    );

  const saveTemplate = (values) =>
    setTemplates((current) =>
      current.map((item) =>
        item.id === modal.template.id ? { ...item, ...values } : item
      )
    );

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Email Templates" icon={Mail} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
        <button
            type="button"
            onClick={() => {
              listStatus.reload();
              showToast("Email templates refreshed");
            }}
            aria-label="Refresh email templates"
            className="grid size-11 place-items-center rounded-xl bg-brand-soft text-brand transition hover:bg-brand hover:text-white active:scale-95"
          >
            <RotateCw size={18} />
          </button>
        </div>

        <div className="mt-6 grid gap-5 xl:grid-cols-2">
          {templates.map((template) => (
            <article
              key={template.id}
              className="rounded-2xl bg-page p-4 ring-1 ring-line/60 transition-colors duration-300"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="grid size-11 flex-none place-items-center rounded-xl bg-brand-soft text-brand">
                    <Mail size={19} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-bold text-ink">{template.title}</h3>
                    <p className="mt-0.5 text-[13px] text-ink-soft">{template.description}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <StatusToggle
                    checked={template.status}
                    label={`Status for ${template.title} email template`}
                    onChange={() => toggleStatus(template.id)}
                  />
                  <button
                    type="button"
                    onClick={() => setModal({ mode: "preview", template })}
                    aria-label={`View ${template.title} email template`}
                    className="grid size-9 place-items-center rounded-xl bg-input text-ink-soft transition hover:text-ink active:scale-95"
                  >
                    <Eye size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setModal({ mode: "edit", template })}
                    aria-label={`Edit ${template.title} email template`}
                    className="grid size-9 place-items-center rounded-xl bg-input text-ink-soft transition hover:text-ink active:scale-95"
                  >
                    <Pencil size={16} />
                  </button>
                </div>
              </div>

              <div className="mt-4">
                <span className="text-[12px] font-semibold text-ink-soft">Subject</span>
                <div className="mt-1.5 rounded-xl bg-surface px-4 py-3 text-sm text-ink ring-1 ring-line/70">
                  {template.subject}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {template.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md bg-brand-soft px-2 py-1 text-[11.5px] font-semibold text-brand"
                  >
                    {`{{${tag}}}`}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      {modal?.mode === "preview" && (
        <PreviewModal template={modal.template} onClose={() => setModal(null)} />
      )}

      {modal?.mode === "edit" && (
        <EditModal
          template={modal.template}
          onClose={() => setModal(null)}
          onSave={saveTemplate}
        />
      )}
    </div>
  );
}
