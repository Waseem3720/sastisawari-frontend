import { useRef, useState } from "react";
import { useRemoteList } from "../api/collection.js";
import PageHero from "../components/PageHero.jsx";
import { confirmDelete } from "../store/confirmStore.js";
import { Link } from "react-router-dom";
import { BadgePercent, Pencil, Plus, Trash2, Upload, X, ImageIcon } from "lucide-react";
import { showToast } from "../store/toastStore.js";

const inputClass =
  "h-12 w-full rounded-xl border border-line bg-input px-4 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 placeholder:text-ink-muted";

function BannerThumb({ image, className = "" }) {
  if (image) {
    return <img src={image} alt="Banner" className={`h-[54px] w-[112px] rounded-lg object-cover ${className}`} />;
  }

  return (
    <span
      className={`flex h-[54px] w-[112px] items-center justify-center rounded-lg bg-teal-text ${className}`}
    >
      <BadgePercent size={26} className="text-brand" />
    </span>
  );
}

function BannerModal({ banner, onClose, onSave }) {
  const isEdit = Boolean(banner);
  const fileRef = useRef(null);

  const [form, setForm] = useState({
    title: banner?.title ?? "",
    description: banner?.description ?? "",
    offerText: banner?.offerText ?? "",
    offerBanner: banner?.offerBanner ?? true,
    status: banner?.status ?? true,
    image: banner?.image ?? "",
  });
  const [error, setError] = useState("");

  const setField = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const pickImage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => setForm((current) => ({ ...current, image: String(reader.result) }));
    reader.readAsDataURL(file);
  };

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
    if (form.offerBanner && !form.offerText.trim()) {
      setError("Offer Text is required when Offer Banner is enabled.");
      return;
    }

    onSave({
      title: form.title.trim(),
      description: form.description.trim(),
      offerText: form.offerText.trim(),
      offerBanner: form.offerBanner,
      status: form.status,
      image: form.image,
    });

    showToast(isEdit ? "Banner updated successfully" : "Banner added successfully");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <form
        onSubmit={submit}
        className="max-h-[92vh] w-full max-w-[720px] animate-pop overflow-y-auto rounded-2xl bg-surface shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-input px-6 py-4">
          <h3 className="text-lg font-bold text-ink">Banner</h3>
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
              className="relative flex h-[120px] w-full max-w-[480px] items-center justify-center overflow-hidden rounded-xl bg-teal-text transition hover:opacity-95"
            >
              {form.image ? (
                <img src={form.image} alt="Banner" className="h-full w-full object-cover" />
              ) : (
                <>
                  <BadgePercent size={34} className="absolute right-10 text-brand" />
                  <span className="flex items-center gap-2 text-[13px] font-semibold text-white/80">
                    <Upload size={16} />
                  </span>
                </>
              )}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={pickImage}
              className="hidden"
            />
          </div>

          <div className="mt-5 space-y-4">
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
                className="mt-1.5 w-full resize-none rounded-xl border border-line bg-input px-4 py-3 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 placeholder:text-ink-muted"
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-end">
              <div>
                <span className="block text-[13px] font-semibold text-ink">OfferBanner</span>
                <div className="mt-1.5 h-12">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.offerBanner}
                    aria-label="Offer banner"
                    onClick={() =>
                      setForm((current) => ({ ...current, offerBanner: !current.offerBanner }))
                    }
                    className={`relative inline-flex h-6 w-11 flex-none items-center rounded-full px-0.5 transition-colors duration-300 ${
                      form.offerBanner ? "bg-brand" : "bg-line"
                    }`}
                  >
                    <span
                      className={`block size-5 rounded-full bg-surface shadow-sm transition-transform duration-300 ${
                        form.offerBanner ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>

              <label className="block">
                <span className="text-[13px] font-semibold text-ink">Offer Text *</span>
                <input
                  type="text"
                  value={form.offerText}
                  onChange={setField("offerText")}
                  placeholder="Enter Offer Text"
                  className={`mt-1.5 ${inputClass}`}
                />
              </label>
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
            className="h-11 rounded-xl bg-brand px-8 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
          >
            {isEdit ? "Edit" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function Banner() {
  const [banners, setBanners, listStatus] = useRemoteList("/admin/banners");
  const [modal, setModal] = useState(null);

  const saveBanner = (values) =>
    setBanners((current) => {
      if (modal.mode === "edit") {
        return current.map((item) =>
          item.id === modal.banner.id ? { ...item, ...values } : item
        );
      }

      return [{ ...values, id: `banner-${Date.now().toString(36)}` }, ...current];
    });

  const toggleStatus = (id) =>
    setBanners((current) =>
      current.map((item) => (item.id === id ? { ...item, status: !item.status } : item))
    );

  const removeBanner = (id) => {
    setBanners((current) => current.filter((item) => item.id !== id));
    showToast("Banner deleted", "error");
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Banner" icon={ImageIcon} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
        <button
            type="button"
            onClick={() => setModal({ mode: "add" })}
            className="flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white shadow-md shadow-brand/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark active:scale-95"
          >
            <Plus size={17} />
            Add Banner
          </button>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[980px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {["Banner Image", "Banner Name", "Banner Description", "Banner Offer", "Status", "Actions"].map(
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
              {banners.map((banner) => (
                <tr key={banner.id} className="transition hover:bg-hover">
                  <td className="border-b border-line-soft px-4 py-3">
                    <BannerThumb image={banner.image} />
                  </td>
                  <td className="border-b border-line-soft px-4 py-3 font-semibold text-ink">
                    {banner.title}
                  </td>
                  <td className="max-w-[340px] border-b border-line-soft px-4 py-3 text-ink">
                    <p className="line-clamp-2">{banner.description}</p>
                  </td>
                  <td className="max-w-[260px] border-b border-line-soft px-4 py-3 text-ink">
                    <p className="line-clamp-2">{banner.offerText}</p>
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={banner.status}
                      aria-label={`Status for ${banner.title} banner`}
                      onClick={() => toggleStatus(banner.id)}
                      className={`relative inline-flex h-6 w-11 flex-none items-center rounded-full px-0.5 transition-colors duration-300 ${
                        banner.status ? "bg-brand" : "bg-line"
                      }`}
                    >
                      <span
                        className={`block size-5 rounded-full bg-surface shadow-sm transition-transform duration-300 ${
                          banner.status ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setModal({ mode: "edit", banner })}
                        aria-label={`Edit ${banner.title} banner`}
                        className="grid size-9 place-items-center rounded-xl text-ink-soft transition hover:bg-input hover:text-ink active:scale-95"
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmDelete(() => removeBanner(banner.id), "Delete this banner?")}
                        aria-label={`Delete ${banner.title} banner`}
                        className="grid size-9 place-items-center rounded-xl text-brand transition hover:bg-brand-soft active:scale-95"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {banners.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-14 text-center text-sm text-ink-muted">
                    No banners yet. Use “Add Banner” to create one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {modal && (
        <BannerModal
          banner={modal.banner}
          onClose={() => setModal(null)}
          onSave={saveBanner}
        />
      )}
    </div>
  );
}
