import { useEffect, useRef, useState } from "react";
import { useRemoteList } from "../api/collection.js";
import { api } from "../api/client.js";
import { confirmDelete } from "../store/confirmStore.js";
import { Link } from "react-router-dom";
import { Car, Loader2, Pencil, Plus, Trash2, Upload, X, ClipboardList } from "lucide-react";
import Dropdown from "../components/Dropdown.jsx";
import PageHero from "../components/PageHero.jsx";
import { showToast } from "../store/toastStore.js";
import { onboardingTypeOptions } from "../config/options.js";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function validateOnboardingImage(file) {
  if (!file) return "Please select an image file.";
  const mime = String(file.type || "").toLowerCase();
  if (!ALLOWED_IMAGE_TYPES.includes(mime)) {
    return "Unsupported file type. Only JPEG, PNG, and WebP images are allowed.";
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return "File is too large. Maximum allowed size is 5 MB.";
  }
  return "";
}

const inputClass =
  "h-12 w-full rounded-xl border border-line bg-input px-4 text-sm text-ink outline-none transition focus:border-brand placeholder:text-ink-muted";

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

function OnboardingThumb({ src = "", alt = "OnBoarding", className = "" }) {
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    setBroken(false);
  }, [src]);

  if (src && !broken) {
    return (
      <img
        src={src}
        alt={alt}
        onError={() => setBroken(true)}
        className={`rounded-lg border border-line object-cover ${className || "h-12 w-[68px]"}`}
      />
    );
  }

  return (
    <span
      className={`grid place-items-center rounded-lg bg-brand-soft text-brand ${className || "h-12 w-[68px]"}`}
    >
      <Car size={26} />
    </span>
  );
}

