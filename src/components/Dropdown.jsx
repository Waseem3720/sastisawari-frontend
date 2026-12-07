import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown, Search } from "lucide-react";

/**
 * Reusable dropdown. variant="filled" (All Driver highlight), "soft" (settings form
 * selects — light brand tint, halka darker than selected pill), "input" / "outline".
 * searchable=true se andar search box aa jata hai.
 */
export default function Dropdown({
  value,
  options,
  onChange,
  searchable = false,
  searchPlaceholder = "Search",
  variant = "outline",
  className = "",
  panelClassName = "",
  placeholder = "Select",
  icon = null,
  size = "md",
}) {
  const compact = size === "sm";
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const boxRef = useRef(null);
  const listId = useId();

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return options;
    return options.filter((option) => String(option).toLowerCase().includes(query));
  }, [options, search]);

  useEffect(() => {
    if (!open) return undefined;

    const onPointerDown = (event) => {
      if (boxRef.current && !boxRef.current.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  /* keyboard users ke liye active option (BUG-20) */
  useEffect(() => {
    if (!open) {
      setActiveIndex(-1);
      return;
    }
    const index = filtered.findIndex((option) => option === value);
    setActiveIndex(index >= 0 ? index : filtered.length > 0 ? 0 : -1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, search, value]);

  const pick = (option) => {
    onChange(option);
    setOpen(false);
    setSearch("");
  };

  const handleKeyDown = (event) => {
    if (!open) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) => Math.min(filtered.length - 1, current + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => Math.max(0, current - 1));
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(filtered.length - 1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const option = filtered[activeIndex];
      if (option !== undefined) pick(option);
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div className={`relative ${className}`} ref={boxRef} onKeyDown={handleKeyDown}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={
          open && activeIndex >= 0 ? `${listId}-option-${activeIndex}` : undefined
        }
        className={`flex w-full items-center justify-between border transition-all duration-200 ${
          variant === "input"
            ? "h-12 gap-2.5 rounded-xl px-3.5 text-sm font-normal text-ink"
            : variant === "soft"
              ? "h-12 gap-3 rounded-xl px-4 text-sm font-semibold text-brand"
              : `rounded-full font-medium text-ink ${compact ? "h-10 gap-2 px-3.5 text-[13px]" : "h-[52px] gap-3 px-5 text-[14.5px]"}`
        } ${
          variant === "filled"
            ? "border-transparent bg-brand text-white shadow-[0_12px_26px_-16px_rgba(212,13,22,0.95)] hover:bg-brand-dark"
            : variant === "soft"
              ? `bg-[color-mix(in_oklab,var(--color-brand)_13%,var(--color-surface))] ${
                  open ? "border-brand/60" : "border-brand/25 hover:border-brand/45"
                }`
              : `${variant === "input" ? "bg-input" : "bg-surface"} ${
                  open ? "border-brand" : "border-line hover:border-brand/40"
                }`
        }`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {icon && (
            <span
              className={`flex-none ${
                variant === "filled" ? "text-white/90" : "text-ink-muted"
              }`}
            >
              {icon}
            </span>
          )}
          <span
            className={`truncate ${
              value === ""
                ? variant === "filled"
                  ? "text-white/85"
                  : variant === "soft"
                    ? "text-brand/60"
                    : "text-ink-muted"
                : ""
            }`}
          >
            {value === "" ? placeholder : String(value)}
          </span>
        </span>
        <ChevronDown
          size={compact ? 15 : 18}
          className={`flex-none transition-transform duration-300 ${
            variant === "filled"
              ? "text-white"
              : variant === "soft"
                ? "text-brand/80"
                : "text-ink-soft"
          } ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          className={`absolute left-0 top-[calc(100%+8px)] z-40 min-w-full animate-pop overflow-hidden rounded-xl border border-line bg-surface shadow-xl shadow-black/10 ${panelClassName}`}
        >
          {searchable && (
            <div className="p-3 pb-2">
              <input
                type="text"
                autoFocus
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={searchPlaceholder}
                className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-[15px] text-ink outline-none transition focus:border-brand"
              />
            </div>
          )}

          <ul className="max-h-72 overflow-y-auto p-1.5" role="listbox" id={listId}>
            {filtered.map((option, index) => (
              <li key={String(option)}>
                <button
                  type="button"
                  role="option"
                  id={`${listId}-option-${index}`}
                  aria-selected={option === value}
                  tabIndex={-1}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => pick(option)}
                  className={`flex w-full items-center rounded-lg px-3 py-2.5 text-left text-[15px] transition-colors duration-150 ${
                    index === activeIndex ? "bg-hover" : ""
                  } ${option === value ? "font-semibold text-brand" : "text-ink"}`}
                >
                  {String(option)}
                </button>
              </li>
            ))}

            {filtered.length === 0 && (
              <li className="flex items-center gap-2 px-3 py-2.5 text-sm text-ink-muted">
                <Search size={14} /> No result found
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
