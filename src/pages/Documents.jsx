import { useState } from "react";
import { useRemoteList } from "../api/collection.js";
import PageHero from "../components/PageHero.jsx";
import { confirmDelete } from "../store/confirmStore.js";
import { Link } from "react-router-dom";
import { Pencil, Plus, Trash2, X, FileText } from "lucide-react";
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

function RadioOption({ checked, label, name, onChange }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="peer sr-only"
      />
      <span
        className={`grid size-[18px] place-items-center rounded-full border-2 transition ${
          checked ? "border-brand" : "border-ink-muted/60"
        }`}
      >
        {checked && <span className="size-2.5 rounded-full bg-brand" />}
      </span>
      {label}
    </label>
  );
}

function DocumentModal({ document, onClose, onSave }) {
  const isEdit = Boolean(document);

  const [form, setForm] = useState({
    title: document?.title ?? "",
    side: document?.side ?? "One Side",
    status: document?.status ?? true,
  });
  const [error, setError] = useState("");

  const submit = (event) => {
    event.preventDefault();
    setError("");

    if (!form.title.trim()) {
      setError("Title is required.");
      return;
    }

    onSave({ ...form, title: form.title.trim() });
    showToast(isEdit ? "Document updated successfully" : "Document added successfully");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <form
        onSubmit={submit}
        className="max-h-[92vh] w-full max-w-[620px] animate-pop overflow-y-auto rounded-2xl bg-surface shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line bg-input px-6 py-4">
          <h3 className="text-lg font-bold text-ink">Document</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-hover hover:text-ink"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-5 px-6 py-6">
          <label className="block">
            <span className="text-[13px] font-semibold text-ink">Title *</span>
            <input
              type="text"
              value={form.title}
              onChange={(event) =>
                setForm((current) => ({ ...current, title: event.target.value }))
              }
              placeholder="Enter Title"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>

          <div className="grid gap-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start">
            <div>
              <span className="block text-[13px] font-semibold text-ink">Status</span>
              <div className="mt-2">
                <StatusToggle
                  checked={form.status}
                  label="Document status"
                  onChange={() =>
                    setForm((current) => ({ ...current, status: !current.status }))
                  }
                />
              </div>
            </div>

            <div>
              <span className="block text-[13px] font-semibold text-ink">Document Side</span>
              <div className="mt-3 flex flex-wrap items-center gap-6">
                {["Two Side", "One Side"].map((side) => (
                  <RadioOption
                    key={side}
                    name="document-side"
                    label={side}
                    checked={form.side === side}
                    onChange={() => setForm((current) => ({ ...current, side }))}
                  />
                ))}
              </div>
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

export default function Documents() {
  const [documents, setDocuments, listStatus] = useRemoteList("/admin/documents");
  const [modal, setModal] = useState(null);

  const saveDocument = (values) =>
    setDocuments((current) => {
      if (modal.mode === "edit") {
        return current.map((item) =>
          item.id === modal.document.id ? { ...item, ...values } : item
        );
      }
      return [{ ...values, id: `doc-${Date.now().toString(36)}` }, ...current];
    });

  const toggleStatus = (id) =>
    setDocuments((current) =>
      current.map((item) => (item.id === id ? { ...item, status: !item.status } : item))
    );

  const removeDocument = (id) => {
    setDocuments((current) => current.filter((item) => item.id !== id));
    showToast("Document deleted", "error");
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Document" icon={FileText} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
        <button
            type="button"
            onClick={() => setModal({ mode: "add" })}
            className="flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white shadow-md shadow-brand/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark active:scale-95"
          >
            <Plus size={17} />
            Add Document
          </button>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[760px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {["Title", "Side", "Status", "Actions"].map((label) => (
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
              {documents.map((document) => (
                <tr key={document.id} className="transition hover:bg-hover">
                  <td className="border-b border-line-soft px-4 py-3 font-semibold text-ink">
                    {document.title}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {document.side}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <StatusToggle
                      checked={document.status}
                      label={`Status for ${document.title} document`}
                      onChange={() => toggleStatus(document.id)}
                    />
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setModal({ mode: "edit", document })}
                        aria-label={`Edit ${document.title} document`}
                        className="grid size-9 place-items-center rounded-xl text-ink-soft transition hover:bg-input hover:text-ink active:scale-95"
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmDelete(() => removeDocument(document.id), "Delete this document?")}
                        aria-label={`Delete ${document.title} document`}
                        className="grid size-9 place-items-center rounded-xl text-brand transition hover:bg-brand-soft active:scale-95"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {documents.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-14 text-center text-sm text-ink-muted">
                    No documents yet. Use “Add Document” to create one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {modal && (
        <DocumentModal
          document={modal.document}
          onClose={() => setModal(null)}
          onSave={saveDocument}
        />
      )}
    </div>
  );
}
