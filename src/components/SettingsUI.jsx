import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Circle, Info, Settings, X } from "lucide-react";
import { showToast } from "../store/toastStore.js";
import PageHero from "./PageHero.jsx";
import { loadSettings, saveSettings } from "../api/settings.js";

/** Settings pages ka common card + heading wrapper. */
export function SettingsShell({
  title,
  description,
  action,
  children,
  maxWidth = "max-w-none",
  plain = false,
}) {
  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title={title} crumb={`Settings / ${title}`} icon={Settings} />

      {plain ? (
        <>
          {(description || action) && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line/70 bg-surface px-4 py-3 shadow-[0_10px_24px_-26px_rgba(20,22,28,0.6)]">
              {description && (
                <p className="max-w-3xl text-[12.5px] leading-relaxed text-ink-soft">{description}</p>
              )}
              {action}
            </div>
          )}
          <div className={`animate-rise ${maxWidth} transition-colors duration-300`}>{children}</div>
        </>
      ) : (
        <div
          className={`animate-rise ${maxWidth} rounded-[22px] bg-surface p-4 shadow-[0_10px_30px_-24px_rgba(20,22,28,0.55)] ring-1 ring-line/70 transition-colors duration-300 sm:p-6 lg:p-7`}
        >
          {(description || action) && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-soft pb-4">
              {description && (
                <p className="max-w-3xl text-[12.5px] leading-relaxed text-ink-soft">{description}</p>
              )}
              {action}
            </div>
          )}
          <div className={description || action ? "mt-5" : ""}>{children}</div>
        </div>
      )}
    </div>
  );
}

/** Card ke andar ka grouped section — heading + soft panel. */
export function Section({
  title,
  description,
  info,
  icon: Icon,
  children,
  first = false,
  className = "",
}) {
  return (
    <section
      className={`${first ? "" : "mt-5"} rounded-2xl border border-line-soft bg-page/60 p-4 transition-colors duration-300 sm:p-5 ${className}`}
    >
      {(title || description) && (
        <div className="flex items-start gap-3">
          {Icon && (
            <span className="grid size-12 flex-none place-items-center rounded-2xl bg-brand text-white shadow-[0_12px_24px_-16px_rgba(212,13,22,0.95)]">
              <Icon size={21} strokeWidth={1.9} />
            </span>
          )}
          <div className="min-w-0">
            {title && (
              <h3 className="flex items-center gap-1.5 text-[16px] font-bold tracking-tight text-ink">
                {title}
                {info && <InfoTip text={info} />}
              </h3>
            )}
            {description && (
              <p className="mt-1 max-w-3xl text-[12.5px] leading-relaxed text-ink-soft">
                {description}
              </p>
            )}
          </div>
        </div>
      )}
      <div className={title || description ? "mt-4" : ""}>{children}</div>
    </section>
  );
}

/** Standalone card — jab page par do (ya do se zyada) alag alag cheezein hon. */
export function SettingsCard({
  icon: Icon,
  title,
  description,
  footer,
  children,
  className = "",
  bodyClassName = "",
}) {
  return (
    <section
      className={`flex h-full flex-col overflow-hidden rounded-[22px] border border-line/70 bg-surface shadow-[0_14px_34px_-28px_rgba(20,22,28,0.7)] ${className}`}
    >
      {(title || description) && (
        <div className="flex items-start gap-3.5 border-b border-line-soft p-5">
          {Icon && (
            <span className="grid size-12 flex-none place-items-center rounded-2xl bg-brand text-white shadow-[0_12px_24px_-16px_rgba(212,13,22,0.95)]">
              <Icon size={22} strokeWidth={1.9} />
            </span>
          )}
          <div className="min-w-0">
            {title && (
              <h2 className="text-[16px] font-bold tracking-tight text-ink">{title}</h2>
            )}
            {description && (
              <p className="mt-1 text-[12.5px] leading-relaxed text-ink-soft">{description}</p>
            )}
          </div>
        </div>
      )}

      <div className={`flex-1 space-y-5 p-5 ${bodyClassName}`}>{children}</div>

      {footer && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft bg-page/40 px-5 py-3.5">
          {footer}
        </div>
      )}
    </section>
  );
}

