import { useMemo, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, ChevronDown, LogOut, Search, X } from "lucide-react";
import { navigation } from "../data/navigation.jsx";
import { useAuthStore } from "../store/authStore.js";
import { showToast } from "../store/toastStore.js";
import useLanguage from "../store/languageStore.js";
import Logo from "./Logo.jsx";

export default function Sidebar({ open = false, onClose }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuthStore();
  const { t } = useLanguage();
  const [query, setQuery] = useState("");
  const [sectionOpen, setSectionOpen] = useState({});
  const [toggled, setToggled] = useState({});

  const search = query.trim().toLowerCase();

  const groups = useMemo(() => {
    const visibleNavigation = navigation.map((group) => ({
      ...group,
      items: group.items
        .filter((item) => !item.hidden)
        .map((item) =>
          item.children
            ? { ...item, children: item.children.filter((child) => !child.hidden) }
            : item
        ),
    }));

    if (!search) return visibleNavigation;

    return visibleNavigation
      .map((group) => ({
        ...group,
        items: group.items
          .map((item) => {
            if (!item.children) return item;
            const parentMatches =
              item.label.toLowerCase().includes(search) ||
              t(item.label).toLowerCase().includes(search);
            return {
              ...item,
              children: parentMatches
                ? item.children
                : item.children.filter(
                    (child) =>
                      child.label.toLowerCase().includes(search) ||
                      t(child.label).toLowerCase().includes(search)
                  ),
            };
          })
          .filter(
            (item) =>
              item.label.toLowerCase().includes(search) ||
              t(item.label).toLowerCase().includes(search) ||
              (item.children && item.children.length > 0)
          ),
      }))
      .filter((group) => group.items.length > 0);
  }, [search, t]);

  const sectionHasActive = (group) =>
    group.items.some(
      (item) =>
        item.path === location.pathname ||
        (item.children || []).some((child) => child.path === location.pathname)
    );

  const isSectionOpen = (group) => {
    if (search) return true;
    /* active route hamesha jeetta hai (BUG-14 fix) */
    if (sectionHasActive(group)) return true;
    const saved = sectionOpen[group.section];
    if (saved !== undefined) return saved;
    return true;
  };

  const toggleSection = (group) =>
    setSectionOpen((prev) => ({ ...prev, [group.section]: !isSectionOpen(group) }));

  const isGroupOpen = (item) => {
    if (search) return true;
    if ((item.children || []).some((child) => child.path === location.pathname)) return true;
    if (toggled[item.label] !== undefined) return toggled[item.label];
    return false;
  };

  const itemClass = (isActive) =>
    `group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[14.5px] font-semibold transition-all duration-200 ${
      isActive
        ? "bg-brand text-white shadow-[0_10px_22px_-14px_rgba(212,13,22,0.95)]"
        : "text-white/80 hover:bg-white/10 hover:text-white"
    }`;

  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-[274px] flex-none bg-page p-0 transition-transform duration-300 ease-out lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:translate-x-0 lg:py-3 lg:pl-3 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
      <div className="relative flex h-full w-full flex-col overflow-hidden rounded-none bg-sidebar shadow-[0_28px_60px_-34px_rgba(0,0,0,0.85)] lg:rounded-[26px]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className="absolute right-2 top-2 z-20 grid size-8 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 lg:hidden"
        >
          <X size={16} />
        </button>

        <div className="flex flex-none items-center justify-center px-2 pb-1 pt-2">
          <Logo tone="dark" className="h-auto w-full" />
        </div>

        <div className="px-3.5 pb-1">
          <div className="flex h-11 items-center gap-2.5 rounded-xl bg-white/8 px-3.5 text-white/60 transition focus-within:bg-white/12 focus-within:ring-1 focus-within:ring-white/20">
            <Search size={16} className="flex-none" />
            <input
              type="text"
              placeholder={t("Search here")}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label={t("Search here")}
              className="w-full bg-transparent text-[13.5px] text-white outline-none placeholder:text-white/45"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="grid size-5 flex-none place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        <nav className="mt-2 flex-1 overflow-y-auto px-3 pb-3">
          {groups.map((group, groupIndex) => {
            const open = isSectionOpen(group);

            return (
              <div key={`${group.section}-${groupIndex}`} className="pb-1">
                <button
                  type="button"
                  onClick={() => toggleSection(group)}
                  aria-expanded={open}
                  className="mt-1.5 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition hover:bg-white/5"
                >
                  <span className="flex-1 text-[10.5px] font-bold uppercase tracking-[0.16em] text-white/60">
                    {t(group.section)}
                  </span>
                  <ChevronDown
                    size={13}
                    className={`flex-none text-white/35 transition-transform duration-300 ${
                      open ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <div
                  aria-hidden={!open}
                  style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
                  className={`grid transition-all duration-300 ease-out ${
                    open ? "opacity-100" : "opacity-0"
                  }`}
                >
                  <div className="min-h-0 overflow-hidden">
                    <ul className="space-y-1 py-1">
                      {group.items.map((item) => {
                        const hasChildren = Boolean(item.children);
                        const childOpen = hasChildren && isGroupOpen(item);
                        const Icon = item.icon;
                        const groupActive =
                          hasChildren &&
                          item.children.some((child) => child.path === location.pathname);

                        if (!hasChildren) {
                          return (
                            <li key={item.label}>
                              <NavLink to={item.path} end className={({ isActive }) => itemClass(isActive)}>
                                {({ isActive }) => (
                                  <>
                                    {Icon && (
                                      <Icon
                                        size={18}
                                        strokeWidth={1.9}
                                        className={`flex-none ${
                                          isActive ? "text-white" : "text-white/70"
                                        }`}
                                      />
                                    )}
                                    <span className="truncate">{t(item.label)}</span>
                                  </>
                                )}
                              </NavLink>
                            </li>
                          );
                        }

                        return (
                          <li key={item.label}>
                            <button
                              type="button"
                              aria-expanded={childOpen}
                              onClick={() =>
                                setToggled((prev) => ({ ...prev, [item.label]: !childOpen }))
                              }
                              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[14.5px] font-semibold transition-all duration-200 ${
                                groupActive
                                  ? "bg-white/10 text-white"
                                  : "text-white/80 hover:bg-white/10 hover:text-white"
                              }`}
                            >
                              {Icon && <Icon size={18} strokeWidth={1.9} className="flex-none text-white/70" />}
                              <span className="flex-1 truncate text-left">{t(item.label)}</span>
                              <ChevronDown
                                size={14}
                                className={`flex-none text-white/50 transition-transform duration-300 ${
                                  childOpen ? "rotate-180" : ""
                                }`}
                              />
                            </button>

                            <div
                              aria-hidden={!childOpen}
                              style={{ gridTemplateRows: childOpen ? "1fr" : "0fr" }}
                              className={`grid transition-all duration-300 ease-out ${
                                childOpen ? "opacity-100" : "opacity-0"
                              }`}
                            >
                              <div className="min-h-0 overflow-hidden">
                                <ul className="mb-1 ml-4 mt-1 space-y-0.5 border-l border-white/10 pl-3">
                                  {item.children.map((child) => (
                                    <li key={child.path}>
                                      <NavLink
                                        to={child.path}
                                        className={({ isActive }) =>
                                          `flex w-full items-center rounded-lg px-2.5 py-2 text-[13px] transition-all duration-200 ${
                                            isActive
                                              ? "bg-brand font-semibold text-white shadow-[0_8px_18px_-12px_rgba(212,13,22,0.95)]"
                                              : "font-medium text-white/60 hover:bg-white/10 hover:text-white"
                                          }`
                                        }
                                      >
                                        {t(child.label)}
                                      </NavLink>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}

          {groups.length === 0 && (
            <p className="px-3 py-5 text-sm text-white/60">{t("No menu found")}</p>
          )}
          {/* promo card — menu ke end mein (settings ke neeche) */}
          <div className="relative mx-2 mb-2 mt-3 overflow-hidden rounded-2xl bg-white/10 px-4 pb-[62px] pt-3 ring-1 ring-white/10">
          <p className="relative z-10 max-w-[130px] text-[12px] font-bold leading-snug text-white">
            Move Smarter
            <br />
            with SastiSawari
          </p>

          <button
            type="button"
            onClick={() => navigate("/booking-history/cab")}
            className="relative z-10 mt-2.5 inline-flex items-center gap-1 rounded-full bg-brand px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-brand-dark active:scale-95"
          >
            Learn More
            <ArrowRight size={12} />
          </button>

          <img
            src="/images/sasti-car.png"
            alt=""
            aria-hidden="true"
              className="pointer-events-none absolute bottom-0 right-0 w-[92px] object-contain"
            />
          </div>
        </nav>

        <div className="px-3 pb-3">
          <button
            type="button"
            onClick={() => {
              logout();
              showToast("Logged out successfully");
              navigate("/login-page", { replace: true });
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[14px] font-semibold text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            <LogOut size={18} strokeWidth={2} />
            {t("Log out")}
          </button>
        </div>
      </div>
      </aside>
    </>
  );
}
