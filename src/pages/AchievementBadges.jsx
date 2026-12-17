import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { createCollection, useCollectionItems } from "../api/collection.js";
import PageHero from "../components/PageHero.jsx";
import { confirmDelete } from "../store/confirmStore.js";
import { showToast } from "../store/toastStore.js";
import { Link } from "react-router-dom";
import {
  BadgeCheck,
  Car,
  Check,
  CheckCircle2,
  Image as ImageIcon,
  IndianRupee,
  Lock,
  Pencil,
  Plus,
  Star,
  Trash2,
  TrendingUp,
  Trophy,
  Upload,
  Users,
  Wallet,
  X,
  XCircle, Award } from "lucide-react";

/* Badge ki categories / list — backend API se aayengi (abhi khali). */
/* Achievement categories API se (/rewards/categories). */
const categoriesCol = createCollection("/admin/rewards/categories");
categoriesCol.load();

const badgeTabs = [
  { id: "performance", label: "Performance Level Badge", icon: TrendingUp },
  { id: "achievement", label: "Achievement Level Badge", icon: Trophy },
];

const categoryIcons = {
  rides: Car,
  rating: Star,
  earnings: IndianRupee,
  cancellation: XCircle,
};

const emojiOptions = ["💎", "🏅", "🥈", "🥉", "⭐", "🚕", "🎯", "🛡️", "🏆", "🔥", "🧑‍✈️", "💰"];

const inputClass =
  "mt-2 h-12 w-full rounded-xl border border-line bg-surface px-4 text-sm text-ink outline-none transition focus:border-brand";

const categoryOf = (id) => categoriesCol.get().find((item) => item.id === id);

const conditionText = (badge) => {
  const category = categoryOf(badge.category);
  if (!category) return `≥ ${badge.value}`;
  if (category.unit === "star") return `${category.operator} ${Number(badge.value).toFixed(1)} ⭐`;
  if (category.unit === "percent") return `${category.operator} ${badge.value}%`;
  if (category.unit === "rides") return `${category.operator} ${badge.value} rides`;
  return `${category.operator} ${badge.value}`;
};

/* ------------------------------------------------------------------------ */
/* shared modal shell                                                       */
/* ------------------------------------------------------------------------ */

