import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Coins,
  MapPin,
  Navigation,
  Pencil,
  Plus,
  RotateCcw,
  Route,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { api } from "../api/client.js";
import CityModal from "../components/intercity/CityModal.jsx";
import CorridorModal from "../components/intercity/CorridorModal.jsx";
import PageHero from "../components/PageHero.jsx";
import {
  FieldLabel,
  SaveBar,
  SettingInput,
  SettingsCard,
  Switch,
} from "../components/SettingsUI.jsx";
import { confirmDelete } from "../store/confirmStore.js";
import { showToast } from "../store/toastStore.js";
import { formatRs } from "../utils/format.js";
import {
  DEFAULT_INTERCITY_SETTINGS,
  SHARED_PRICING_MODES,
  TOLL_MODES,
  validateCorridorInput,
  validateRideModeSettings,
  validateTollSettings,
} from "../utils/intercityValidation.js";

const TABS = [
  { id: "cities", label: "Supported Cities", icon: MapPin },
  { id: "corridors", label: "Corridor Pricing", icon: Route },
  { id: "pricing", label: "Modes & Tolls", icon: Coins },
];

const inputSelectClass =
  "mt-2 h-11 w-full rounded-xl border border-line bg-input px-3.5 text-sm text-ink outline-none transition focus:border-brand";

function formatTollLabel(mode, amount) {
  if (mode === "included_in_fare") return "Included in fare";
  if (mode === "charged_separately") {
    return Number(amount) > 0
      ? `Separate (${formatRs(amount)})`
      : "Charged separately";
  }
  if (mode === "corridor_calculated") {
    return Number(amount) > 0
      ? `Corridor (${formatRs(amount)})`
      : "Corridor calculated";
  }
  return "Global policy";
}