/** Expandable section — summary row stays visible, fields open on click. */
export function CollapsibleSection({
  title,
  description,
  info,
  icon: Icon,
  summary,
  defaultOpen = false,
  children,
  className = "",
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section
      className={`mt-4 rounded-2xl border transition-colors duration-300 ${
        open ? "border-brand/25 bg-brand-soft/25" : "border-line-soft bg-page/60 hover:border-line"
      } ${className}`}
    >
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 py-3.5 text-left sm:px-5"
      >
        {Icon && (
          <span
            className={`grid size-10 flex-none place-items-center rounded-xl transition-colors duration-300 ${
              open ? "bg-brand text-white" : "bg-surface text-brand ring-1 ring-line-soft"
            }`}
          >
            <Icon size={19} strokeWidth={1.9} />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-[15px] font-bold tracking-tight text-ink">
            {title}
            {info && <InfoTip text={info} />}
          </span>
          {summary ? (
            <span className="mt-1 inline-flex max-w-full items-center gap-1.5 truncate rounded-lg bg-surface px-2 py-0.5 text-[11.5px] font-semibold text-ink-soft ring-1 ring-line-soft">
              {summary}
            </span>
          ) : (
            description && (
              <span className="mt-0.5 block truncate text-[12.5px] text-ink-soft">{description}</span>
            )
          )}
        </span>
        <span
          className={`grid size-8 flex-none place-items-center rounded-full border border-line bg-surface text-ink-soft transition-transform duration-300 ${
            open ? "rotate-180 border-brand/30 text-brand" : ""
          }`}
        >
          <ChevronDown size={16} />
        </span>
      </button>

      {open && (
        <div className="animate-pop rounded-b-2xl border-t border-line-soft bg-surface px-4 py-5 sm:px-5">
          {children}
        </div>
      )}
    </section>
  );
}

export function InfoTip({ text }) {
  return (
    <span
      title={text}
      aria-label={text}
      role="img"
      className="grid size-[18px] flex-none place-items-center rounded-full text-ink-soft transition-colors hover:text-brand"
    >
      <Info size={15} strokeWidth={2} />
    </span>
  );
}

export function FieldLabel({ children, info, className = "" }) {
  return (
    <span className={`flex items-center gap-1.5 text-[13px] font-semibold text-ink ${className}`}>
      {children}
      {info && <InfoTip text={info} />}
    </span>
  );
}

/** Icon / prefix wala standard input — ek hi border, focus par sirf border ka rang. */
export function SettingInput({
  icon: Icon,
  prefix,
  suffix,
  value,
  onChange,
  type = "text",
  placeholder = "",
  inputMode,
  min,
  step,
  className = "",
  inputClassName = "",
  ariaLabel,
}) {
  return (
    <div
      className={`mt-2 flex h-12 items-center gap-2.5 rounded-xl border border-line bg-input px-3.5 transition-colors duration-200 hover:border-ink-muted/40 focus-within:border-brand ${className}`}
    >
      {Icon && <Icon size={17} strokeWidth={1.9} className="flex-none text-ink-soft" />}
      {prefix && <span className="flex-none text-sm font-semibold text-ink-soft">{prefix}</span>}
      <input
        type={type}
        inputMode={inputMode}
        min={min}
        step={step}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={`w-full min-w-0 bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted ${inputClassName}`}
      />
      {suffix}
    </div>
  );
}

/** Screenshot jaisa circle radio — Active / Inactive. */
/** Segmented toggle — selected option brand pill, baqi plain (reference design). */
export function RadioGroup({ value, onChange, options = ["Active", "Inactive"], name, className = "" }) {
  return (
    <div
      className={`inline-flex flex-wrap items-center gap-1 rounded-2xl border border-line-soft bg-input/70 p-1 ${className}`}
      role="radiogroup"
    >
      {options.map((option) => {
        const checked = option === value;
        return (
          <label
            key={option}
            className={`flex cursor-pointer select-none items-center gap-2 rounded-xl px-3.5 py-2 text-[13px] font-semibold transition-all duration-200 ${
              checked
                ? "bg-brand-soft text-brand ring-1 ring-brand/25"
                : "text-ink-muted hover:bg-surface hover:text-ink"
            }`}
          >
            <input
              type="radio"
              name={name}
              value={option}
              checked={checked}
              onChange={() => onChange(option)}
              className="peer sr-only"
            />
            {checked ? (
              <span className="grid size-[18px] flex-none place-items-center rounded-full bg-brand text-white">
                <Check size={11} strokeWidth={3.2} />
              </span>
            ) : (
              <Circle size={15} strokeWidth={1.6} className="flex-none opacity-40" />
            )}
            {option}
          </label>
        );
      })}
    </div>
  );
}

export function Switch({ checked, onChange, label, size = "md" }) {
  const dims = size === "sm" ? "h-6 w-11 px-0.5" : "h-8 w-14 px-1";
  const knob = size === "sm" ? "size-5" : "size-6";
  const shift = size === "sm" ? "translate-x-5" : "translate-x-6";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex flex-none items-center rounded-full ${dims} transition-colors duration-300 ${
        checked ? "bg-brand" : "bg-line"
      }`}
    >
      <span
        className={`block rounded-full bg-surface shadow-sm transition-transform duration-300 ${knob} ${
          checked ? shift : "translate-x-0"
        }`}
      />
    </button>
  );
}

export function SaveBar({ onSave, label = "Save", className = "" }) {
  return (
    <div className={`mt-6 flex items-center justify-end ${className}`}>
      <button
        type="button"
        onClick={onSave}
        className="inline-flex h-12 items-center gap-2 rounded-xl bg-brand px-7 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
      >
        <Check size={17} strokeWidth={2.6} />
        {label}
      </button>
    </div>
  );
}

export function ConnectionStatusBadge({ status, testedAt, errorMessage }) {
  if (!status && !testedAt) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-input px-3 py-1 text-[12px] font-semibold text-ink-soft">
        Not tested yet
      </span>
    );
  }
  const ok = status === "connected";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold ${
          ok ? "bg-green-bg text-green-text" : "bg-red-bg text-red-text"
        }`}
      >
        <span className={`size-2 rounded-full ${ok ? "bg-green-text" : "bg-red-text"}`} />
        {ok ? "Connected" : "Connection Failed"}
      </span>
      {testedAt && (
        <span className="text-[12px] text-ink-muted">
          Last tested: {new Date(testedAt).toLocaleString()}
        </span>
      )}
      {!ok && errorMessage && (
        <span className="text-[12px] font-medium text-red-text">({errorMessage})</span>
      )}
    </div>
  );
}

