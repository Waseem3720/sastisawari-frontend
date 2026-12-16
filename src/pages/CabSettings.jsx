import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Car,
  CheckCircle2,
  Coins,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sliders,
  Trash2,
} from "lucide-react";
import { api } from "../api/client.js";
import CabZoneModal from "../components/cab/CabZoneModal.jsx";
import CabZoneFareModal from "../components/cab/CabZoneFareModal.jsx";
import PageHero from "../components/PageHero.jsx";
import {
  FieldLabel,
  SettingInput,
  SettingsCard,
  Switch,
} from "../components/SettingsUI.jsx";
import { confirmDelete } from "../store/confirmStore.js";
import { showToast } from "../store/toastStore.js";
import { formatRs } from "../utils/format.js";
import {
  DEFAULT_CAB_DISPATCH_SETTINGS,
  DEFAULT_CAB_SETTINGS,
  validateCabSettingsInput,
} from "../utils/cabValidation.js";

const TABS = [
  { id: "zones", label: "Operational Zones", icon: MapPin },
  { id: "fares", label: "Vehicle & Zone Fares", icon: Coins },
  { id: "rules", label: "Surge & Ride Rules", icon: Sliders },
];

export default function CabSettings() {
  const [activeTab, setActiveTab] = useState("zones");
  const [loading, setLoading] = useState(true);

  const [vehicleTypes, setVehicleTypes] = useState([]);
  const [zones, setZones] = useState([]);
  const [vehicleFares, setVehicleFares] = useState([]);
  const [zoneFares, setZoneFares] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_CAB_SETTINGS);
  const [dispatchSettings, setDispatchSettings] = useState(DEFAULT_CAB_DISPATCH_SETTINGS);
  const [settingsDirty, setSettingsDirty] = useState(false);

  const [zoneSearch, setZoneSearch] = useState("");
  const [zoneModal, setZoneModal] = useState(null);
  const [fareModal, setFareModal] = useState(null);

  const [savingSettings, setSavingSettings] = useState(false);
  const [sectionError, setSectionError] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    const pendingErrors = [];

    const [vehiclesRes, zonesRes, faresRes, zoneFaresRes, cabSettingsRes, rideSettingsRes] =
      await Promise.allSettled([
        api.get("/admin/vehicles/types"),
        api.get("/admin/cab/zones"),
        api.get("/admin/cab/fares"),
        api.get("/admin/cab/zone-fares"),
        api.get("/admin/cab/settings"),
        api.get("/admin/settings/ride"),
      ]);

    if (vehiclesRes.status === "fulfilled") {
      setVehicleTypes(Array.isArray(vehiclesRes.value) ? vehiclesRes.value : []);
    } else {
      pendingErrors.push(`Vehicle categories: ${vehiclesRes.reason?.message || "Failed to load"}`);
    }

    if (zonesRes.status === "fulfilled") {
      setZones(Array.isArray(zonesRes.value) ? zonesRes.value : []);
    } else {
      pendingErrors.push(`Operational zones: ${zonesRes.reason?.message || "Failed to load"}`);
    }

    if (faresRes.status === "fulfilled") {
      setVehicleFares(Array.isArray(faresRes.value) ? faresRes.value : []);
    } else {
      pendingErrors.push(`Global vehicle fares: ${faresRes.reason?.message || "Failed to load"}`);
    }

    if (zoneFaresRes.status === "fulfilled") {
      setZoneFares(Array.isArray(zoneFaresRes.value) ? zoneFaresRes.value : []);
    } else {
      pendingErrors.push(`Zone fare overrides: ${zoneFaresRes.reason?.message || "Failed to load"}`);
    }

    if (cabSettingsRes.status === "fulfilled" && cabSettingsRes.value) {
      setSettings({ ...DEFAULT_CAB_SETTINGS, ...cabSettingsRes.value });
    } else if (cabSettingsRes.status === "rejected") {
      pendingErrors.push(`Cab settings: ${cabSettingsRes.reason?.message || "Failed to load"}`);
    }

    if (rideSettingsRes.status === "fulfilled" && rideSettingsRes.value) {
      const data = rideSettingsRes.value;
      setDispatchSettings({
        search_timer_seconds: data.search_timer_seconds ?? DEFAULT_CAB_DISPATCH_SETTINGS.search_timer_seconds,
        driver_search_radius_km: data.driver_search_radius_km ?? DEFAULT_CAB_DISPATCH_SETTINGS.driver_search_radius_km,
        min_accept_amount: data.min_accept_amount ?? DEFAULT_CAB_DISPATCH_SETTINGS.min_accept_amount,
        min_bid_below_zone_percent: data.min_bid_below_zone_percent ?? DEFAULT_CAB_DISPATCH_SETTINGS.min_bid_below_zone_percent,
      });
    } else if (rideSettingsRes.status === "rejected") {
      pendingErrors.push(`Ride settings: ${rideSettingsRes.reason?.message || "Failed to load"}`);
    }

    setSettingsDirty(false);
    setSectionError(pendingErrors.join("\n"));
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const activeZoneCount = useMemo(
    () => zones.filter((z) => z.is_active !== false).length,
    [zones]
  );

  const filteredZones = useMemo(() => {
    const q = zoneSearch.trim().toLowerCase();
    if (!q) return zones;
    return zones.filter(
      (z) =>
        String(z.name || "").toLowerCase().includes(q) ||
        String(z.city || "").toLowerCase().includes(q)
    );
  }, [zones, zoneSearch]);

  const vehicleNameByCode = useMemo(() => {
    const map = {};
    for (const vt of vehicleTypes) {
      const key = String(vt.code || "").trim().toLowerCase();
      if (key) map[key] = vt.title || vt.name || vt.code;
    }
    return map;
  }, [vehicleTypes]);

  const handleSaveZone = async (payload, zoneId) => {
    if (zoneId) {
      const updated = await api.put(`/admin/cab/zones/${zoneId}`, payload);
      setZones((prev) => prev.map((z) => (z.id === zoneId ? updated : z)));
      showToast(`Zone "${updated.name}" updated`);
    } else {
      const created = await api.post("/admin/cab/zones", payload);
      setZones((prev) => [created, ...prev]);
      showToast(`Zone "${created.name}" created`);
    }
  };

  const handleDeleteZone = async (zone) => {
    await confirmDelete(async () => {
      try {
        await api.delete(`/admin/cab/zones/${zone.id}`);
        setZones((prev) => prev.filter((z) => z.id !== zone.id));
        setZoneFares((prev) => prev.filter((zf) => zf.zone_id !== zone.id));
        showToast(`Deleted "${zone.name}"`);
      } catch (err) {
        showToast(err?.message || "Failed to delete operational zone.", "error");
      }
    }, `Delete operational zone "${zone.name}"?`);
  };

  const handleSaveGlobalFare = async (payload) => {
    const saved = await api.put(`/admin/cab/fares/${payload.vehicle_type_code}`, payload);
    setVehicleFares((prev) => {
      const exists = prev.some((f) => f.vehicle_type_code === saved.vehicle_type_code);
      if (exists) {
        return prev.map((f) => (f.vehicle_type_code === saved.vehicle_type_code ? saved : f));
      }
      return [...prev, saved].sort((a, b) => a.vehicle_type_code.localeCompare(b.vehicle_type_code));
    });
    showToast(`Vehicle fare saved for "${saved.vehicle_type_code}"`);
  };

  const handleDeleteGlobalFare = async (fare) => {
    await confirmDelete(async () => {
      try {
        await api.delete(`/admin/cab/fares/${fare.vehicle_type_code}`);
        setVehicleFares((prev) => prev.filter((f) => f.vehicle_type_code !== fare.vehicle_type_code));
        showToast(`Deleted fare for "${fare.vehicle_type_code}"`);
      } catch (err) {
        showToast(err?.message || "Failed to delete vehicle fare.", "error");
      }
    }, `Delete global Cab fare for "${fare.vehicle_type_code}"?`);
  };

  const handleSaveZoneFare = async (payload) => {
    const saved = await api.put("/admin/cab/zone-fares", payload);
    setZoneFares((prev) => {
      const exists = prev.some((f) => f.id === saved.id);
      if (exists) {
        return prev.map((f) => (f.id === saved.id ? saved : f));
      }
      return [saved, ...prev];
    });
    showToast("Zone fare override saved");
  };

  const handleDeleteZoneFare = async (zoneFare) => {
    await confirmDelete(async () => {
      try {
        await api.delete(`/admin/cab/zone-fares/${zoneFare.id}`);
        setZoneFares((prev) => prev.filter((f) => f.id !== zoneFare.id));
        showToast("Zone fare override deleted");
      } catch (err) {
        showToast(err?.message || "Failed to delete zone override.", "error");
      }
    }, `Delete override for "${zoneFare.zone_name || "Zone"}" (${zoneFare.vehicle_type_code})?`);
  };

  const handleSaveSettings = async () => {
    setSectionError("");
    const check = validateCabSettingsInput(settings, dispatchSettings);
    if (!check.ok) {
      setSectionError(check.error);
      showToast(check.error, "error");
      return;
    }

    setSavingSettings(true);
    try {
      const [savedCab, savedRide] = await Promise.all([
        api.put("/admin/cab/settings", check.cabSettings),
        api.put("/admin/settings/ride", check.dispatchSettings),
      ]);
      setSettings({ ...DEFAULT_CAB_SETTINGS, ...savedCab });
      setDispatchSettings({
        search_timer_seconds: savedRide.search_timer_seconds ?? check.dispatchSettings.search_timer_seconds,
        driver_search_radius_km: savedRide.driver_search_radius_km ?? check.dispatchSettings.driver_search_radius_km,
        min_accept_amount: savedRide.min_accept_amount ?? check.dispatchSettings.min_accept_amount,
        min_bid_below_zone_percent: savedRide.min_bid_below_zone_percent ?? check.dispatchSettings.min_bid_below_zone_percent,
      });
      setSettingsDirty(false);
      showToast("Cab surge and ride rules saved");
    } catch (err) {
      const msg = err?.message || "Failed to save Cab settings.";
      setSectionError(msg);
      showToast(msg, "error");
    } finally {
      setSavingSettings(false);
    }
  };

  const updateCabSetting = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setSettingsDirty(true);
  };

  const updateDispatchSetting = (key, value) => {
    setDispatchSettings((prev) => ({ ...prev, [key]: value }));
    setSettingsDirty(true);
  };

  return (
    <div className="flex flex-col gap-5 p-4 sm:p-6 lg:p-7">
      <PageHero
        title="Cab (City Ride)"
        crumb="Service Management / Cab"
        icon={Car}
      />

      {sectionError && (
        <div className="whitespace-pre-line rounded-2xl border border-red-300/60 bg-red-bg px-4 py-3 text-xs font-semibold text-red-text">
          {sectionError}
        </div>
      )}

      {/* Clean 3-Card Summary Strip */}
      <div className="grid gap-3.5 md:grid-cols-3">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-line/70 bg-surface p-4 shadow-xs">
          <div className="flex items-center gap-3.5">
            <span className="grid size-11 flex-none place-items-center rounded-xl bg-brand-soft text-brand">
              <CheckCircle2 size={20} />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Cab Service
              </p>
              <div className="mt-1 flex items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    settings.service_enabled
                      ? "bg-green-bg text-green-text"
                      : "bg-input text-ink-muted"
                  }`}
                >
                  {loading ? "Loading..." : settings.service_enabled ? "Enabled" : "Disabled"}
                </span>
              </div>
            </div>
          </div>
          <Link to="/services" className="text-xs font-semibold text-brand hover:underline">
            All Services
          </Link>
        </div>

        <div className="flex items-center gap-3.5 rounded-2xl border border-line/70 bg-surface p-4 shadow-xs">
          <span className="grid size-11 flex-none place-items-center rounded-xl bg-brand-soft text-brand">
            <MapPin size={20} />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Operational Zones
            </p>
            <p className="mt-0.5 text-xl font-extrabold text-ink">
              {activeZoneCount}{" "}
              <span className="text-xs font-medium text-ink-muted">/ {zones.length} total</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-2xl border border-line/70 bg-surface p-4 shadow-xs">
          <span className="grid size-11 flex-none place-items-center rounded-xl bg-brand-soft text-brand">
            <Coins size={20} />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Configured Fares
            </p>
            <p className="mt-0.5 text-xl font-extrabold text-ink">
              {vehicleFares.length}{" "}
              <span className="text-xs font-medium text-ink-muted">
                ({zoneFares.length} zone overrides)
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-soft pb-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                  active
                    ? "bg-brand text-white shadow-sm shadow-brand/25"
                    : "bg-surface text-ink-soft ring-1 ring-line-soft hover:bg-hover hover:text-ink"
                }`}
              >
                <Icon size={15} />
                {tab.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={loadAll}
          disabled={loading}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-xs font-semibold text-ink-soft transition hover:bg-hover hover:text-ink"
        >
          <RotateCcw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Tab 1: Operational Zones */}
      {activeTab === "zones" && (
        <SettingsCard
          icon={MapPin}
          title="Operational Zones"
          description="Geofenced pickup zones for citywide Cab pricing overrides."
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-[240px] flex-1 items-center gap-2 rounded-xl border border-line bg-input px-3.5">
              <Search size={15} className="text-ink-muted" />
              <input
                type="text"
                value={zoneSearch}
                onChange={(e) => setZoneSearch(e.target.value)}
                placeholder="Search zones by name or city..."
                className="h-10 w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
              />
            </div>
            <button
              type="button"
              onClick={() => setZoneModal({ mode: "create", zone: null })}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-semibold text-white shadow-sm shadow-brand/25 transition hover:bg-brand-dark"
            >
              <Plus size={15} />
              Add Operational Zone
            </button>
          </div>

          {loading ? (
            <p className="py-6 text-center text-sm text-ink-soft">Loading operational zones...</p>
          ) : filteredZones.length === 0 ? (
            <p className="rounded-xl bg-page/60 py-8 text-center text-sm text-ink-soft">
              No operational zones configured yet. Add a zone or rely on citywide vehicle fares.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line-soft text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    <th className="py-3 pr-4">Zone Name</th>
                    <th className="py-3 pr-4">City</th>
                    <th className="py-3 pr-4">Coordinates & Radius</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-soft">
                  {filteredZones.map((zone) => (
                    <tr key={zone.id} className="hover:bg-page/40">
                      <td className="py-3 pr-4 font-semibold text-ink">{zone.name}</td>
                      <td className="py-3 pr-4 text-ink-soft">{zone.city}</td>
                      <td className="py-3 pr-4 text-xs text-ink-soft">
                        {zone.center_lat != null && zone.center_lng != null
                          ? `${Number(zone.center_lat).toFixed(4)}, ${Number(zone.center_lng).toFixed(4)} (${zone.radius_km} km)`
                          : "Custom polygon"}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            zone.is_active !== false
                              ? "bg-green-bg text-green-text"
                              : "bg-hover text-ink-muted"
                          }`}
                        >
                          {zone.is_active !== false ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setZoneModal({ mode: "edit", zone })}
                            className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-hover hover:text-ink"
                            title="Edit zone"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteZone(zone)}
                            className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-red-bg hover:text-red-text"
                            title="Delete zone"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SettingsCard>
      )}

      {/* Tab 2: Vehicle & Zone Fares */}
      {activeTab === "fares" && (
        <div className="space-y-6">
          <SettingsCard
            icon={Car}
            title="Global Vehicle Category Fares"
            description="Default citywide formula used when pickup is outside an operational zone override."
          >
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setFareModal({ mode: "global", item: null })}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-semibold text-white shadow-sm shadow-brand/25 transition hover:bg-brand-dark"
              >
                <Plus size={15} />
                Configure Vehicle Fare
              </button>
            </div>

            {loading ? (
              <p className="py-6 text-center text-sm text-ink-soft">Loading vehicle fares...</p>
            ) : vehicleFares.length === 0 ? (
              <p className="rounded-xl bg-page/60 py-8 text-center text-sm text-ink-soft">
                No global Cab vehicle fares configured yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-line-soft text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      <th className="py-3 pr-4">Category</th>
                      <th className="py-3 pr-4">Base Fare</th>
                      <th className="py-3 pr-4">Min Dist / Fare</th>
                      <th className="py-3 pr-4">Per KM / Min</th>
                      <th className="py-3 pr-4">Wait / Night</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line-soft">
                    {vehicleFares.map((fare) => (
                      <tr key={fare.vehicle_type_code} className="hover:bg-page/40">
                        <td className="py-3 pr-4 font-semibold text-ink">
                          {vehicleNameByCode[fare.vehicle_type_code] || fare.vehicle_type_code}{" "}
                          <span className="text-xs font-normal text-ink-muted">
                            ({fare.vehicle_type_code})
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-ink">{formatRs(fare.base_fare)}</td>
                        <td className="py-3 pr-4 text-ink-soft">
                          {fare.min_distance_km} km / {formatRs(fare.min_fare)}
                        </td>
                        <td className="py-3 pr-4 text-ink-soft">
                          {formatRs(fare.per_km_rate)}/km · {formatRs(fare.per_minute_rate)}/min
                        </td>
                        <td className="py-3 pr-4 text-ink-soft">
                          {formatRs(fare.waiting_charge_per_min)}/m · {formatRs(fare.night_surcharge_flat)}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              fare.is_active !== false
                                ? "bg-green-bg text-green-text"
                                : "bg-hover text-ink-muted"
                            }`}
                          >
                            {fare.is_active !== false ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setFareModal({ mode: "global", item: fare })}
                              className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-hover hover:text-ink"
                              title="Edit vehicle fare"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteGlobalFare(fare)}
                              className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-red-bg hover:text-red-text"
                              title="Delete vehicle fare"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SettingsCard>

          <SettingsCard
            icon={Coins}
            title="Zone Fare Overrides"
            description="Optional per-zone overrides that take precedence when a Cab pickup falls inside that zone."
          >
            <div className="flex justify-end">
              <button
                type="button"
                disabled={zones.length === 0}
                onClick={() => setFareModal({ mode: "zone", item: null })}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-xs font-semibold text-ink transition hover:bg-hover disabled:opacity-50"
              >
                <Plus size={15} />
                Add Zone Override
              </button>
            </div>

            {zoneFares.length === 0 ? (
              <p className="rounded-xl bg-page/60 py-6 text-center text-sm text-ink-soft">
                {zones.length === 0
                  ? "Create an operational zone first to add zone-specific fare overrides."
                  : "No zone fare overrides configured. All zones currently use Global Vehicle Category Fares."}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-line-soft text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      <th className="py-3 pr-4">Zone</th>
                      <th className="py-3 pr-4">Vehicle</th>
                      <th className="py-3 pr-4">Base / Min Fare</th>
                      <th className="py-3 pr-4">Per KM / Min</th>
                      <th className="py-3 pr-4">Night Flat</th>
                      <th className="py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line-soft">
                    {zoneFares.map((zf) => (
                      <tr key={zf.id} className="hover:bg-page/40">
                        <td className="py-3 pr-4 font-semibold text-ink">
                          {zf.zone_name}{" "}
                          <span className="text-xs font-normal text-ink-muted">({zf.zone_city})</span>
                        </td>
                        <td className="py-3 pr-4 text-ink">
                          {vehicleNameByCode[zf.vehicle_type_code] || zf.vehicle_type_code}
                        </td>
                        <td className="py-3 pr-4 text-ink-soft">
                          {formatRs(zf.base_fare)} / {formatRs(zf.min_fare)} ({zf.min_distance_km} km)
                        </td>
                        <td className="py-3 pr-4 text-ink-soft">
                          {formatRs(zf.per_km_rate)}/km · {formatRs(zf.per_minute_rate)}/min
                        </td>
                        <td className="py-3 pr-4 text-ink-soft">{formatRs(zf.night_surcharge_flat)}</td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setFareModal({ mode: "zone", item: zf })}
                              className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-hover hover:text-ink"
                              title="Edit zone override"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteZoneFare(zf)}
                              className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-red-bg hover:text-red-text"
                              title="Delete zone override"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SettingsCard>
        </div>
      )}

      {/* Tab 3: Surge & Ride Rules */}
      {activeTab === "rules" && (
        <div className="space-y-6">
          <SettingsCard
            icon={Car}
            title="Service Availability & Bidding"
            description="Control whether passengers can estimate and request Cab rides and receive driver bids."
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4 rounded-xl border border-line-soft bg-page/60 px-4 py-3">
                <div>
                  <p className="text-[13.5px] font-semibold text-ink">Cab Service Enabled</p>
                  <p className="text-xs text-ink-soft">
                    Allow passengers to request new Cab rides and calculate estimates.
                  </p>
                </div>
                <Switch
                  checked={Boolean(settings.service_enabled)}
                  label="Cab Service Enabled"
                  onChange={(v) => updateCabSetting("service_enabled", v)}
                />
              </div>

              <div className="flex items-center justify-between gap-4 rounded-xl border border-line-soft bg-page/60 px-4 py-3">
                <div>
                  <p className="text-[13.5px] font-semibold text-ink">Driver Bidding Enabled</p>
                  <p className="text-xs text-ink-soft">
                    Allow drivers to submit counter-offers on placed Cab requests.
                  </p>
                </div>
                <Switch
                  checked={Boolean(settings.bidding_enabled)}
                  label="Driver Bidding Enabled"
                  onChange={(v) => updateCabSetting("bidding_enabled", v)}
                />
              </div>
            </div>
          </SettingsCard>

          <SettingsCard
            icon={Sliders}
            title="Dynamic Demand Surge"
            description="Automatically scale recommended Cab fares when active pickup demand rises."
          >
            <div className="flex items-center justify-between gap-4 rounded-xl border border-line-soft bg-page/60 px-4 py-3">
              <div>
                <p className="text-[13.5px] font-semibold text-ink">Enable Demand Surge Pricing</p>
                <p className="text-xs text-ink-soft">
                  Applies surge multipliers between Min and Max Multiplier based on recent placed rides.
                </p>
              </div>
              <Switch
                checked={Boolean(settings.is_enabled)}
                label="Enable Demand Surge Pricing"
                onChange={(v) => updateCabSetting("is_enabled", v)}
              />
            </div>

            {settings.is_enabled && (
              <div className="grid gap-4 pt-2 sm:grid-cols-3">
                <label className="block">
                  <FieldLabel info="Placed rides in the window needed before surge starts.">
                    Min Active Rides *
                  </FieldLabel>
                  <SettingInput
                    type="number"
                    min="1"
                    value={settings.min_rides_threshold}
                    onChange={(e) => updateCabSetting("min_rides_threshold", e.target.value)}
                  />
                </label>
                <label className="block">
                  <FieldLabel info="Lowest surge factor applied once threshold triggers.">
                    Min Multiplier *
                  </FieldLabel>
                  <SettingInput
                    type="number"
                    step="0.1"
                    min="1"
                    value={settings.min_multiplier}
                    onChange={(e) => updateCabSetting("min_multiplier", e.target.value)}
                  />
                </label>
                <label className="block">
                  <FieldLabel info="Maximum surge factor cap.">Max Multiplier *</FieldLabel>
                  <SettingInput
                    type="number"
                    step="0.1"
                    min="1"
                    value={settings.max_multiplier}
                    onChange={(e) => updateCabSetting("max_multiplier", e.target.value)}
                  />
                </label>
                <label className="block">
                  <FieldLabel info="Lookback window in seconds for counting placed Cab requests.">
                    Demand Window (sec) *
                  </FieldLabel>
                  <SettingInput
                    type="number"
                    min="0"
                    value={settings.cooldown_seconds}
                    onChange={(e) => updateCabSetting("cooldown_seconds", e.target.value)}
                  />
                </label>
                <label className="block">
                  <FieldLabel info="Demand-to-driver threshold ratio.">
                    Demand / Driver Ratio *
                  </FieldLabel>
                  <SettingInput
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={settings.demand_driver_ratio}
                    onChange={(e) => updateCabSetting("demand_driver_ratio", e.target.value)}
                  />
                </label>
                <label className="block">
                  <FieldLabel info="Percentage of surge bonus credited to drivers.">
                    Driver Bonus Share (%) *
                  </FieldLabel>
                  <SettingInput
                    type="number"
                    min="0"
                    max="100"
                    value={settings.driver_bonus_share_percent}
                    onChange={(e) => updateCabSetting("driver_bonus_share_percent", e.target.value)}
                  />
                </label>
              </div>
            )}
          </SettingsCard>

          <SettingsCard
            icon={Coins}
            title="Night Surcharge & Dispatch Floors"
            description="Configure overnight hours for vehicle/zone flat surcharges and global bidding limits."
          >
            <div className="flex items-center justify-between gap-4 rounded-xl border border-line-soft bg-page/60 px-4 py-3">
              <div>
                <p className="text-[13.5px] font-semibold text-ink">Enable Night Surcharge Window</p>
                <p className="text-xs text-ink-soft">
                  Adds each vehicle/zone rule&apos;s Night Flat Surcharge during configured hours (24-hour clock).
                </p>
              </div>
              <Switch
                checked={Boolean(settings.night_surcharge_enabled)}
                label="Enable Night Surcharge Window"
                onChange={(v) => updateCabSetting("night_surcharge_enabled", v)}
              />
            </div>

            {settings.night_surcharge_enabled && (
              <div className="grid gap-4 pt-1 sm:grid-cols-2">
                <label className="block">
                  <FieldLabel info="24-hour start hour (0-23), e.g. 22 for 10 PM.">
                    Night Start Hour (0–23) *
                  </FieldLabel>
                  <SettingInput
                    type="number"
                    min="0"
                    max="23"
                    value={settings.night_start_hour}
                    onChange={(e) => updateCabSetting("night_start_hour", e.target.value)}
                  />
                </label>
                <label className="block">
                  <FieldLabel info="24-hour end hour (0-23), e.g. 5 for 5 AM.">
                    Night End Hour (0–23) *
                  </FieldLabel>
                  <SettingInput
                    type="number"
                    min="0"
                    max="23"
                    value={settings.night_end_hour}
                    onChange={(e) => updateCabSetting("night_end_hour", e.target.value)}
                  />
                </label>
              </div>
            )}

            <div className="grid gap-4 border-t border-line-soft pt-4 sm:grid-cols-2">
              <label className="block">
                <FieldLabel info="Seconds a placed immediate ride stays open for driver offers.">
                  Ride Search Timer (sec) *
                </FieldLabel>
                <SettingInput
                  type="number"
                  min="15"
                  value={dispatchSettings.search_timer_seconds}
                  onChange={(e) => updateDispatchSetting("search_timer_seconds", e.target.value)}
                />
              </label>
              <label className="block">
                <FieldLabel info="Maximum radius (km) around driver location for incoming Cab requests.">
                  Driver Search Radius (km) *
                </FieldLabel>
                <SettingInput
                  type="number"
                  step="0.5"
                  min="1"
                  value={dispatchSettings.driver_search_radius_km}
                  onChange={(e) => updateDispatchSetting("driver_search_radius_km", e.target.value)}
                />
              </label>
              <label className="block">
                <FieldLabel info="Global minimum fare floor across rides (0 disables).">
                  Global Min Fare Floor (PKR) *
                </FieldLabel>
                <SettingInput
                  type="number"
                  min="0"
                  value={dispatchSettings.min_accept_amount}
                  onChange={(e) => updateDispatchSetting("min_accept_amount", e.target.value)}
                />
              </label>
              <label className="block">
                <FieldLabel info="Maximum percentage bids may drop below recommended fare (0% enforces full floor).">
                  Allowed Bid Discount (%) *
                </FieldLabel>
                <SettingInput
                  type="number"
                  min="0"
                  max="100"
                  value={dispatchSettings.min_bid_below_zone_percent}
                  onChange={(e) => updateDispatchSetting("min_bid_below_zone_percent", e.target.value)}
                />
              </label>
            </div>
          </SettingsCard>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={loadAll}
              disabled={!settingsDirty || savingSettings}
              className="h-11 rounded-xl border border-line bg-surface px-5 text-xs font-semibold text-ink-soft transition hover:bg-hover hover:text-ink disabled:opacity-50"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={handleSaveSettings}
              disabled={savingSettings}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-7 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark disabled:opacity-60"
            >
              {savingSettings ? "Saving..." : "Save Cab Rules"}
            </button>
          </div>
        </div>
      )}

      {zoneModal && (
        <CabZoneModal
          zone={zoneModal.zone}
          existingZones={zones}
          onClose={() => setZoneModal(null)}
          onSave={handleSaveZone}
        />
      )}

      {fareModal && (
        <CabZoneFareModal
          mode={fareModal.mode}
          item={fareModal.item}
          zones={zones}
          vehicleTypes={vehicleTypes}
          onClose={() => setFareModal(null)}
          onSave={fareModal.mode === "zone" ? handleSaveZoneFare : handleSaveGlobalFare}
        />
      )}
    </div>
  );
}