function ModalShell({ title, onClose, onSubmit, submitLabel, children }) {
  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/50 p-4">
      <form
        onSubmit={onSubmit}
        className="max-h-[92vh] w-full max-w-[640px] animate-pop overflow-y-auto rounded-2xl bg-surface shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-input px-6 py-4">
          <h3 className="text-lg font-bold text-ink">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-hover hover:text-ink"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-6 py-6">{children}</div>

        <div className="sticky bottom-0 flex items-center justify-end gap-3 border-t border-line bg-surface px-6 py-4">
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
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

function ImageField({ image, icon, onChange, onRemove }) {
  return (
    <>
      <p className="mt-5 text-[13px] font-semibold text-ink">Badge Image</p>
      <div className="mt-2 flex flex-wrap items-center gap-4 rounded-xl border border-line p-4">
        <span className="grid size-[74px] flex-none place-items-center overflow-hidden rounded-xl bg-brand-soft text-brand">
          {image ? (
            <img src={image} alt="Badge" className="size-full object-cover" />
          ) : (
            <span className="text-3xl">{icon}</span>
          )}
        </span>

        <div className="min-w-0">
          <p className="text-[13.5px] font-semibold text-ink">
            {image ? "Badge image uploaded" : "No image selected"}
          </p>
          <p className="mt-0.5 text-[12.5px] text-ink-muted">
            PNG, JPG or SVG recommended. Square images work best.
          </p>
        </div>

        <div className="ml-auto flex items-center gap-3">
          <label
            htmlFor="badge-image"
            className="flex h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-brand px-4 text-sm font-semibold text-brand transition hover:bg-brand-soft"
          >
            <Upload size={15} /> {image ? "Change" : "Upload"}
          </label>
          <input
            id="badge-image"
            type="file"
            accept="image/*"
            onChange={onChange}
            className="hidden"
          />
          {image && (
            <button
              type="button"
              onClick={onRemove}
              aria-label="Remove image"
              className="text-brand transition hover:opacity-70"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>
    </>
  );
}

const readImage = (file, callback) => {
  const reader = new FileReader();
  reader.onload = () => callback(reader.result);
  reader.readAsDataURL(file);
};

/* ------------------------------------------------------------------------ */
/* performance badge modal                                                  */
/* ------------------------------------------------------------------------ */

function PerformanceBadgeModal({ mode, badge, onClose, onSave }) {
  const isEdit = mode === "edit";

  const [form, setForm] = useState({
    image: badge?.image ?? null,
    icon: badge?.icon ?? "🏆",
    name: badge?.name ?? "",
    rides: badge?.rides ?? 0,
    rating: badge?.rating ?? 0,
    earnings: badge?.earnings ?? 0,
    cancelRate: badge?.cancelRate ?? 0,
    perks: badge?.perks ?? "",
  });
  const [error, setError] = useState("");

  const setField = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  const submit = (event) => {
    event.preventDefault();

    if (!form.name.trim() || !form.perks.trim()) {
      setError("Badge name and perks notes are required.");
      return;
    }

    onSave({
      ...form,
      name: form.name.trim(),
      perks: form.perks.trim(),
      rides: Number(form.rides) || 0,
      rating: Number(form.rating) || 0,
      earnings: Number(form.earnings) || 0,
      cancelRate: Number(form.cancelRate) || 0,
    });
    onClose();
  };

  const criteriaFields = [
    { key: "rides", label: "Required Completed Rides" },
    { key: "rating", label: "Required Average Rating" },
    { key: "earnings", label: "Required Total Earnings" },
    { key: "cancelRate", label: "Max Cancellation Rate (%)" },
  ];

  return (
    <ModalShell
      title={`${isEdit ? "Edit" : "Add New"} Performance Level Badge`}
      onClose={onClose}
      onSubmit={submit}
      submitLabel={isEdit ? "Update" : "Save"}
    >
      <h4 className="text-[15px] font-bold text-ink">Badge Details</h4>
      <p className="mt-1 text-[13px] text-ink-muted">
        {isEdit ? "Update the badge details below." : "Fill in the details below to create a new badge."}
      </p>

      <ImageField
        image={form.image}
        icon={form.icon}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) readImage(file, (result) => setForm((c) => ({ ...c, image: result })));
        }}
        onRemove={() => setForm({ ...form, image: null })}
      />

      <div className="mt-3">
        <p className="text-[12.5px] font-semibold text-ink-soft">Icon</p>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {emojiOptions.map((icon) => (
            <button
              key={icon}
              type="button"
              onClick={() => setForm({ ...form, icon })}
              className={`grid size-10 place-items-center rounded-xl border text-lg transition ${
                form.icon === icon ? "border-brand bg-brand-soft" : "border-line hover:bg-hover"
              }`}
            >
              {icon}
            </button>
          ))}
        </div>
      </div>

      <label className="mt-5 block">
        <span className="text-[13px] font-semibold text-ink">
          Badge Name <span className="text-brand">*</span>
        </span>
        <input
          type="text"
          value={form.name}
          onChange={setField("name")}
          placeholder="500 Rides Club"
          className={inputClass}
        />
      </label>

      <div className="mt-5">
        <p className="text-[13px] font-semibold text-ink">Criteria</p>
        <p className="mt-1 text-[12.5px] text-ink-muted">
          Driver qualifies when all enabled targets are met. Leave a field at 0 to ignore it.
        </p>

        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {criteriaFields.map((field) => (
            <label key={field.key} className="block">
              <span className="text-[13px] font-semibold text-ink">{field.label}</span>
              <input
                type="number"
                min="0"
                step={field.key === "rating" ? "0.1" : "1"}
                value={form[field.key]}
                onChange={setField(field.key)}
                className={inputClass}
              />
            </label>
          ))}
        </div>
      </div>

      <label className="mt-5 block">
        <span className="text-[13px] font-semibold text-ink">
          Perks Notes <span className="text-brand">*</span>
        </span>
        <textarea
          rows={4}
          value={form.perks}
          onChange={setField("perks")}
          placeholder="e.g. 5% commission discount + priority dispatch"
          className="mt-2 w-full resize-none rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink outline-none transition focus:border-brand"
        />
      </label>

      {error && (
        <p className="mt-4 rounded-xl bg-red-bg px-4 py-2.5 text-[13px] font-semibold text-red-text">
          {error}
        </p>
      )}
    </ModalShell>
  );
}