/** Settings form: API se load, save par API par PUT. */
export function useSettingsStore(storageKey, defaults) {
  const [values, setValues] = useState(defaults);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    loadSettings(storageKey, defaults)
      .then((data) => alive && setValues(data))
      .catch((error) => alive && showToast(error.message, "error"))
      .finally(() => alive && setLoaded(true));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  const update = (key) => (value) =>
    setValues((current) => ({
      ...current,
      [key]: value && value.target ? value.target.value : value,
    }));

  const save = async (message = "Settings saved") => {
    try {
      await saveSettings(storageKey, values);
      showToast(message);
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  return { values, update, setValues, save, loaded };
}

/** Center popup — Escape / backdrop click se band, background scroll lock. */
export function Dialog({
  open,
  onClose,
  title,
  description,
  icon: Icon,
  children,
  footer,
  widthClass = "max-w-[520px]",
}) {
  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[80] grid place-items-center bg-ink/45 p-4 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-dialog-title"
        onClick={(event) => event.stopPropagation()}
        className={`w-full ${widthClass} animate-pop rounded-2xl bg-surface shadow-2xl shadow-black/25 ring-1 ring-line`}
      >
        <div className="flex items-start gap-3.5 p-6">
          {Icon && (
            <span className="grid size-12 flex-none place-items-center rounded-xl bg-brand-soft text-brand">
              <Icon size={22} strokeWidth={2} />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h3 id="settings-dialog-title" className="text-lg font-bold text-ink">
              {title}
            </h3>
            {description && (
              <p className="mt-1 text-[13.5px] leading-relaxed text-ink-soft">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 flex-none place-items-center rounded-full text-ink-soft transition hover:bg-hover hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>

        {children && <div className="px-6 pb-6">{children}</div>}

        {footer && (
          <div className="flex justify-end gap-3 border-t border-line-soft px-6 py-4">{footer}</div>
        )}
      </div>
    </div>,
    document.body
  );
}
