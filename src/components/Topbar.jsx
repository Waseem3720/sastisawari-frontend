import { useEffect, useMemo, useRef, useState } from "react";
import { useRemoteList } from "../api/collection.js";
import { useNavigate } from "react-router-dom";
import { Bell, ChevronDown, Menu, Moon, Search, SlidersHorizontal, Sun, User } from "lucide-react";
import useTheme from "../hooks/useTheme.js";
import { useAuthStore } from "../store/authStore.js";
import { showToast } from "../store/toastStore.js";
import useLanguage from "../store/languageStore.js";
import { allPages } from "../data/navigation.jsx";
import SosWidget from "./SosWidget.jsx";

const initials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

export default function Topbar({ onOpenMenu }) {
  const [sosCalls] = useRemoteList("/admin/sos/calls");
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { profile } = useAuthStore();
  const { lang, setLanguage, t } = useLanguage();
  const isDark = theme === "dark";
  const displayName = `${profile.firstName} ${profile.lastName}`.trim();
  const adminLabel = `${profile.firstName || "Admin"} ${profile.lastName || ""}`.trim();

  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    const onPointerDown = (event) => {
      if (boxRef.current && !boxRef.current.contains(event.target)) setSearchOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const results = useMemo(() => {
    const text = query.trim().toLowerCase();
    if (!text) return [];
    return allPages.filter((page) => page.label.toLowerCase().includes(text)).slice(0, 6);
  }, [query]);

  const alertCount = sosCalls.length;

  return (
    <header className="sticky top-0 z-30 bg-page px-3 pb-1 pt-3 sm:px-5 lg:px-6">
      <div className="flex h-[70px] items-center gap-2 rounded-[22px] border border-line/70 bg-surface px-2.5 shadow-[0_16px_40px_-34px_rgba(20,22,28,0.6)] sm:gap-3 sm:px-4">
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open menu"
            className="grid size-10 place-items-center rounded-full bg-input/70 text-ink-soft transition-colors duration-200 hover:bg-brand-soft hover:text-brand active:scale-95"
          >
            <Menu size={20} />
          </button>
        </div>

        <div ref={boxRef} className="relative hidden min-w-0 flex-1 md:block">
          <div className="flex h-11 items-center gap-2.5 rounded-full border border-line/80 bg-input/60 px-4 transition-colors duration-200 focus-within:border-brand/50 focus-within:bg-surface">
            <Search size={17} className="flex-none text-ink-muted" />
            <input
              type="text"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setSearchOpen(false);
                if (event.key === "Enter" && results[0]) {
                  navigate(results[0].path);
                  setQuery("");
                  setSearchOpen(false);
                }
              }}
              placeholder={t("Search by ride ID, user or driver...")}
              aria-label={t("Search pages")}
              className="w-full bg-transparent text-[14px] text-ink outline-none placeholder:text-ink-muted"
            />
            <button
              type="button"
              onClick={() => navigate("/booking-history/cab")}
              aria-label={t("Filters")}
              title={t("Filters")}
              className="grid size-9 flex-none place-items-center rounded-full bg-brand text-white shadow-[0_10px_18px_-12px_rgba(212,13,22,0.95)] transition hover:bg-brand-dark active:scale-95"
            >
              <SlidersHorizontal size={16} />
            </button>
          </div>

          {searchOpen && query.trim() && (
            <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-40 animate-pop overflow-hidden rounded-2xl border border-line bg-surface p-1.5 shadow-xl shadow-black/10">
              {results.length === 0 ? (
                <p className="px-3 py-2.5 text-sm text-ink-muted">No page found</p>
              ) : (
                <ul>
                  {results.map((page) => (
                    <li key={page.path}>
                      <button
                        type="button"
                        onClick={() => {
                          navigate(page.path);
                          setQuery("");
                          setSearchOpen(false);
                        }}
                        className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] text-ink transition hover:bg-brand-soft hover:text-brand"
                      >
                        <span className="truncate">{t(page.label)}</span>
                        <span className="flex-none text-[11.5px] text-ink-muted">{page.section}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="ml-auto flex flex-none items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() =>
              showToast(
                alertCount > 0 ? `${alertCount} new SOS alerts need attention` : "No new notifications"
              )
            }
            className="relative grid size-10 place-items-center rounded-full bg-input/70 text-ink-soft transition-colors duration-200 hover:bg-brand-soft hover:text-brand active:scale-95"
            aria-label={t("Notifications")}
            title={t("Notifications")}
          >
            <Bell size={21} strokeWidth={1.9} />
            {alertCount > 0 && (
              <span className="absolute right-0 top-0 grid size-[18px] place-items-center rounded-full bg-brand text-[10px] font-bold text-white ring-2 ring-surface">
                {alertCount}
              </span>
            )}
          </button>

          <SosWidget />

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Light mode" : "Dark mode"}
            className="grid size-10 place-items-center rounded-full bg-input/70 text-ink-soft transition-colors duration-200 hover:bg-brand-soft hover:text-brand active:scale-95"
          >
            {isDark ? <Sun size={21} strokeWidth={1.9} /> : <Moon size={21} strokeWidth={1.9} />}
          </button>

          <div className="hidden items-center gap-0.5 rounded-full border border-line/60 bg-input/70 p-1 sm:flex">
            {[
              { value: "en", label: "EN" },
              { value: "ur", label: "اردو" },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setLanguage(option.value)}
                aria-pressed={lang === option.value}
                className={`rounded-full px-3 py-1.5 text-[12px] font-bold transition-all duration-200 ${
                  lang === option.value
                    ? "bg-brand-soft text-brand ring-1 ring-brand/25"
                    : "text-ink-soft hover:bg-surface hover:text-ink"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          <span className="mx-1 hidden h-8 w-px flex-none bg-line/80 sm:block" />

          <button
            type="button"
            onClick={() => navigate("/admin-profile")}
            aria-label="Open admin profile"
            className="flex items-center gap-2.5 rounded-full border border-line/70 bg-input/50 py-1 pl-1 pr-2 text-left transition-colors duration-200 hover:border-brand/30 hover:bg-surface"
          >
            {profile.avatar ? (
              <img
                src={profile.avatar}
                alt={displayName}
                className="size-10 rounded-full object-cover ring-2 ring-brand/25"
              />
            ) : (
              <span className="grid size-10 flex-none place-items-center rounded-full bg-brand text-[13px] font-bold text-white ring-2 ring-brand/20 ring-offset-1 ring-offset-surface">
                {initials(adminLabel) || <User size={18} />}
              </span>
            )}
            <span className="hidden min-w-0 leading-tight lg:block">
              <span className="block text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">
                {t("Admin")}
              </span>
              <strong className="block max-w-[170px] truncate text-[13.5px] font-bold text-ink">
                {adminLabel}
              </strong>
            </span>
            <ChevronDown size={15} className="hidden flex-none text-ink-muted lg:block" />
          </button>
        </div>
      </div>
    </header>
  );
}