export default function IntercitySettings() {
  const [activeTab, setActiveTab] = useState("cities");
  const [loading, setLoading] = useState(true);

  const [existingService, setExistingService] = useState(null);
  const [vehicleTypes, setVehicleTypes] = useState([]);
  const [cities, setCities] = useState([]);
  const [corridors, setCorridors] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_INTERCITY_SETTINGS);
  const [settingsDirty, setSettingsDirty] = useState(false);

  const [citySearch, setCitySearch] = useState("");
  const [cityModal, setCityModal] = useState(null);

  const [corridorOriginFilter, setCorridorOriginFilter] = useState("");
  const [corridorDestFilter, setCorridorDestFilter] = useState("");
  const [corridorStatusFilter, setCorridorStatusFilter] = useState("all");
  const [corridorModal, setCorridorModal] = useState(null);

  const [savingSettings, setSavingSettings] = useState(false);
  const [sectionError, setSectionError] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    const pendingErrors = [];

    const [servicesRes, vehiclesRes, citiesRes, corridorsRes, settingsRes] =
      await Promise.allSettled([
        api.get("/admin/services"),
        api.get("/admin/vehicles/types"),
        api.get("/admin/intercity/cities"),
        api.get("/admin/intercity/corridors"),
        api.get("/admin/intercity/settings"),
      ]);

    if (servicesRes.status === "fulfilled" && Array.isArray(servicesRes.value)) {
      const found =
        servicesRes.value.find(
          (svc) => svc.id === "svc-city-to-city" || svc.service_key === "svc-city-to-city"
        ) || null;
      setExistingService(found);
    }

    const loadedVehicles =
      vehiclesRes.status === "fulfilled" && Array.isArray(vehiclesRes.value)
        ? vehiclesRes.value
        : [];
    setVehicleTypes(loadedVehicles);

    if (citiesRes.status === "fulfilled") {
      setCities(Array.isArray(citiesRes.value) ? citiesRes.value : []);
    } else {
      pendingErrors.push(`Cities: ${citiesRes.reason?.message || "Unavailable"}`);
    }

    if (corridorsRes.status === "fulfilled") {
      setCorridors(Array.isArray(corridorsRes.value) ? corridorsRes.value : []);
    } else {
      pendingErrors.push(
        `Corridors: ${corridorsRes.reason?.message || "Unavailable"}`
      );
    }

    if (
      settingsRes.status === "fulfilled" &&
      settingsRes.value &&
      typeof settingsRes.value === "object"
    ) {
      setSettings({
        ...DEFAULT_INTERCITY_SETTINGS,
        ...settingsRes.value,
      });
      setSettingsDirty(false);
    } else if (settingsRes.status === "rejected") {
      pendingErrors.push(
        `Settings: ${settingsRes.reason?.message || "Unavailable"}`
      );
    }

    if (pendingErrors.length > 0) {
      showToast(pendingErrors[0], "error");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const cityById = useMemo(
    () => new Map(cities.map((c) => [String(c.id), c])),
    [cities]
  );

  const filteredCities = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    if (!q) return cities;
    return cities.filter((c) => String(c.name || "").toLowerCase().includes(q));
  }, [cities, citySearch]);

  const filteredCorridors = useMemo(() => {
    return corridors.filter((item) => {
      if (
        corridorOriginFilter &&
        String(item.origin_city_id) !== corridorOriginFilter
      ) {
        return false;
      }
      if (
        corridorDestFilter &&
        String(item.destination_city_id) !== corridorDestFilter
      ) {
        return false;
      }
      if (corridorStatusFilter === "active" && !item.is_active) return false;
      if (corridorStatusFilter === "inactive" && item.is_active) return false;
      return true;
    });
  }, [
    corridors,
    corridorOriginFilter,
    corridorDestFilter,
    corridorStatusFilter,
  ]);

  const hasCorridorFilters = Boolean(
    corridorOriginFilter || corridorDestFilter || corridorStatusFilter !== "all"
  );

  const handleSaveCity = async (payload, cityId) => {
    if (cityId) {
      const updated = await api.put(
        `/admin/intercity/cities/${encodeURIComponent(cityId)}`,
        payload
      );
      setCities((prev) =>
        prev.map((c) => (c.id === cityId ? updated || { ...c, ...payload } : c))
      );
      showToast("Supported city updated");
    } else {
      const created = await api.post("/admin/intercity/cities", payload);
      setCities((prev) => [...prev, created]);
      showToast("Supported city added");
    }
  };

  const handleToggleCity = async (city) => {
    const nextActive = !city.is_active;
    try {
      const updated = await api.put(
        `/admin/intercity/cities/${encodeURIComponent(city.id)}`,
        {
          name: city.name,
          latitude: city.latitude,
          longitude: city.longitude,
          is_active: nextActive,
        }
      );
      setCities((prev) =>
        prev.map((c) =>
          c.id === city.id ? updated || { ...c, is_active: nextActive } : c
        )
      );
      showToast(`${city.name} marked ${nextActive ? "active" : "inactive"}`);
    } catch (err) {
      showToast(err.message || "Failed to update city status", "error");
    }
  };

  const handleDeleteCity = async (city) => {
    await confirmDelete(async () => {
      try {
        await api.delete(
          `/admin/intercity/cities/${encodeURIComponent(city.id)}`
        );
        setCities((prev) => prev.filter((c) => c.id !== city.id));
        showToast("Supported city deleted");
      } catch (err) {
        showToast(err.message || "Failed to delete supported city", "error");
      }
    }, `Delete supported city "${city.name}"?`);
  };

  const handleSaveCorridor = async (payload, corridorId) => {
    if (corridorId) {
      const updated = await api.put(
        `/admin/intercity/corridors/${encodeURIComponent(corridorId)}`,
        payload
      );
      setCorridors((prev) =>
        prev.map((c) =>
          c.id === corridorId ? updated || { ...c, ...payload } : c
        )
      );
      showToast("Corridor pricing updated");
    } else {
      const created = await api.post("/admin/intercity/corridors", payload);
      setCorridors((prev) => [...prev, created]);
      showToast("Corridor pricing added");
    }
  };

  const handleToggleCorridor = async (corridor) => {
    const nextActive = !corridor.is_active;
    const candidate = { ...corridor, is_active: nextActive };
    const check = validateCorridorInput(
      candidate,
      corridors,
      cities,
      vehicleTypes,
      corridor.id
    );
    if (!check.ok) {
      showToast(check.error, "error");
      return;
    }

    try {
      const updated = await api.put(
        `/admin/intercity/corridors/${encodeURIComponent(corridor.id)}`,
        check.value
      );
      setCorridors((prev) =>
        prev.map((c) =>
          c.id === corridor.id ? updated || { ...c, is_active: nextActive } : c
        )
      );
      showToast(`Corridor marked ${nextActive ? "active" : "inactive"}`);
    } catch (err) {
      showToast(err.message || "Failed to update corridor status", "error");
    }
  };

  const handleDeleteCorridor = async (corridor) => {
    await confirmDelete(async () => {
      try {
        await api.delete(
          `/admin/intercity/corridors/${encodeURIComponent(corridor.id)}`
        );
        setCorridors((prev) => prev.filter((c) => c.id !== corridor.id));
        showToast("Corridor deleted");
      } catch (err) {
        showToast(err.message || "Failed to delete corridor", "error");
      }
    }, "Delete this Intercity corridor?");
  };

  const updateSetting = (key, value) => {
    setSettingsDirty(true);
    setSectionError("");
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const persistIntercitySettings = async () => {
    setSectionError("");
    const modeCheck = validateRideModeSettings(settings);
    if (!modeCheck.ok) {
      setSectionError(modeCheck.error);
      showToast(modeCheck.error, "error");
      return;
    }

    const tollCheck = validateTollSettings(settings);
    if (!tollCheck.ok) {
      setSectionError(tollCheck.error);
      showToast(tollCheck.error, "error");
      return;
    }

    const payload = {
      ...modeCheck.value,
      ...tollCheck.value,
    };

    setSavingSettings(true);
    try {
      const saved = await api.put("/admin/intercity/settings", payload);
      setSettings({
        ...DEFAULT_INTERCITY_SETTINGS,
        ...(saved || payload),
      });
      setSettingsDirty(false);
      showToast("Intercity settings saved");
    } catch (err) {
      const message =
        err?.message || "Failed to save Intercity settings.";
      setSectionError(message);
      showToast(message, "error");
    } finally {
      setSavingSettings(false);
    }
  };

  const activeCitiesCount = cities.filter((c) => c.is_active).length;
  const activeCorridorsCount = corridors.filter((c) => c.is_active).length;
  const currentTollLabel =
    TOLL_MODES.find((m) => m.value === settings.default_toll_mode)?.label ||
    "Included in Fare";
  const selectedSharedMode = SHARED_PRICING_MODES.find(
    (m) => m.value === settings.shared_pricing_mode
  );

  return (
    <div className="flex flex-col gap-5 p-4 sm:p-6 lg:p-7">
      <PageHero
        title="Intercity (City to City)"
        crumb="Service Management / Intercity"
        icon={Navigation}
      />

      {/* Clean 3-Card Summary Strip */}
      <div className="grid gap-3.5 md:grid-cols-3">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-line/70 bg-surface p-4 shadow-xs">
          <div className="flex items-center gap-3.5">
            <span className="grid size-11 flex-none place-items-center rounded-xl bg-brand-soft text-brand">
              <CheckCircle2 size={20} />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                City-to-City Service
              </p>
              <div className="mt-1 flex items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    existingService?.status
                      ? "bg-green-bg text-green-text"
                      : "bg-input text-ink-muted"
                  }`}
                >
                  {loading
                    ? "Loading…"
                    : existingService?.status
                      ? "Enabled"
                      : existingService
                        ? "Disabled"
                        : "Not Found"}
                </span>
              </div>
            </div>
          </div>
          <Link
            to="/services"
            className="text-xs font-semibold text-brand hover:underline"
          >
            Manage
          </Link>
        </div>

        <div className="flex items-center gap-3.5 rounded-2xl border border-line/70 bg-surface p-4 shadow-xs">
          <span className="grid size-11 flex-none place-items-center rounded-xl bg-brand-soft text-brand">
            <MapPin size={20} />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Supported Cities
            </p>
            <p className="mt-0.5 text-xl font-extrabold text-ink">
              {activeCitiesCount}{" "}
              <span className="text-xs font-semibold text-ink-muted">
                active of {cities.length}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-2xl border border-line/70 bg-surface p-4 shadow-xs">
          <span className="grid size-11 flex-none place-items-center rounded-xl bg-brand-soft text-brand">
            <Route size={20} />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Corridors & Policy
            </p>
            <p className="mt-0.5 text-xl font-extrabold text-ink">
              {activeCorridorsCount}{" "}
              <span className="text-xs font-semibold text-ink-muted">
                active corridors
              </span>
            </p>
            <p className="mt-0.5 truncate text-[11.5px] font-medium text-ink-soft">
              {[
                settings.personal_enabled && "Personal",
                settings.shared_enabled && "Shared",
              ]
                .filter(Boolean)
                .join(" + ")}{" "}
              • {settings.motorway_toll_enabled ? currentTollLabel : "Tolls Off"}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-line/70 bg-surface p-1.5 shadow-xs">
        {TABS.map((tab) => {
          const { id, label, icon: TabIcon } = tab;
          const selected = activeTab === id;
          const countBadge =
            id === "cities"
              ? cities.length
              : id === "corridors"
                ? corridors.length
                : null;

          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13.5px] font-semibold transition ${
                selected
                  ? "bg-brand text-white shadow-sm shadow-brand/25"
                  : "text-ink-soft hover:bg-hover hover:text-ink"
              }`}
            >
              <TabIcon size={16} />
              <span>{label}</span>
              {countBadge !== null && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    selected
                      ? "bg-white/20 text-white"
                      : "bg-page text-ink-muted"
                  }`}
                >
                  {countBadge}
                </span>
              )}
              {id === "pricing" && settingsDirty && (
                <span
                  title="Unsaved changes"
                  className={`size-2 rounded-full ${
                    selected ? "bg-white" : "bg-amber-text"
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Supported Cities */}
      {activeTab === "cities" && (
        <section className="animate-rise rounded-[22px] border border-line/70 bg-surface p-4 shadow-[0_14px_34px_-28px_rgba(20,22,28,0.6)] sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full max-w-xs">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
              />
              <input
                type="text"
                value={citySearch}
                onChange={(e) => setCitySearch(e.target.value)}
                placeholder="Search cities by name"
                className="h-11 w-full rounded-xl border border-line bg-input pl-10 pr-4 text-sm text-ink outline-none transition focus:border-brand"
              />
            </div>

            <button
              type="button"
              onClick={() => setCityModal({ mode: "add", city: null })}
              className="flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
            >
              <Plus size={16} />
              Add City
            </button>
          </div>

          <div className="mt-5 overflow-x-auto">
            {loading ? (
              <p className="py-10 text-center text-sm text-ink-soft">
                Loading supported cities…
              </p>
            ) : (
              <table className="w-full min-w-[640px] border-separate border-spacing-0 text-sm">
                <thead>
                  <tr>
                    {[
                      "City Name",
                      "Coordinates (Lat, Lng)",
                      "Status",
                      "Actions",
                    ].map((col) => (
                      <th
                        key={col}
                        className="whitespace-nowrap bg-table-head px-4 py-3 text-left font-semibold text-ink first:rounded-l-[10px] last:rounded-r-[10px]"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredCities.map((city) => (
                    <tr key={city.id} className="transition hover:bg-hover">
                      <td className="border-b border-line-soft px-4 py-3.5 font-semibold text-ink">
                        {city.name}
                      </td>
                      <td className="border-b border-line-soft px-4 py-3.5 font-mono text-xs text-ink-soft">
                        {city.latitude}, {city.longitude}
                      </td>
                      <td className="border-b border-line-soft px-4 py-3.5">
                        <div className="inline-flex items-center gap-2.5">
                          <Switch
                            size="sm"
                            checked={Boolean(city.is_active)}
                            onChange={() => handleToggleCity(city)}
                            label={`Toggle active status for ${city.name}`}
                          />
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              city.is_active
                                ? "bg-green-bg text-green-text"
                                : "bg-input text-ink-muted"
                            }`}
                          >
                            {city.is_active ? "Active" : "Inactive"}
                          </span>
                        </div>
                      </td>
                      <td className="border-b border-line-soft px-4 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setCityModal({ mode: "edit", city })}
                            aria-label={`Edit ${city.name}`}
                            className="grid size-9 place-items-center rounded-xl text-ink-soft transition hover:bg-input hover:text-ink"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCity(city)}
                            aria-label={`Delete ${city.name}`}
                            className="grid size-9 place-items-center rounded-xl text-brand transition hover:bg-brand-soft"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredCities.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-12 text-center text-ink-muted"
                      >
                        {cities.length === 0
                          ? "No supported cities added yet. Add at least two cities to create corridors."
                          : "No cities match your search."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </section>
      )}

      {/* Tab 2: Corridor Pricing */}
      {activeTab === "corridors" && (
        <section className="animate-rise rounded-[22px] border border-line/70 bg-surface p-4 shadow-[0_14px_34px_-28px_rgba(20,22,28,0.6)] sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter origin city"
                value={corridorOriginFilter}
                onChange={(e) => setCorridorOriginFilter(e.target.value)}
                className="h-11 rounded-xl border border-line bg-input px-3 text-sm text-ink outline-none focus:border-brand"
              >
                <option value="">All Origins</option>
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    From: {c.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter destination city"
                value={corridorDestFilter}
                onChange={(e) => setCorridorDestFilter(e.target.value)}
                className="h-11 rounded-xl border border-line bg-input px-3 text-sm text-ink outline-none focus:border-brand"
              >
                <option value="">All Destinations</option>
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    To: {c.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter corridor status"
                value={corridorStatusFilter}
                onChange={(e) => setCorridorStatusFilter(e.target.value)}
                className="h-11 rounded-xl border border-line bg-input px-3 text-sm text-ink outline-none focus:border-brand"
              >
                <option value="all">All Status</option>
                <option value="active">Active Only</option>
                <option value="inactive">Inactive Only</option>
              </select>

              {hasCorridorFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setCorridorOriginFilter("");
                    setCorridorDestFilter("");
                    setCorridorStatusFilter("all");
                  }}
                  className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-line bg-page px-3 text-xs font-semibold text-ink-soft transition hover:bg-hover hover:text-ink"
                >
                  <RotateCcw size={14} />
                  Reset
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setCorridorModal({ mode: "add", corridor: null })}
              className="flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
            >
              <Plus size={16} />
              Add Corridor
            </button>
          </div>

          <div className="mt-5 overflow-x-auto">
            {loading ? (
              <p className="py-10 text-center text-sm text-ink-soft">
                Loading corridor pricing…
              </p>
            ) : (
              <table className="w-full min-w-[920px] border-separate border-spacing-0 text-sm">
                <thead>
                  <tr>
                    {[
                      "Route",
                      "Vehicle",
                      "Base Fare",
                      "Included Dist.",
                      "Extra / KM",
                      "Toll Policy",
                      "Status",
                      "Actions",
                    ].map((col) => (
                      <th
                        key={col}
                        className="whitespace-nowrap bg-table-head px-4 py-3 text-left font-semibold text-ink first:rounded-l-[10px] last:rounded-r-[10px]"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredCorridors.map((corridor) => {
                    const originName =
                      corridor.origin_city_name ||
                      cityById.get(String(corridor.origin_city_id))?.name ||
                      corridor.origin_city_id;
                    const destName =
                      corridor.destination_city_name ||
                      cityById.get(String(corridor.destination_city_id))?.name ||
                      corridor.destination_city_id;

                    return (
                      <tr
                        key={corridor.id}
                        className="transition hover:bg-hover"
                      >
                        <td className="border-b border-line-soft px-4 py-3.5 font-semibold text-ink">
                          <span className="inline-flex items-center gap-1.5">
                            <span>{originName}</span>
                            <ArrowRight
                              size={14}
                              className="text-ink-muted"
                            />
                            <span>{destName}</span>
                          </span>
                        </td>
                        <td className="border-b border-line-soft px-4 py-3.5">
                          <span className="rounded-lg bg-page px-2.5 py-1 font-mono text-xs font-semibold text-ink-soft ring-1 ring-line-soft">
                            {corridor.vehicle_type_code || "All Vehicles"}
                          </span>
                        </td>
                        <td className="border-b border-line-soft px-4 py-3.5 font-semibold text-ink">
                          {formatRs(corridor.base_fare)}
                        </td>
                        <td className="border-b border-line-soft px-4 py-3.5 text-ink">
                          {corridor.included_distance_km} km
                        </td>
                        <td className="border-b border-line-soft px-4 py-3.5 text-ink">
                          {formatRs(corridor.extra_per_km_rate)}
                        </td>
                        <td className="border-b border-line-soft px-4 py-3.5 text-xs text-ink-soft">
                          {formatTollLabel(
                            corridor.toll_mode,
                            corridor.toll_amount
                          )}
                        </td>
                        <td className="border-b border-line-soft px-4 py-3.5">
                          <Switch
                            size="sm"
                            checked={Boolean(corridor.is_active)}
                            onChange={() => handleToggleCorridor(corridor)}
                            label={`Toggle corridor ${originName} to ${destName}`}
                          />
                        </td>
                        <td className="border-b border-line-soft px-4 py-3.5">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setCorridorModal({ mode: "edit", corridor })
                              }
                              aria-label="Edit corridor"
                              className="grid size-9 place-items-center rounded-xl text-ink-soft transition hover:bg-input hover:text-ink"
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCorridor(corridor)}
                              aria-label="Delete corridor"
                              className="grid size-9 place-items-center rounded-xl text-brand transition hover:bg-brand-soft"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredCorridors.length === 0 && (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-4 py-12 text-center text-ink-muted"
                      >
                        {corridors.length === 0
                          ? "No corridors configured yet. Add an Origin → Destination corridor to set Intercity route pricing."
                          : "No corridors match the active filters."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </section>
      )}

      {/* Tab 3: Modes & Toll Settings (Mandatory Settings Only) */}
      {activeTab === "pricing" && (
        <div className="animate-rise space-y-5">
          {sectionError && (
            <div className="rounded-xl bg-red-bg px-4 py-3 text-[13px] font-semibold text-red-text">
              {sectionError}
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-2">
            {/* Booking Modes */}
            <SettingsCard
              icon={Users}
              title="Booking Modes"
              description="Enable Personal or Shared bookings and configure mandatory seat rules."
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-line-soft bg-page/60 px-4 py-3">
                  <div>
                    <p className="text-[13.5px] font-semibold text-ink">
                      Personal Rides
                    </p>
                    <p className="text-[11.5px] text-ink-soft">
                      Full vehicle booking
                    </p>
                  </div>
                  <Switch
                    size="sm"
                    checked={Boolean(settings.personal_enabled)}
                    onChange={(checked) =>
                      updateSetting("personal_enabled", checked)
                    }
                    label="Enable personal Intercity rides"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-line-soft bg-page/60 px-4 py-3">
                  <div>
                    <p className="text-[13.5px] font-semibold text-ink">
                      Shared Rides
                    </p>
                    <p className="text-[11.5px] text-ink-soft">
                      Per-seat booking
                    </p>
                  </div>
                  <Switch
                    size="sm"
                    checked={Boolean(settings.shared_enabled)}
                    onChange={(checked) =>
                      updateSetting("shared_enabled", checked)
                    }
                    label="Enable shared Intercity rides"
                  />
                </div>
              </div>

              {settings.personal_enabled && (
                <div>
                  <FieldLabel info="Multiplier applied to corridor base fare for Personal bookings.">
                    Personal Fare Multiplier *
                  </FieldLabel>
                  <SettingInput
                    type="number"
                    min="0.1"
                    step="any"
                    value={settings.personal_multiplier}
                    onChange={(e) =>
                      updateSetting("personal_multiplier", e.target.value)
                    }
                    ariaLabel="Personal ride multiplier"
                  />
                </div>
              )}

              {settings.shared_enabled && (
                <div className="space-y-4 border-t border-line-soft pt-4">
                  <div>
                    <FieldLabel info="Method used to compute per-seat fare for Shared rides.">
                      Shared Per-Seat Pricing Method *
                    </FieldLabel>
                    <select
                      value={settings.shared_pricing_mode}
                      onChange={(e) =>
                        updateSetting("shared_pricing_mode", e.target.value)
                      }
                      className={inputSelectClass}
                    >
                      {SHARED_PRICING_MODES.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                    {selectedSharedMode && (
                      <p className="mt-1.5 text-[11.5px] text-ink-muted">
                        {selectedSharedMode.description}
                      </p>
                    )}
                  </div>

                  {settings.shared_pricing_mode === "fixed_per_seat" && (
                    <div>
                      <FieldLabel>Fixed Per-Seat Base Rate (Rs) *</FieldLabel>
                      <SettingInput
                        prefix="Rs"
                        type="number"
                        min="0"
                        step="any"
                        value={settings.shared_per_seat_rate}
                        onChange={(e) =>
                          updateSetting("shared_per_seat_rate", e.target.value)
                        }
                        ariaLabel="Fixed per-seat rate"
                      />
                    </div>
                  )}

                  {settings.shared_pricing_mode === "percentage_of_personal" && (
                    <div>
                      <FieldLabel>
                        Per-Seat Percentage of Personal Fare (%) *
                      </FieldLabel>
                      <SettingInput
                        suffix={
                          <span className="text-sm font-semibold text-ink-soft">
                            %
                          </span>
                        }
                        type="number"
                        min="1"
                        max="100"
                        step="any"
                        value={settings.shared_seat_percentage}
                        onChange={(e) =>
                          updateSetting(
                            "shared_seat_percentage",
                            e.target.value
                          )
                        }
                        ariaLabel="Shared seat percentage"
                      />
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <FieldLabel>Min Seats / Booking *</FieldLabel>
                      <SettingInput
                        type="number"
                        min="1"
                        step="1"
                        value={settings.shared_min_seats_per_booking}
                        onChange={(e) =>
                          updateSetting(
                            "shared_min_seats_per_booking",
                            e.target.value
                          )
                        }
                        ariaLabel="Minimum shared seats"
                      />
                    </div>

                    <div>
                      <FieldLabel>Max Seats / Booking *</FieldLabel>
                      <SettingInput
                        type="number"
                        min="1"
                        step="1"
                        value={settings.shared_max_seats_per_booking}
                        onChange={(e) =>
                          updateSetting(
                            "shared_max_seats_per_booking",
                            e.target.value
                          )
                        }
                        ariaLabel="Maximum shared seats"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 rounded-xl border border-line-soft bg-page/60 px-4 py-3">
                    <div>
                      <p className="text-[13px] font-semibold text-ink">
                        Use Vehicle Seating Capacity
                      </p>
                      <p className="text-[11.5px] text-ink-soft">
                        Cap shared seat pools by the assigned vehicle capacity.
                      </p>
                    </div>
                    <Switch
                      size="sm"
                      checked={Boolean(
                        settings.shared_use_vehicle_seating_capacity
                      )}
                      onChange={(checked) =>
                        updateSetting(
                          "shared_use_vehicle_seating_capacity",
                          checked
                        )
                      }
                      label="Use vehicle seating capacity"
                    />
                  </div>
                </div>
              )}
            </SettingsCard>

            {/* Toll & Motorway Policy */}
            <SettingsCard
              icon={Coins}
              title="Toll & Motorway Policy"
              description="Define default motorway and toll handling for Intercity trips."
            >
              <div className="flex items-center justify-between gap-4 rounded-xl border border-line-soft bg-page/60 px-4 py-3">
                <div>
                  <p className="text-[13.5px] font-semibold text-ink">
                    Enable Motorway & Toll Handling
                  </p>
                  <p className="text-[12px] text-ink-soft">
                    Include explicit toll calculation and fare line breakdown.
                  </p>
                </div>
                <Switch
                  size="sm"
                  checked={Boolean(settings.motorway_toll_enabled)}
                  onChange={(checked) =>
                    updateSetting("motorway_toll_enabled", checked)
                  }
                  label="Enable motorway tolls"
                />
              </div>

              {settings.motorway_toll_enabled && (
                <div className="space-y-4">
                  <div className="space-y-2.5">
                    {TOLL_MODES.map((mode) => {
                      const selected = settings.default_toll_mode === mode.value;
                      return (
                        <label
                          key={mode.value}
                          className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                            selected
                              ? "border-brand bg-brand-soft/40"
                              : "border-line-soft bg-page/50 hover:border-line"
                          }`}
                        >
                          <input
                            type="radio"
                            name="default_toll_mode"
                            value={mode.value}
                            checked={selected}
                            onChange={() =>
                              updateSetting("default_toll_mode", mode.value)
                            }
                            className="mt-1 accent-brand"
                          />
                          <div className="min-w-0">
                            <p className="text-[13.5px] font-bold text-ink">
                              {mode.label}
                            </p>
                            <p className="mt-0.5 text-[12px] text-ink-soft">
                              {mode.description}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>

                  {settings.default_toll_mode === "charged_separately" && (
                    <div>
                      <FieldLabel info="Flat toll shown separately to passengers.">
                        Separate Toll Amount (Rs) *
                      </FieldLabel>
                      <SettingInput
                        prefix="Rs"
                        type="number"
                        min="0"
                        step="any"
                        value={settings.separate_toll_amount}
                        onChange={(e) =>
                          updateSetting("separate_toll_amount", e.target.value)
                        }
                        ariaLabel="Separate toll amount"
                      />
                    </div>
                  )}

                  {settings.default_toll_mode === "corridor_calculated" && (
                    <div>
                      <FieldLabel info="Fallback toll applied when a corridor uses Corridor-Calculated Tolls without a custom amount.">
                        Default Corridor Toll (Rs) *
                      </FieldLabel>
                      <SettingInput
                        prefix="Rs"
                        type="number"
                        min="0"
                        step="any"
                        value={settings.corridor_default_toll_amount}
                        onChange={(e) =>
                          updateSetting(
                            "corridor_default_toll_amount",
                            e.target.value
                          )
                        }
                        ariaLabel="Default corridor toll amount"
                      />
                    </div>
                  )}
                </div>
              )}
            </SettingsCard>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line/70 bg-surface px-5 py-3.5 shadow-xs">
            <p className="text-xs font-medium text-ink-soft">
              {settingsDirty
                ? "You have unsaved Intercity settings changes."
                : "All Intercity mode and toll settings are synced."}
            </p>
            <SaveBar
              className="mt-0"
              label={savingSettings ? "Saving Settings…" : "Save Intercity Settings"}
              onSave={persistIntercitySettings}
            />
          </div>
        </div>
      )}

      {cityModal && (
        <CityModal
          city={cityModal.city}
          existingCities={cities}
          onClose={() => setCityModal(null)}
          onSave={handleSaveCity}
        />
      )}

      {corridorModal && (
        <CorridorModal
          corridor={corridorModal.corridor}
          existingCorridors={corridors}
          cities={cities}
          vehicleTypes={vehicleTypes}
          onClose={() => setCorridorModal(null)}
          onSave={handleSaveCorridor}
        />
      )}
    </div>
  );
}
