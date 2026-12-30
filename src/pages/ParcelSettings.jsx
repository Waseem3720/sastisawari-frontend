import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Coins,
  MapPin,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Scale,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { api } from "../api/client.js";
import CabZoneModal from "../components/cab/CabZoneModal.jsx";
import ParcelZoneFareModal from "../components/parcel/ParcelZoneFareModal.jsx";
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
  DEFAULT_PARCEL_SETTINGS,
  validateParcelSettingsInput,
} from "../utils/parcelValidation.js";

const TABS = [
  { id: "zones", label: "Operational Zones", icon: MapPin },
  { id: "fares", label: "Vehicle & Zone Fares", icon: Coins },
  { id: "tiers", label: "Weight Tiers & Vehicles", icon: Scale },
  { id: "rules", label: "Delivery, OTP & Rules", icon: ShieldCheck },
];

export default function ParcelSettings() {
  const [activeTab, setActiveTab] = useState("zones");
  const [loading, setLoading] = useState(true);

  const [vehicleTypes, setVehicleTypes] = useState([]);
  const [zones, setZones] = useState([]);
  const [vehicleFares, setVehicleFares] = useState([]);
  const [zoneFares, setZoneFares] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_PARCEL_SETTINGS);
  const [settingsDirty, setSettingsDirty] = useState(false);

  const [zoneSearch, setZoneSearch] = useState("");
  const [zoneModal, setZoneModal] = useState(null);
  const [fareModal, setFareModal] = useState(null);

  const [savingSettings, setSavingSettings] = useState(false);
  const [sectionError, setSectionError] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    const pendingErrors = [];

    const [vehiclesRes, zonesRes, faresRes, zoneFaresRes, parcelSettingsRes] =
      await Promise.allSettled([
        api.get("/admin/vehicles/types"),
        api.get("/admin/parcel/zones"),
        api.get("/admin/parcel/fares"),
        api.get("/admin/parcel/zone-fares"),
        api.get("/admin/parcel/settings"),
      ]);

    let loadedVehicles = [];
    if (vehiclesRes.status === "fulfilled") {
      loadedVehicles = Array.isArray(vehiclesRes.value) ? vehiclesRes.value : [];
      setVehicleTypes(loadedVehicles);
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
      pendingErrors.push(`Parcel vehicle fares: ${faresRes.reason?.message || "Failed to load"}`);
    }

    if (zoneFaresRes.status === "fulfilled") {
      setZoneFares(Array.isArray(zoneFaresRes.value) ? zoneFaresRes.value : []);
    } else {
      pendingErrors.push(`Parcel zone overrides: ${zoneFaresRes.reason?.message || "Failed to load"}`);
    }

    if (parcelSettingsRes.status === "fulfilled" && parcelSettingsRes.value) {
      const val = parcelSettingsRes.value;
      const knownCodes = new Set(
        loadedVehicles.map((v) => String(v?.code || "").trim().toLowerCase()).filter(Boolean)
      );
      const rawAllowed = Array.isArray(val.allowed_vehicle_codes)
        ? val.allowed_vehicle_codes
        : DEFAULT_PARCEL_SETTINGS.allowed_vehicle_codes;
      const cleanedAllowed =
        knownCodes.size > 0
          ? rawAllowed.map((c) => String(c || "").trim().toLowerCase()).filter((c) => knownCodes.has(c))
          : rawAllowed;
      setSettings({
        ...DEFAULT_PARCEL_SETTINGS,
        ...val,
        weight_tiers: Array.isArray(val.weight_tiers) && val.weight_tiers.length
          ? val.weight_tiers
          : DEFAULT_PARCEL_SETTINGS.weight_tiers,
        allowed_vehicle_codes: cleanedAllowed,
      });
    } else if (parcelSettingsRes.status === "rejected") {
      pendingErrors.push(`Parcel settings: ${parcelSettingsRes.reason?.message || "Failed to load"}`);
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
      const updated = await api.put(`/admin/parcel/zones/${zoneId}`, payload);
      setZones((prev) => prev.map((z) => (z.id === zoneId ? updated : z)));
      showToast(`Zone "${updated.name}" updated`);
    } else {
      const created = await api.post("/admin/parcel/zones", payload);
      setZones((prev) => [created, ...prev]);
      showToast(`Zone "${created.name}" created`);
    }
  };

  const handleDeleteZone = async (zone) => {
    await confirmDelete(async () => {
      try {
        await api.delete(`/admin/parcel/zones/${zone.id}`);
        setZones((prev) => prev.filter((z) => z.id !== zone.id));
        setZoneFares((prev) => prev.filter((zf) => zf.zone_id !== zone.id));
        showToast(`Deleted "${zone.name}"`);
      } catch (err) {
        showToast(err?.message || "Failed to delete operational zone.", "error");
      }
    }, `Delete operational zone "${zone.name}"?`);
  };

  const handleSaveGlobalFare = async (payload) => {
    const saved = await api.put(`/admin/parcel/fares/${payload.vehicle_type_code}`, payload);
    setVehicleFares((prev) => {
      const exists = prev.some((f) => f.vehicle_type_code === saved.vehicle_type_code);
      if (exists) {
        return prev.map((f) => (f.vehicle_type_code === saved.vehicle_type_code ? saved : f));
      }
      return [...prev, saved].sort((a, b) => a.vehicle_type_code.localeCompare(b.vehicle_type_code));
    });
    showToast(`Parcel fare saved for "${saved.vehicle_type_code}"`);
  };

  const handleDeleteGlobalFare = async (fare) => {
    await confirmDelete(async () => {
      try {
        await api.delete(`/admin/parcel/fares/${fare.vehicle_type_code}`);
        setVehicleFares((prev) => prev.filter((f) => f.vehicle_type_code !== fare.vehicle_type_code));
        showToast(`Deleted Parcel fare for "${fare.vehicle_type_code}"`);
      } catch (err) {
        showToast(err?.message || "Failed to delete Parcel vehicle fare.", "error");
      }
    }, `Delete global Parcel fare for "${fare.vehicle_type_code}"?`);
  };

  const handleSaveZoneFare = async (payload) => {
    const saved = await api.put("/admin/parcel/zone-fares", payload);
    setZoneFares((prev) => {
      const exists = prev.some((f) => f.id === saved.id);
      if (exists) {
        return prev.map((f) => (f.id === saved.id ? saved : f));
      }
      return [saved, ...prev];
    });
    showToast("Parcel zone fare override saved");
  };

  const handleDeleteZoneFare = async (zoneFare) => {
    await confirmDelete(async () => {
      try {
        await api.delete(`/admin/parcel/zone-fares/${zoneFare.id}`);
        setZoneFares((prev) => prev.filter((f) => f.id !== zoneFare.id));
        showToast("Parcel zone fare override deleted");
      } catch (err) {
        showToast(err?.message || "Failed to delete Parcel zone override.", "error");
      }
    }, `Delete Parcel override for "${zoneFare.zone_name || "Zone"}" (${zoneFare.vehicle_type_code})?`);
  };

  const updateSetting = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setSettingsDirty(true);
  };

  const updateTier = (code, key, value) => {
    setSettings((prev) => ({
      ...prev,
      weight_tiers: (prev.weight_tiers || []).map((t) =>
        t.code === code ? { ...t, [key]: value } : t
      ),
    }));
    setSettingsDirty(true);
  };

  const toggleAllowedVehicle = (code) => {
    const normalized = String(code || "").trim().toLowerCase();
    setSettings((prev) => {
      const current = Array.isArray(prev.allowed_vehicle_codes) ? prev.allowed_vehicle_codes : [];
      const exists = current.includes(normalized);
      return {
        ...prev,
        allowed_vehicle_codes: exists
          ? current.filter((c) => c !== normalized)
          : [...current, normalized],
      };
    });
    setSettingsDirty(true);
  };

  const handleSaveSettings = async () => {
    setSectionError("");
    const knownCodes = new Set(
      vehicleTypes.map((v) => String(v?.code || "").trim().toLowerCase()).filter(Boolean)
    );
    const cleanedAllowed =
      knownCodes.size > 0
        ? (settings.allowed_vehicle_codes || [])
            .map((c) => String(c || "").trim().toLowerCase())
            .filter((c) => knownCodes.has(c))
        : settings.allowed_vehicle_codes;
    const check = validateParcelSettingsInput({
      ...settings,
      allowed_vehicle_codes: cleanedAllowed,
    });
    if (!check.ok) {
      setSectionError(check.error);
      showToast(check.error, "error");
      return;
    }

    setSavingSettings(true);
    try {
      const saved = await api.put("/admin/parcel/settings", check.value);
      setSettings({ ...DEFAULT_PARCEL_SETTINGS, ...saved });
      setSettingsDirty(false);
      showToast("Parcel settings saved");
    } catch (err) {
      const msg = err?.message || "Failed to save Parcel settings.";
      setSectionError(msg);
      showToast(msg, "error");
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 p-4 sm:p-6 lg:p-7">
      <PageHero
        title="Parcel / Courier"
        crumb="Service Offerings / Parcel"
        icon={Package}
      />

      {sectionError && (
        <div className="whitespace-pre-line rounded-2xl border border-red-300/60 bg-red-bg px-4 py-3 text-xs font-semibold text-red-text">
          {sectionError}
        </div>
      )}

      {/* 3-Card Summary Strip */}
      <div className="grid gap-3.5 md:grid-cols-3">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-line/70 bg-surface p-4 shadow-xs">
          <div className="flex items-center gap-3.5">
            <span className="grid size-11 flex-none place-items-center rounded-xl bg-brand-soft text-brand">
              <CheckCircle2 size={20} />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Parcel Service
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
              Parcel Fare Rules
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
          description="Geofenced pickup zones used for Parcel zone fare overrides."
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
              No operational zones configured yet. Add a zone or use citywide Parcel vehicle fares.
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
            icon={Package}
            title="Global Parcel Vehicle Category Fares"
            description="Default citywide Parcel base, distance, duration, and night pricing per vehicle category."
          >
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setFareModal({ mode: "global", item: null })}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-semibold text-white shadow-sm shadow-brand/25 transition hover:bg-brand-dark"
              >
                <Plus size={15} />
                Configure Parcel Fare
              </button>
            </div>

            {loading ? (
              <p className="py-6 text-center text-sm text-ink-soft">Loading Parcel fares...</p>
            ) : vehicleFares.length === 0 ? (
              <p className="rounded-xl bg-page/60 py-8 text-center text-sm text-ink-soft">
                No global Parcel vehicle fares configured yet.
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
                      <th className="py-3 pr-4">Max kg / Night</th>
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
                          {fare.max_weight_kg_override ? `${fare.max_weight_kg_override} kg` : "Catalog"} ·{" "}
                          {formatRs(fare.night_surcharge_flat)}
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
                              title="Edit Parcel fare"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteGlobalFare(fare)}
                              className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-red-bg hover:text-red-text"
                              title="Delete Parcel fare"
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
            title="Parcel Zone Fare Overrides"
            description="Optional per-zone Parcel pricing overrides stored independently of Cab zone fares."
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
                  ? "Create an operational zone first to add Parcel zone overrides."
                  : "No Parcel zone fare overrides configured. All zones use Global Parcel Vehicle Fares."}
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

      {/* Tab 3: Weight Tiers & Vehicle Eligibility */}
      {activeTab === "tiers" && (
        <div className="space-y-6">
          <SettingsCard
            icon={Scale}
            title="Parcel Weight Tiers"
            description="Configure supported weight tiers (including heavy_30kg), max weight caps, and per-tier surcharges."
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line-soft text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    <th className="py-3 pr-4">Tier Code</th>
                    <th className="py-3 pr-4">Display Label</th>
                    <th className="py-3 pr-4">Max Weight (kg)</th>
                    <th className="py-3 pr-4">Surcharge (PKR)</th>
                    <th className="py-3 text-right">Active</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-soft">
                  {(settings.weight_tiers || []).map((tier) => (
                    <tr key={tier.code} className="hover:bg-page/40">
                      <td className="py-3 pr-4 font-mono text-xs font-bold text-ink">
                        {tier.code}
                      </td>
                      <td className="py-3 pr-4">
                        <input
                          type="text"
                          value={tier.label}
                          onChange={(e) => updateTier(tier.code, "label", e.target.value)}
                          className="h-9 w-full min-w-[180px] rounded-lg border border-line bg-input px-3 text-xs text-ink outline-none focus:border-brand"
                        />
                      </td>
                      <td className="py-3 pr-4">
                        <input
                          type="number"
                          min="0.5"
                          step="0.5"
                          value={tier.max_kg}
                          onChange={(e) => updateTier(tier.code, "max_kg", e.target.value)}
                          className="h-9 w-24 rounded-lg border border-line bg-input px-3 text-xs text-ink outline-none focus:border-brand"
                        />
                      </td>
                      <td className="py-3 pr-4">
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={tier.surcharge}
                          onChange={(e) => updateTier(tier.code, "surcharge", e.target.value)}
                          className="h-9 w-28 rounded-lg border border-line bg-input px-3 text-xs text-ink outline-none focus:border-brand"
                        />
                      </td>
                      <td className="py-3 text-right">
                        <Switch
                          size="sm"
                          checked={tier.is_active !== false}
                          label={`Toggle ${tier.code}`}
                          onChange={(val) => updateTier(tier.code, "is_active", val)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SettingsCard>

          <SettingsCard
            icon={Package}
            title="Eligible Courier Vehicle Categories"
            description="Select which Vehicle Types from the fleet catalog are eligible for Parcel deliveries. Capacity checks enforce Vehicle Type max_weight_kg (or Parcel fare override)."
          >
            {vehicleTypes.length === 0 ? (
              <p className="text-sm text-ink-soft">No vehicle types loaded from catalog.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {vehicleTypes.map((vt) => {
                  const code = String(vt.code || "").trim().toLowerCase();
                  const checked = (settings.allowed_vehicle_codes || []).includes(code);
                  return (
                    <div
                      key={vt.id || code}
                      className="flex items-center justify-between gap-3 rounded-xl border border-line-soft bg-page/60 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">
                          {vt.title || vt.name}
                        </p>
                        <p className="text-xs text-ink-muted">
                          Code: <span className="font-mono">{code}</span>
                          {vt.max_weight_kg != null ? ` · Max ${vt.max_weight_kg} kg` : " · Weight not set"}
                        </p>
                      </div>
                      <Switch
                        size="sm"
                        checked={checked}
                        label={`Allow ${vt.title || code} for Parcel`}
                        onChange={() => toggleAllowedVehicle(code)}
                      />
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={savingSettings}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-7 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark disabled:opacity-60"
              >
                {savingSettings ? "Saving..." : "Save Weight Tiers & Vehicles"}
              </button>
            </div>
          </SettingsCard>
        </div>
      )}

      {/* Tab 4: Delivery, OTP, POD, Retry/RTS & Service Rules */}
      {activeTab === "rules" && (
        <div className="space-y-6">
          <SettingsCard
            icon={Package}
            title="Service Availability & Bidding"
            description="Control Parcel availability, driver counter-offers, search timer, and minimum bid discount floor."
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4 rounded-xl border border-line-soft bg-page/60 px-4 py-3">
                <div>
                  <p className="text-[13.5px] font-semibold text-ink">Parcel Service Enabled</p>
                  <p className="text-xs text-ink-soft">
                    Allow passengers to estimate and submit Parcel delivery bookings.
                  </p>
                </div>
                <Switch
                  checked={Boolean(settings.service_enabled)}
                  label="Parcel Service Enabled"
                  onChange={(v) => updateSetting("service_enabled", v)}
                />
              </div>

              <div className="flex items-center justify-between gap-4 rounded-xl border border-line-soft bg-page/60 px-4 py-3">
                <div>
                  <p className="text-[13.5px] font-semibold text-ink">Driver Bidding Enabled</p>
                  <p className="text-xs text-ink-soft">
                    Allow verified couriers to submit counter-offers on placed Parcel requests.
                  </p>
                </div>
                <Switch
                  checked={Boolean(settings.bidding_enabled)}
                  label="Driver Bidding Enabled"
                  onChange={(v) => updateSetting("bidding_enabled", v)}
                />
              </div>
            </div>

            <div className="grid gap-4 pt-2 sm:grid-cols-2">
              <label className="block">
                <FieldLabel info="Seconds a placed immediate Parcel request stays visible to couriers.">
                  Search Timer (sec) *
                </FieldLabel>
                <SettingInput
                  type="number"
                  min="15"
                  value={settings.search_timer_seconds}
                  onChange={(e) => updateSetting("search_timer_seconds", e.target.value)}
                />
              </label>

              <label className="block">
                <FieldLabel info="Maximum percentage passenger offers or driver bids may drop below recommended Parcel fare.">
                  Allowed Bid Discount (%) *
                </FieldLabel>
                <SettingInput
                  type="number"
                  min="0"
                  max="100"
                  value={settings.default_min_bid_below_percent}
                  onChange={(e) => updateSetting("default_min_bid_below_percent", e.target.value)}
                />
              </label>
            </div>
          </SettingsCard>

          <SettingsCard
            icon={Coins}
            title="Delivery Modes, Fragile, Insurance & COD"
            description="Configure door-to-door vs building-gate fees, fragile handling, parcel insurance, and receiver-pays COD."
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block">
                <FieldLabel info="Extra fee for doorstep delivery (to_door).">To-Door Fee (PKR)</FieldLabel>
                <SettingInput
                  type="number"
                  min="0"
                  step="0.01"
                  value={settings.to_door_fee}
                  onChange={(e) => updateSetting("to_door_fee", e.target.value)}
                />
              </label>

              <label className="block">
                <FieldLabel info="Fee for building/gate dropoff (to_building).">To-Building Fee (PKR)</FieldLabel>
                <SettingInput
                  type="number"
                  min="0"
                  step="0.01"
                  value={settings.to_building_fee}
                  onChange={(e) => updateSetting("to_building_fee", e.target.value)}
                />
              </label>

              <label className="block">
                <FieldLabel info="Flat surcharge added when parcel is marked fragile.">Fragile Surcharge (PKR)</FieldLabel>
                <SettingInput
                  type="number"
                  min="0"
                  step="0.01"
                  value={settings.fragile_surcharge}
                  onChange={(e) => updateSetting("fragile_surcharge", e.target.value)}
                />
              </label>

              <label className="block">
                <FieldLabel info="Percentage of declared_value charged when insurance is requested.">
                  Insurance Rate (%)
                </FieldLabel>
                <SettingInput
                  type="number"
                  min="0"
                  max="50"
                  step="0.1"
                  value={settings.insurance_percent}
                  onChange={(e) => updateSetting("insurance_percent", e.target.value)}
                />
              </label>

              <label className="block">
                <FieldLabel info="Maximum allowed declared parcel value in PKR.">
                  Max Declared Value (PKR)
                </FieldLabel>
                <SettingInput
                  type="number"
                  min="0"
                  step="1"
                  value={settings.max_declared_value}
                  onChange={(e) => updateSetting("max_declared_value", e.target.value)}
                />
              </label>

              <label className="block">
                <FieldLabel info="Optional COD handling surcharge when receiver pays on delivery.">
                  Receiver-Pays COD Fee (PKR)
                </FieldLabel>
                <SettingInput
                  type="number"
                  min="0"
                  step="0.01"
                  value={settings.cod_fee}
                  onChange={(e) => updateSetting("cod_fee", e.target.value)}
                />
              </label>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-line-soft bg-page/60 px-4 py-3">
              <div>
                <p className="text-[13.5px] font-semibold text-ink">Allow Receiver-Pays (COD)</p>
                <p className="text-xs text-ink-soft">
                  Allow senders to designate the recipient to pay cash on delivery.
                </p>
              </div>
              <Switch
                checked={Boolean(settings.receiver_pays_enabled)}
                label="Allow Receiver-Pays"
                onChange={(v) => updateSetting("receiver_pays_enabled", v)}
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-line-soft bg-page/60 px-4 py-3">
              <div>
                <p className="text-[13.5px] font-semibold text-ink">Enable Night Surcharge Window</p>
                <p className="text-xs text-ink-soft">
                  Apply each Parcel vehicle/zone rule&apos;s Night Flat Surcharge during configured hours.
                </p>
              </div>
              <Switch
                checked={Boolean(settings.night_surcharge_enabled)}
                label="Enable Night Surcharge Window"
                onChange={(v) => updateSetting("night_surcharge_enabled", v)}
              />
            </div>

            {settings.night_surcharge_enabled && (
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <FieldLabel>Night Start Hour (0–23)</FieldLabel>
                  <SettingInput
                    type="number"
                    min="0"
                    max="23"
                    value={settings.night_start_hour}
                    onChange={(e) => updateSetting("night_start_hour", e.target.value)}
                  />
                </label>
                <label className="block">
                  <FieldLabel>Night End Hour (0–23)</FieldLabel>
                  <SettingInput
                    type="number"
                    min="0"
                    max="23"
                    value={settings.night_end_hour}
                    onChange={(e) => updateSetting("night_end_hour", e.target.value)}
                  />
                </label>
              </div>
            )}
          </SettingsCard>

          <SettingsCard
            icon={ShieldCheck}
            title="OTP Security, Proof of Delivery & Retry / Return Policy"
            description="Separate Pickup OTP from Delivery Handover PIN, enforce POD photo, and configure failed delivery retries & return-to-sender."
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4 rounded-xl border border-line-soft bg-page/60 px-4 py-3">
                <div>
                  <p className="text-[13.5px] font-semibold text-ink">Require Pickup OTP from Sender</p>
                  <p className="text-xs text-ink-soft">
                    When enabled, courier must enter a separate sender Pickup OTP at start (never the Delivery PIN).
                  </p>
                </div>
                <Switch
                  checked={Boolean(settings.pickup_otp_required)}
                  label="Require Pickup OTP"
                  onChange={(v) => updateSetting("pickup_otp_required", v)}
                />
              </div>

              <div className="flex items-center justify-between gap-4 rounded-xl border border-line-soft bg-page/60 px-4 py-3">
                <div>
                  <p className="text-[13.5px] font-semibold text-ink">Require Delivery Handover PIN</p>
                  <p className="text-xs text-ink-soft">
                    Verify the recipient&apos;s 4-digit handover PIN upon delivery completion.
                  </p>
                </div>
                <Switch
                  checked={Boolean(settings.delivery_otp_required)}
                  label="Require Delivery Handover PIN"
                  onChange={(v) => updateSetting("delivery_otp_required", v)}
                />
              </div>

              <div className="flex items-center justify-between gap-4 rounded-xl border border-line-soft bg-page/60 px-4 py-3">
                <div>
                  <p className="text-[13.5px] font-semibold text-ink">Require Proof-of-Delivery Photo</p>
                  <p className="text-xs text-ink-soft">
                    Require courier to upload a Cloudinary POD photo before completing Parcel delivery.
                  </p>
                </div>
                <Switch
                  checked={Boolean(settings.pod_photo_required)}
                  label="Require POD Photo"
                  onChange={(v) => updateSetting("pod_photo_required", v)}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block">
                <FieldLabel info="Max wrong OTP/PIN attempts before temporary lockout.">
                  OTP Max Attempts *
                </FieldLabel>
                <SettingInput
                  type="number"
                  min="1"
                  max="20"
                  value={settings.otp_max_attempts}
                  onChange={(e) => updateSetting("otp_max_attempts", e.target.value)}
                />
              </label>

              <label className="block">
                <FieldLabel info="Lockout minutes after exceeding max failed OTP guesses.">
                  OTP Lockout (min) *
                </FieldLabel>
                <SettingInput
                  type="number"
                  min="1"
                  max="1440"
                  value={settings.otp_lockout_minutes}
                  onChange={(e) => updateSetting("otp_lockout_minutes", e.target.value)}
                />
              </label>

              <label className="block">
                <FieldLabel info="Maximum delivery attempts before Return-to-Sender is required.">
                  Max Delivery Attempts *
                </FieldLabel>
                <SettingInput
                  type="number"
                  min="1"
                  max="10"
                  value={settings.max_delivery_attempts}
                  onChange={(e) => updateSetting("max_delivery_attempts", e.target.value)}
                />
              </label>

              <label className="block">
                <FieldLabel info="Optional extra fee per scheduled redelivery attempt.">
                  Retry Fee (PKR)
                </FieldLabel>
                <SettingInput
                  type="number"
                  min="0"
                  step="0.01"
                  value={settings.retry_fee}
                  onChange={(e) => updateSetting("retry_fee", e.target.value)}
                />
              </label>

              <label className="block">
                <FieldLabel info="Percentage of agreed fare charged for Return-to-Sender.">
                  RTS Fee (% of Fare)
                </FieldLabel>
                <SettingInput
                  type="number"
                  min="0"
                  max="200"
                  step="1"
                  value={settings.return_to_sender_fee_percent}
                  onChange={(e) => updateSetting("return_to_sender_fee_percent", e.target.value)}
                />
              </label>

              <label className="block">
                <FieldLabel info="Minimum fee applied on Return-to-Sender.">
                  RTS Minimum Fee (PKR)
                </FieldLabel>
                <SettingInput
                  type="number"
                  min="0"
                  step="0.01"
                  value={settings.return_to_sender_min_fee}
                  onChange={(e) => updateSetting("return_to_sender_min_fee", e.target.value)}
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
              {savingSettings ? "Saving..." : "Save Parcel Rules"}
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
        <ParcelZoneFareModal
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