/* ------------------------------------------------------------------------ */
/* achievement badge modal                                                  */
/* ------------------------------------------------------------------------ */

function AchievementBadgeModal({ mode, badge, onClose, onSave }) {
  useCollectionItems(categoriesCol);
  const isEdit = mode === "edit";

  const [form, setForm] = useState({
    image: badge?.image ?? null,
    icon: badge?.icon ?? "🏅",
    name: badge?.name ?? "",
    category: badge?.category ?? "rides",
    value: badge?.value ?? 0,
    perks: badge?.perks ?? "",
  });
  const [error, setError] = useState("");

  const category = categoryOf(form.category) ?? {
    label: "Completed Rides",
    operator: "≥",
    conditionLabel: "Completed Rides",
    unit: "rides",
  };
  const CategoryIcon = categoryIcons[form.category] ?? Car;

  const submit = (event) => {
    event.preventDefault();

    if (!form.name.trim() || !form.perks.trim()) {
      setError("Badge name and perks notes are required.");
      return;
    }
    if (Number(form.value) <= 0) {
      setError("Condition value must be greater than 0.");
      return;
    }

    onSave({
      ...form,
      name: form.name.trim(),
      perks: form.perks.trim(),
      value: Number(form.value),
    });
    onClose();
  };

  return (
    <ModalShell
      title={`${isEdit ? "Edit" : "Add New"} Achievement Level Badge`}
      onClose={onClose}
      onSubmit={submit}
      submitLabel={isEdit ? "Update" : "Save"}
    >
      <h4 className="text-[15px] font-bold text-ink">Badge Details</h4>
      <p className="mt-1 text-[13px] text-ink-muted">
        {isEdit ? "Update the badge details below." : "Fill in the details below to create a new badge."}
      </p>

      <ImageField
        image={form.image}
        icon={form.icon}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) readImage(file, (result) => setForm((c) => ({ ...c, image: result })));
        }}
        onRemove={() => setForm({ ...form, image: null })}
      />

      <div className="mt-3">
        <p className="text-[12.5px] font-semibold text-ink-soft">Icon</p>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {emojiOptions.map((icon) => (
            <button
              key={icon}
              type="button"
              onClick={() => setForm({ ...form, icon })}
              className={`grid size-10 place-items-center rounded-xl border text-lg transition ${
                form.icon === icon ? "border-brand bg-brand-soft" : "border-line hover:bg-hover"
              }`}
            >
              {icon}
            </button>
          ))}
        </div>
      </div>

      <label className="mt-5 block">
        <span className="text-[13px] font-semibold text-ink">
          Badge Name <span className="text-brand">*</span>
        </span>
        <input
          type="text"
          value={form.name}
          onChange={(event) => setForm({ ...form, name: event.target.value })}
          placeholder="500 Rides Club"
          className={inputClass}
        />
      </label>

      <div className="mt-5">
        <p className="text-[13px] font-semibold text-ink">Badge Category</p>
        <p className="mt-1 text-[12.5px] text-ink-muted">Pick which driver metric this badge tracks.</p>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {categoriesCol.get().map((item) => {
            const Icon = categoryIcons[item.id];
            const active = form.category === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setForm({ ...form, category: item.id })}
                className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${
                  active
                    ? "border-brand bg-brand-soft/60 ring-1 ring-brand/30"
                    : "border-line hover:bg-hover"
                }`}
              >
                <span
                  className={`grid size-10 flex-none place-items-center rounded-lg ${
                    active ? "bg-brand-soft text-brand" : "bg-input text-ink-soft"
                  }`}
                >
                  <Icon size={18} />
                </span>
                <span className={`text-[13.5px] font-semibold ${active ? "text-brand" : "text-ink"}`}>
                  {item.label}
                </span>
                {active && <CheckCircle2 size={18} className="ml-auto text-brand" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-input px-4 py-3">
        <CategoryIcon size={16} className="text-ink-soft" />
        <span className="text-[13px] font-semibold text-ink-soft">Condition</span>
        <span className="ml-auto text-[13px] font-bold text-brand">
          {category.conditionLabel} {category.operator} —
        </span>
      </div>

      <label className="mt-4 block">
        <span className="text-[13px] font-semibold text-ink">
          Condition ({category.operator} value) <span className="text-brand">*</span>
        </span>
        <input
          type="number"
          min="0"
          step={form.category === "rating" ? "0.1" : "1"}
          value={form.value}
          onChange={(event) => setForm({ ...form, value: event.target.value })}
          className={inputClass}
        />
      </label>

      <label className="mt-4 block">
        <span className="text-[13px] font-semibold text-ink">
          Perks Notes <span className="text-brand">*</span>
        </span>
        <textarea
          rows={4}
          value={form.perks}
          onChange={(event) => setForm({ ...form, perks: event.target.value })}
          placeholder="e.g. 5% commission discount + priority dispatch"
          className="mt-2 w-full resize-none rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink outline-none transition focus:border-brand"
        />
      </label>

      <p className="mt-4 flex items-center gap-2 rounded-xl bg-green-bg/60 px-4 py-2.5 text-[13px] font-semibold text-green-text">
        <Lock size={15} /> Permanent — once earned, this badge is kept for life.
      </p>

      {error && (
        <p className="mt-3 rounded-xl bg-red-bg px-4 py-2.5 text-[13px] font-semibold text-red-text">
          {error}
        </p>
      )}
    </ModalShell>
  );
}

/* ------------------------------------------------------------------------ */
/* page                                                                     */
/* ------------------------------------------------------------------------ */

export default function AchievementBadges() {
  useCollectionItems(categoriesCol);
  const [badges, setBadges] = useState({ performance: [], achievement: [] });
  const [tab, setTab] = useState("performance");
  const [systemOn, setSystemOn] = useState(true);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);

  useEffect(() => {
    let alive = true;
    api
      .get("/admin/rewards/badges")
      .then((res) => {
        if (!alive) return;
        setSystemOn(res?.system_enabled !== false);
        setBadges({
          performance: Array.isArray(res?.performance) ? res.performance : [],
          achievement: Array.isArray(res?.achievement) ? res.achievement : [],
        });
      })
      .catch((err) => {
        if (alive) showToast(err?.message || "Failed to load achievement badges", "error");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const toggleSystem = async () => {
    const next = !systemOn;
    setSystemOn(next);
    try {
      const res = await api.put("/admin/rewards/badges/system", { enabled: next });
      setSystemOn(res?.system_enabled !== false);
      showToast(`Achievement badge system ${next ? "enabled" : "disabled"}`);
    } catch (err) {
      setSystemOn(!next);
      showToast(err?.message || "Failed to update achievement badge system", "error");
    }
  };

  const saveBadge = async (values) => {
    try {
      if (modal.mode === "edit") {
        const updated = await api.put(`/admin/rewards/badges/${modal.badge.id}`, {
          ...values,
          badgeType: tab,
        });
        setBadges((current) => ({
          ...current,
          [tab]: current[tab].map((badge) =>
            badge.id === modal.badge.id ? updated : badge
          ),
        }));
        showToast("Badge updated");
      } else {
        const created = await api.post("/admin/rewards/badges", {
          ...values,
          badgeType: tab,
        });
        setBadges((current) => ({
          ...current,
          [tab]: [...current[tab], created],
        }));
        showToast("Badge created");
      }
    } catch (err) {
      showToast(err?.message || "Failed to save badge", "error");
    }
  };

  const removeBadge = async (id) => {
    try {
      await api.delete(`/admin/rewards/badges/${id}`);
      setBadges((current) => ({
        ...current,
        [tab]: current[tab].filter((badge) => badge.id !== id),
      }));
      showToast("Badge deleted");
    } catch (err) {
      showToast(err?.message || "Failed to delete badge", "error");
    }
  };

  const performanceColumns = [
    "Icon",
    "Badge Name",
    "Perks Note",
    "Rides",
    "Rating",
    "Earnings",
    "Cancel Rate",
    "Actions",
  ];

  const cellChip = (tone, Icon, text) => (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12.5px] font-semibold ${tone}`}
    >
      <Icon size={13} /> {text}
    </span>
  );

  const rowActions = (badge) => (
    <div className="flex items-center justify-end gap-2">
      <button
        type="button"
        onClick={() => setModal({ mode: "edit", badge })}
        aria-label={`Edit ${badge.name} badge`}
        className="grid size-9 place-items-center rounded-xl text-blue-text transition hover:bg-input active:scale-95"
      >
        <Pencil size={17} />
      </button>
      <button
        type="button"
        onClick={() => confirmDelete(() => removeBadge(badge.id), "Delete this badge?")}
        aria-label={`Delete ${badge.name} badge`}
        className="grid size-9 place-items-center rounded-xl text-brand transition hover:bg-brand-soft active:scale-95"
      >
        <Trash2 size={17} />
      </button>
    </div>
  );

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Achievement Badges" icon={Award} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
            <span
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-semibold ${
                systemOn ? "bg-green-bg text-green-text" : "bg-input text-ink-muted"
              }`}
            >
              <span
                className={`size-2 rounded-full ${systemOn ? "bg-green-text" : "bg-ink-muted"}`}
              />
              {systemOn ? "System Active" : "System Inactive"}
            </span>

            <button
              type="button"
              onClick={() => setModal({ mode: "add" })}
              className="flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white shadow-md shadow-brand/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark active:scale-95"
            >
              <Plus size={16} /> New Badge
            </button>
          </div>
        </div>

        {/* system card */}
        <div className="mt-5 flex flex-wrap items-center gap-4 rounded-xl border border-green-bg bg-green-bg/30 p-4 sm:p-5">
          <span className="h-12 w-1.5 flex-none rounded-full bg-green-text" />
          <span className="grid size-12 flex-none place-items-center rounded-xl bg-green-bg text-green-text">
            <BadgeCheck size={22} />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[15px] font-bold text-ink">Achievement Badge System</p>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${
                  systemOn ? "bg-green-bg text-green-text" : "bg-input text-ink-muted"
                }`}
              >
                {systemOn ? "Active" : "Inactive"}
              </span>
            </div>
            <p className="mt-1 text-[13px] text-ink-soft">
              Badges are visible to drivers and customers. Drivers earn badges automatically.
            </p>
          </div>

          <div className="ml-auto flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={toggleSystem}
              role="switch"
              aria-checked={systemOn}
              aria-label="Toggle achievement badge system"
              className={`relative inline-flex h-8 w-14 flex-none items-center rounded-full px-1 transition-colors duration-300 ${
                systemOn ? "bg-teal-text" : "bg-line"
              }`}
            >
              <span
                className={`block size-6 rounded-full bg-surface shadow transition-transform duration-300 ${
                  systemOn ? "translate-x-6" : "translate-x-0"
                }`}
              />
            </button>
            <span className="text-[12px] text-ink-muted">{systemOn ? "Turn off" : "Turn on"}</span>
          </div>
        </div>

        {/* badge type tabs */}
        <div className="mt-5 flex flex-wrap gap-2 rounded-xl bg-input p-1.5">
          {badgeTabs.map((item) => {
            const active = item.id === tab;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${
                  active
                    ? "bg-surface text-brand shadow-sm ring-1 ring-brand/30"
                    : "text-ink-soft hover:bg-hover hover:text-ink"
                }`}
              >
                <item.icon size={16} />
                {item.label}
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    active ? "bg-brand-soft text-brand" : "bg-surface text-ink-muted"
                  }`}
                >
                  {badges[item.id].length}
                </span>
              </button>
            );
          })}
        </div>

        {/* performance table */}
        {tab === "performance" && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[1020px] border-separate border-spacing-0 text-sm">
              <thead>
                <tr>
                  {performanceColumns.map((label) => (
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
                {badges.performance.map((badge) => (
                  <tr key={badge.id} className="transition hover:bg-hover">
                    <td className="border-b border-line-soft px-4 py-3">
                      <span className="grid size-14 place-items-center overflow-hidden rounded-xl bg-brand-soft">
                        {badge.image ? (
                          <img
                            src={badge.image}
                            alt={badge.name}
                            className="size-full object-cover"
                          />
                        ) : (
                          <span className="text-3xl">{badge.icon}</span>
                        )}
                      </span>
                    </td>
                    <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 font-semibold text-ink">
                      {badge.name}
                    </td>
                    <td className="max-w-[320px] border-b border-line-soft px-4 py-3 text-ink-soft">
                      <p className="line-clamp-2 text-[13px] leading-relaxed">{badge.perks}</p>
                    </td>
                    <td className="border-b border-line-soft px-4 py-3">
                      {cellChip("bg-blue-bg text-blue-text", Car, badge.rides)}
                    </td>
                    <td className="border-b border-line-soft px-4 py-3">
                      {cellChip("bg-amber-bg text-amber-text", Star, badge.rating)}
                    </td>
                    <td className="border-b border-line-soft px-4 py-3">
                      {cellChip("bg-green-bg text-green-text", Wallet, badge.earnings)}
                    </td>
                    <td className="border-b border-line-soft px-4 py-3">
                      {cellChip("bg-red-bg text-red-text", XCircle, `${badge.cancelRate}%`)}
                    </td>
                    <td className="border-b border-line-soft px-4 py-3">{rowActions(badge)}</td>
                  </tr>
                ))}

                {badges.performance.length === 0 && (
                  <tr>
                    <td
                      colSpan={performanceColumns.length}
                      className="px-4 py-12 text-center text-ink-muted"
                    >
                      <span className="mx-auto mb-2 grid size-12 place-items-center rounded-xl bg-input text-ink-muted">
                        <ImageIcon size={22} />
                      </span>
                      No {loading ? "badges loaded yet..." : "badges yet. Use “New Badge” to add one."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* achievement category cards */}
        {tab === "achievement" && (
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {categoriesCol.get().map((category) => {
              const Icon = categoryIcons[category.id];
              const items = badges.achievement.filter((badge) => badge.category === category.id);

              return (
                <div
                  key={category.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-line"
                >
                  <div className={`flex items-center gap-3 p-4 ${category.tone.head}`}>
                    <span
                      className={`grid size-12 flex-none place-items-center rounded-xl ${category.tone.icon}`}
                    >
                      <Icon size={22} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[15px] font-bold text-ink">{category.label}</p>
                      <p className="mt-0.5 text-[12.5px] text-ink-soft">{category.subtitle}</p>
                    </div>
                    <span
                      className={`ml-auto rounded-full px-2.5 py-1 text-[12px] font-bold ${category.tone.chip}`}
                    >
                      {items.length}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col gap-2.5 bg-surface p-3">
                    {items.map((badge) => (
                      <div
                        key={badge.id}
                        className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5 transition hover:bg-hover"
                      >
                        <span className="grid size-12 flex-none place-items-center overflow-hidden rounded-lg bg-input text-2xl">
                          {badge.image ? (
                            <img
                              src={badge.image}
                              alt={badge.name}
                              className="size-full object-cover"
                            />
                          ) : (
                            badge.icon
                          )}
                        </span>

                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-semibold text-ink">{badge.name}</p>
                          <span
                            className={`mt-1 inline-block rounded-md px-2 py-0.5 text-[12px] font-semibold ${category.tone.pill}`}
                          >
                            {conditionText(badge)}
                          </span>
                        </div>

                        <div className="ml-auto">{rowActions(badge)}</div>
                      </div>
                    ))}

                    {items.length === 0 && (
                      <div className="flex flex-1 flex-col items-center justify-center gap-2 py-10 text-center">
                        <Trophy size={22} className="text-ink-muted" />
                        <p className="text-[13px] text-ink-muted">
                          No {category.label} badge yet.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <p className="mt-4 flex items-center gap-2 text-[12.5px] text-ink-muted">
          <Users size={14} /> Badges are awarded automatically when a driver meets all enabled
          criteria.
        </p>
      </section>

      {modal && tab === "performance" && (
        <PerformanceBadgeModal
          mode={modal.mode}
          badge={modal.badge}
          onClose={() => setModal(null)}
          onSave={saveBadge}
        />
      )}

      {modal && tab === "achievement" && (
        <AchievementBadgeModal
          mode={modal.mode}
          badge={modal.badge}
          onClose={() => setModal(null)}
          onSave={saveBadge}
        />
      )}
    </div>
  );
}