function OnboardingModal({ item, onClose, onSave }) {
  const isEdit = Boolean(item);
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    title: item?.title ?? "",
    description: item?.description ?? "",
    type: item?.type ?? "",
    status: item?.status ?? true,
    image_url: item?.image_url ?? "",
  });
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewBroken, setPreviewBroken] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const activeImageSrc = previewUrl || form.image_url;

  useEffect(() => {
    setPreviewBroken(false);
  }, [activeImageSrc]);

  const setField = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const handleImageSelect = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const validationMessage = validateOnboardingImage(file);
    if (validationMessage) {
      setUploadError(validationMessage);
      showToast(validationMessage, "error");
      return;
    }

    const localObjectUrl = URL.createObjectURL(file);
    setPreviewUrl(localObjectUrl);
    setUploading(true);
    setUploadProgress(0);
    setUploadError("");
    setError("");

    try {
      const uploaded = await api.upload("/admin/media/upload", file, {
        fields: { kind: "onboarding" },
        onProgress: setUploadProgress,
      });
      setForm((current) => ({ ...current, image_url: uploaded.url }));
      setPreviewUrl("");
      showToast("Onboarding image uploaded");
    } catch (err) {
      const message = err?.message || "Failed to upload onboarding image.";
      setPreviewUrl("");
      setUploadError(message);
      showToast(message, "error");
    } finally {
      setUploading(false);
    }
  };

  const submit = (event) => {
    event.preventDefault();
    setError("");

    if (uploading) {
      setError("Please wait for the image upload to finish.");
      return;
    }
    if (!form.title.trim()) {
      setError("Title is required.");
      return;
    }
    if (!form.description.trim()) {
      setError("Description is required.");
      return;
    }
    if (!form.type) {
      setError("Please select an OnBoarding type.");
      return;
    }

    onSave({
      title: form.title.trim(),
      description: form.description.trim(),
      type: form.type,
      status: form.status,
      image_url: String(form.image_url || "").trim(),
    });

    showToast(isEdit ? "OnBoarding updated successfully" : "OnBoarding added successfully");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <form
        onSubmit={submit}
        className="max-h-[92vh] w-full max-w-[760px] animate-pop overflow-y-auto rounded-2xl bg-surface shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line bg-input px-6 py-4">
          <h3 className="text-lg font-bold text-ink">OnBoarding</h3>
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
          <div className="flex flex-col items-center gap-3">
            <div className="relative flex h-[170px] w-full max-w-[520px] items-center justify-center overflow-hidden rounded-xl border border-line bg-input">
              {activeImageSrc && !previewBroken ? (
                <img
                  src={activeImageSrc}
                  alt={form.title || "Onboarding slide preview"}
                  onError={() => setPreviewBroken(true)}
                  className="h-full w-full object-contain"
                />
              ) : (
                <Car size={58} className="text-accent-sky" />
              )}

              {uploading && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/45 px-6 text-white">
                  <Loader2 size={24} className="animate-spin" />
                  <span className="text-xs font-semibold">
                    Uploading image… {uploadProgress}%
                  </span>
                  <div className="h-1.5 w-full max-w-[240px] overflow-hidden rounded-full bg-white/25">
                    <div
                      className="h-full bg-brand transition-all duration-150"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageSelect}
                disabled={uploading}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-input px-4 text-xs font-semibold text-ink transition hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Upload size={15} />
                {activeImageSrc ? "Replace Image" : "Upload Image"}
              </button>
              <span className="text-xs text-ink-muted">JPEG, PNG, or WebP (max 5 MB)</span>
            </div>

            {uploadError && (
              <p className="w-full max-w-[520px] rounded-xl bg-red-bg px-4 py-2 text-center text-xs font-semibold text-red-text">
                {uploadError}
              </p>
            )}
          </div>

          <div className="mt-6 space-y-4">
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
              <span className="text-[13px] font-semibold text-ink">Description</span>
              <textarea
                value={form.description}
                onChange={setField("description")}
                placeholder="Enter Description"
                rows={3}
                className="mt-1.5 w-full resize-none rounded-xl border border-line bg-input px-4 py-3 text-sm text-ink outline-none transition focus:border-brand placeholder:text-ink-muted"
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
              <div>
                <span className="text-[13px] font-semibold text-ink">OnBoarding Type</span>
                <Dropdown
                  value={form.type}
                  options={onboardingTypeOptions}
                  onChange={(type) => setForm((current) => ({ ...current, type }))}
                  placeholder="Select Type"
                  variant="filled"
                  className="mt-1.5"
                />
              </div>

              <div>
                <span className="block text-[13px] font-semibold text-ink">Status</span>
                <div className="mt-1.5 h-12">
                  <StatusToggle
                    checked={form.status}
                    label="OnBoarding status"
                    onChange={() => setForm((current) => ({ ...current, status: !current.status }))}
                  />
                </div>
              </div>
            </div>
          </div>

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
            disabled={uploading}
            className="h-11 rounded-xl bg-brand px-8 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {uploading ? "Uploading…" : isEdit ? "Edit" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function Onboarding() {
  const [items, setItems, listStatus] = useRemoteList("/admin/onboarding");
  const [modal, setModal] = useState(null);

  const saveItem = (values) =>
    setItems((current) => {
      if (modal.mode === "edit") {
        return current.map((item) =>
          item.id === modal.item.id ? { ...item, ...values } : item
        );
      }

      return [{ ...values, id: `onb-${Date.now().toString(36)}` }, ...current];
    });

  const toggleStatus = (id) =>
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, status: !item.status } : item))
    );

  const removeItem = (id) => {
    setItems((current) => current.filter((item) => item.id !== id));
    showToast("OnBoarding deleted", "error");
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="OnBoarding" icon={ClipboardList} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
        <button
            type="button"
            onClick={() => setModal({ mode: "add" })}
            className="flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white shadow-md shadow-brand/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark active:scale-95"
          >
            <Plus size={17} />
            Add OnBoarding
          </button>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[980px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {["Image", "Title", "Description", "Type", "Status", "Actions"].map((label) => (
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
              {items.map((item) => (
                <tr key={item.id} className="transition hover:bg-hover">
                  <td className="border-b border-line-soft px-4 py-3">
                    <OnboardingThumb src={item.image_url} alt={item.title} />
                  </td>
                  <td className="border-b border-line-soft px-4 py-3 font-semibold text-ink">
                    {item.title}
                  </td>
                  <td className="max-w-[380px] border-b border-line-soft px-4 py-3 text-ink">
                    <p className="line-clamp-2">{item.description}</p>
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {item.type}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <StatusToggle
                      checked={item.status}
                      label={`Status for ${item.title}`}
                      onChange={() => toggleStatus(item.id)}
                    />
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setModal({ mode: "edit", item })}
                        aria-label={`Edit ${item.title} onboarding`}
                        className="grid size-9 place-items-center rounded-xl text-ink-soft transition hover:bg-input hover:text-ink active:scale-95"
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmDelete(() => removeItem(item.id), "Delete this onboarding slide?")}
                        aria-label={`Delete ${item.title} onboarding`}
                        className="grid size-9 place-items-center rounded-xl text-brand transition hover:bg-brand-soft active:scale-95"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {items.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-14 text-center text-sm text-ink-muted">
                    No OnBoarding slides yet. Use “Add OnBoarding” to create one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {modal && (
        <OnboardingModal
          item={modal.item}
          onClose={() => setModal(null)}
          onSave={saveItem}
        />
      )}
    </div>
  );
}
