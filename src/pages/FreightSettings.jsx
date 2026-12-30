import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Coins,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Scale,
  Search,
  ShieldCheck,
  Trash2,
  Truck,
} from "lucide-react";
import { api } from "../api/client.js";
import CabZoneModal from "../components/cab/CabZoneModal.jsx";
import FreightZoneFareModal from "../components/freight/FreightZoneFareModal.jsx";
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
  DEFAULT_FREIGHT_SETTINGS,
  FREIGHT_VEHICLE_CATEGORIES,
  validateFreightSettingsInput,
} from "../utils/freightValidation.js";

const TABS = [
  { id: "zones", label: "Operational Zones", icon: MapPin },
  { id: "fares", label: "Vehicle & Zone Fares", icon: Coins },
  { id: "cargo", label: "Loaders, Stops & Capacity", icon: Scale },
  { id: "rules", label: "Fulfillment, OTP & Bidding", icon: ShieldCheck },
];

export default function FreightSettings() {
  const [activeTab, setActiveTab] = useState("zones");
  const [loading, setLoading] = useState(true);

  const [vehicleTypes, setVehicleTypes] = useState([]);
  const [zones, setZones] = useState([]);
  const [vehicleFares, setVehicleFares] = useState([]);
  const [zoneFares, setZoneFares] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_FREIGHT_SETTINGS);
  const [settingsDirty, setSettingsDirty] = useState(false);

  const [zoneSearch, setZoneSearch] = useState("");
  const [zoneModal, setZoneModal] = useState(null);
  const [fareModal, setFareModal] = useState(null);

  const [savingSettings, setSavingSettings] = useState(false);
  const [sectionError, setSectionError] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    const pendingErrors = [];

    const [vehiclesRes, zonesRes, faresRes, zoneFaresRes, freightSettingsRes] =
      await Promise.allSettled([
        api.get("/admin/vehicles/types"),
        api.get("/admin/freight/zones"),
        api.get("/admin/freight/fares"),
        api.get("/admin/freight/zone-fares"),
        api.get("/admin/freight/settings"),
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
      pendingErrors.push(`Freight vehicle fares: ${faresRes.reason?.message || "Failed to load"}`);
    }

    if (zoneFaresRes.status === "fulfilled") {
      setZoneFares(Array.isArray(zoneFaresRes.value) ? zoneFaresRes.value : []);
    } else {
      pendingErrors.push(`Freight zone overrides: ${zoneFaresRes.reason?.message || "Failed to load"}`);
    }

    if (freightSettingsRes.status === "fulfilled" && freightSettingsRes.value) {
      const val = freightSettingsRes.value;
      setSettings({
        ...DEFAULT_FREIGHT_SETTINGS,
        ...val,
        allowed_vehicle_codes: Array.isArray(val.allowed_vehicle_codes) && val.allowed_vehicle_codes.length
          ? val.allowed_vehicle_codes
          : DEFAULT_FREIGHT_SETTINGS.allowed_vehicle_codes,
      });
    } else if (freightSettingsRes.status === "rejected") {
      pendingErrors.push(`Freight settings: ${freightSettingsRes.reason?.message || "Failed to load"}`);
    }

    setSettingsDirty(false);
    setSectionError(pendingErrors.join("\n"));
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const selectableVehicles = useMemo(() => {
    const map = new Map();
    for (const cat of FREIGHT_VEHICLE_CATEGORIES) {
      map.set(cat.code, {
        code: cat.code,
        title: cat.label,
        max_weight_kg: cat.defaultMaxKg,
      });
    }
    for (const vt of vehicleTypes) {
      if (!vt || vt.is_active === false) continue;
      const code = String(vt.code || "").trim().toLowerCase();
      if (!code || map.has(code)) continue;
      map.set(code, {
        code,
        title: vt.title || vt.name || code,
        max_weight_kg: vt.max_weight_kg || null,
      });
    }
    return Array.from(map.values());
  }, [vehicleTypes]);

  const filteredZones = useMemo(() => {
    const q = zoneSearch.trim().toLowerCase();
    if (!q) return zones;
    return zones.filter(
      (z) =>
        String(z.name || "").toLowerCase().includes(q) ||
        String(z.city || "").toLowerCase().includes(q)
    );
  }, [zones, zoneSearch]);

  const handleSaveZone = async (payload) => {
    if (zoneModal?.zone?.id) {
      const updated = await api.put(`/admin/freight/zones/${zoneModal.zone.id}`, payload);
      setZones((prev) => prev.map((z) => (z.id === updated.id ? updated : z)));
      showToast(`Zone "${updated.name}" updated`);
    } else {
      const created = await api.post("/admin/freight/zones", payload);
      setZones((prev) => [...prev, created]);
      showToast(`Zone "${created.name}" created`);
    }
  };

  const handleDeleteZone = async (zone) => {
    await confirmDelete(async () => {
      try {
        await api.delete(`/admin/freight/zones/${zone.id}`);
        setZones((prev) => prev.filter((z) => z.id !== zone.id));
        setZoneFares((prev) => prev.filter((zf) => zf.zone_id !== zone.id));
        showToast(`Deleted "${zone.name}"`);
      } catch (err) {
        showToast(err?.message || "Failed to delete operational zone.", "error");
      }
    }, `Delete operational zone "${zone.name}"?`);
  };

  const handleSaveGlobalFare = async (payload) => {
    const saved = await api.put(`/admin/freight/fares/${payload.vehicle_type_code}`, payload);
    setVehicleFares((prev) => {
      const exists = prev.some((f) => f.vehicle_type_code === saved.vehicle_type_code);
      if (exists) {
        return prev.map((f) => (f.vehicle_type_code === saved.vehicle_type_code ? saved : f));
      }
      return [...prev, saved].sort((a, b) => a.vehicle_type_code.localeCompare(b.vehicle_type_code));
    });
    showToast(`Freight fare saved for "${saved.vehicle_type_code}"`);
  };

  const handleDeleteGlobalFare = async (fare) => {
    await confirmDelete(async () => {
      try {
        await api.delete(`/admin/freight/fares/${fare.vehicle_type_code}`);
        setVehicleFares((prev) => prev.filter((f) => f.vehicle_type_code !== fare.vehicle_type_code));
        showToast(`Deleted Freight fare for "${fare.vehicle_type_code}"`);
      } catch (err) {
        showToast(err?.message || "Failed to delete Freight vehicle fare.", "error");
      }
    }, `Delete global Freight fare for "${fare.vehicle_type_code}"?`);
  };

  const handleSaveZoneFare = async (payload) => {
    const saved = await api.put("/admin/freight/zone-fares", payload);
    setZoneFares((prev) => {
      const exists = prev.some((f) => f.id === saved.id);
      if (exists) {
        return prev.map((f) => (f.id === saved.id ? saved : f));
      }
      return [saved, ...prev];
    });
    showToast("Freight zone fare override saved");
  };

  const handleDeleteZoneFare = async (zoneFare) => {
    await confirmDelete(async () => {
      try {
        await api.delete(`/admin/freight/zone-fares/${zoneFare.id}`);
        setZoneFares((prev) => prev.filter((f) => f.id !== zoneFare.id));
        showToast("Freight zone fare override deleted");
      } catch (err) {
        showToast(err?.message || "Failed to delete Freight zone override.", "error");
      }
    }, `Delete Freight override for "${zoneFare.zone_name || "Zone"}" (${zoneFare.vehicle_type_code})?`);
  };

  const updateSetting = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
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
    const check = validateFreightSettingsInput(settings);
    if (!check.ok) {
      setSectionError(check.error);
      showToast(check.error, "error");
      return;
    }

    setSavingSettings(true);
    try {
      const saved = await api.put("/admin/freight/settings", check.value);
      setSettings({ ...DEFAULT_FREIGHT_SETTINGS, ...saved });
      setSettingsDirty(false);
      showToast("Freight settings saved");
    } catch (err) {
      const msg = err?.message || "Failed to save Freight settings.";
      setSectionError(msg);
      showToast(msg, "error");
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHero title="Freight & Cargo Settings" icon={Truck} />

      {/* Top status bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface px-5 py-3.5 shadow-sm ring-1 ring-line/70">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold ${
              settings.service_enabled
                ? "bg-green-bg text-green-text"
                : "bg-red-bg text-red-text"
            }`}
          >
            <CheckCircle2 size={14} />
            Freight Service: {settings.service_enabled ? "Enabled" : "Disabled"}
          </span>
          <span className="rounded-full bg-input px-3 py-1 font-semibold text-ink-soft">
            {zones.filter((z) => z.is_active !== false).length} Active Zones
          </span>
          <span className="rounded-full bg-input px-3 py-1 font-semibold text-ink-soft">
            {vehicleFares.filter((f) => f.is_active !== false).length} Truck Fare Rules
          </span>
          <span className="rounded-full bg-input px-3 py-1 font-semibold text-ink-soft">
            Max Loaders: {settings.max_loaders ?? 4} ({formatRs(settings.loader_rate_per_person ?? 500)}/person)
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/booking-history/freight"
            className="rounded-xl bg-input px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-hover"
          >
            View Freight Bookings
          </Link>
          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-input px-3.5 py-2 text-xs font-semibold text-ink-soft transition hover:bg-hover hover:text-ink"
          >
            <RotateCcw size={14} />
            Refresh
          </button>
        </div>
      </div>

      {sectionError && (
        <div className="whitespace-pre-line rounded-xl border border-red-300/60 bg-red-bg px-4 py-3 text-xs font-semibold text-red-text">
          {sectionError}
        </div>
      )}

      {/* Navigation tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-semibold transition ${
                active
                  ? "bg-brand text-white shadow-sm shadow-brand/30"
                  : "bg-surface text-ink-soft ring-1 ring-line/70 hover:bg-hover hover:text-ink"
              }`}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: ZONES */}
      {activeTab === "zones" && (
        <SettingsCard
          title="Freight Operational Zones"
          description="Geofenced pickup zones used for Freight zone pricing overrides. Shared with citywide dispatch geometry."
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
              <input
                type="text"
                value={zoneSearch}
                onChange={(e) => setZoneSearch(e.target.value)}
                placeholder="Search zone or city..."
                className="h-10 w-full rounded-xl border border-line bg-input pl-9 pr-3 text-xs text-ink outline-none focus:border-brand"
              />
            </div>

            <button
              type="button"
              onClick={() => setZoneModal({ zone: null })}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-brand/30 transition hover:bg-brand-dark"
            >
              <Plus size={15} />
              Add Operational Zone
            </button>
          </div>

          {loading ? (
            <p className="py-8 text-center text-xs text-ink-muted">Loading operational zones...</p>
          ) : filteredZones.length === 0 ? (
            <p className="py-8 text-center text-xs text-ink-muted">No Freight operational zones found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-line-soft text-[11px] uppercase tracking-wider text-ink-muted">
                    <th className="py-2.5 pr-4">Zone Name</th>
                    <th className="py-2.5 pr-4">City</th>
                    <th className="py-2.5 pr-4">Surge</th>
                    <th className="py-2.5 pr-4">Geometry</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-soft">
                  {filteredZones.map((zone) => (
                    <tr key={zone.id} className="hover:bg-hover/40">
                      <td className="py-3 pr-4 font-semibold text-ink">{zone.name}</td>
                      <td className="py-3 pr-4 text-ink-soft">{zone.city || "—"}</td>
                      <td className="py-3 pr-4 font-semibold text-ink">
                        {Number(zone.surge_multiplier || 1).toFixed(2)}x
                      </td>
                      <td className="py-3 pr-4 text-ink-muted">
                        {Array.isArray(zone.polygon_coords) ? `${zone.polygon_coords.length} pts` : "Center radius"}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            zone.is_active !== false
                              ? "bg-green-bg text-green-text"
                              : "bg-red-bg text-red-text"
                          }`}
                        >
                          {zone.is_active !== false ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setZoneModal({ zone })}
                            className="rounded-lg p-1.5 text-ink-soft transition hover:bg-hover hover:text-ink"
                            title="Edit zone"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteZone(zone)}
                            className="rounded-lg p-1.5 text-red-text transition hover:bg-red-bg"
                            title="Delete zone"
                          >
                            <Trash2 size={14} />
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

      {/* TAB 2: VEHICLE & ZONE FARES */}
      {activeTab === "fares" && (
        <div className="space-y-6">
          <SettingsCard
            title="Global Freight Vehicle Fares"
            description="Citywide Freight truck/rickshaw base rates, per-km rates, loader fees, closed-body surcharges, and payload capacities."
          >
            <div className="mb-4 flex justify-end">
              <button
                type="button"
                onClick={() => setFareModal({ mode: "global", item: null })}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-brand/30 transition hover:bg-brand-dark"
              >
                <Plus size={15} />
                Configure Truck Fare
              </button>
            </div>

            {vehicleFares.length === 0 ? (
              <p className="py-8 text-center text-xs text-ink-muted">
                No global Freight vehicle fares configured yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-line-soft text-[11px] uppercase tracking-wider text-ink-muted">
                      <th className="py-2.5 pr-4">Category</th>
                      <th className="py-2.5 pr-4">Base Fare</th>
                      <th className="py-2.5 pr-4">Min Fare (Dist)</th>
                      <th className="py-2.5 pr-4">Per KM / Min</th>
                      <th className="py-2.5 pr-4">Loader / Closed</th>
                      <th className="py-2.5 pr-4">Capacity Cap</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line-soft">
                    {vehicleFares.map((fare) => (
                      <tr key={fare.vehicle_type_code} className="hover:bg-hover/40">
                        <td className="py-3 pr-4 font-bold uppercase text-ink">
                          {fare.vehicle_type_code}
                        </td>
                        <td className="py-3 pr-4 font-semibold text-ink">{formatRs(fare.base_fare)}</td>
                        <td className="py-3 pr-4 text-ink-soft">
                          {formatRs(fare.min_fare)} ({fare.min_distance_km} km)
                        </td>
                        <td className="py-3 pr-4 text-ink-soft">
                          {formatRs(fare.per_km_rate)}/km · {formatRs(fare.per_minute_rate)}/m
                        </td>
                        <td className="py-3 pr-4 text-ink-soft">
                          {formatRs(fare.loader_rate_per_person)} / {formatRs(fare.closed_body_surcharge)}
                        </td>
                        <td className="py-3 pr-4 text-ink-soft">
                          {fare.max_weight_kg_override ? `${fare.max_weight_kg_override} kg` : "Default"}
                          {fare.max_volume_cbm ? ` · ${fare.max_volume_cbm} cbm` : ""}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              fare.is_active !== false
                                ? "bg-green-bg text-green-text"
                                : "bg-red-bg text-red-text"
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
                              className="rounded-lg p-1.5 text-ink-soft transition hover:bg-hover hover:text-ink"
                              title="Edit fare"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteGlobalFare(fare)}
                              className="rounded-lg p-1.5 text-red-text transition hover:bg-red-bg"
                              title="Delete fare"
                            >
                              <Trash2 size={14} />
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
            title="Zone-Specific Freight Overrides"
            description="Overrides citywide rates whenever pickup falls within a specific operational zone."
          >
            <div className="mb-4 flex justify-end">
              <button
                type="button"
                disabled={zones.length === 0}
                onClick={() => setFareModal({ mode: "zone", item: null })}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-brand/30 transition hover:bg-brand-dark disabled:opacity-50"
              >
                <Plus size={15} />
                Add Zone Override
              </button>
            </div>

            {zoneFares.length === 0 ? (
              <p className="py-8 text-center text-xs text-ink-muted">
                No Freight zone overrides configured yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-line-soft text-[11px] uppercase tracking-wider text-ink-muted">
                      <th className="py-2.5 pr-4">Zone</th>
                      <th className="py-2.5 pr-4">Category</th>
                      <th className="py-2.5 pr-4">Base / Min</th>
                      <th className="py-2.5 pr-4">Per KM</th>
                      <th className="py-2.5 pr-4">Loader / Closed</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line-soft">
                    {zoneFares.map((zf) => (
                      <tr key={zf.id} className="hover:bg-hover/40">
                        <td className="py-3 pr-4 font-semibold text-ink">
                          {zf.zone_name || zf.zone_id}
                          {zf.zone_city ? ` (${zf.zone_city})` : ""}
                        </td>
                        <td className="py-3 pr-4 font-bold uppercase text-ink">{zf.vehicle_type_code}</td>
                        <td className="py-3 pr-4 text-ink-soft">
                          {formatRs(zf.base_fare)} / {formatRs(zf.min_fare)} ({zf.min_distance_km} km)
                        </td>
                        <td className="py-3 pr-4 text-ink-soft">{formatRs(zf.per_km_rate)}/km</td>
                        <td className="py-3 pr-4 text-ink-soft">
                          {formatRs(zf.loader_rate_per_person)} / {formatRs(zf.closed_body_surcharge)}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              zf.is_active !== false
                                ? "bg-green-bg text-green-text"
                                : "bg-red-bg text-red-text"
                            }`}
                          >
                            {zf.is_active !== false ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setFareModal({ mode: "zone", item: zf })}
                              className="rounded-lg p-1.5 text-ink-soft transition hover:bg-hover hover:text-ink"
                              title="Edit zone override"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteZoneFare(zf)}
                              className="rounded-lg p-1.5 text-red-text transition hover:bg-red-bg"
                              title="Delete zone override"
                            >
                              <Trash2 size={14} />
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

      {/* TAB 3: LOADERS, STOPS & CAPACITY */}
      {activeTab === "cargo" && (
        <div className="space-y-6">
          <SettingsCard
            title="Enabled Freight Vehicle Categories"
            description="Controls which truck / cargo vehicle categories can be booked or bid upon in Freight."
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {selectableVehicles.map((v) => {
                const enabled = (settings.allowed_vehicle_codes || []).includes(v.code);
                return (
                  <label
                    key={v.code}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3.5 transition ${
                      enabled
                        ? "border-brand/50 bg-brand-soft/40"
                        : "border-line bg-input hover:bg-hover"
                    }`}
                  >
                    <div>
                      <p className="text-[13px] font-bold text-ink">{v.title}</p>
                      <p className="text-[11px] text-ink-muted">
                        Code: <span className="font-mono uppercase">{v.code}</span>
                        {v.max_weight_kg ? ` · Default ${v.max_weight_kg} kg` : ""}
                      </p>
                    </div>
                    <Switch checked={enabled} onChange={() => toggleAllowedVehicle(v.code)} />
                  </label>
                );
              })}
            </div>
          </SettingsCard>

          <SettingsCard
            title="Loaders, Extra Stops, Waiting & Cargo Surcharges"
            description="Configured pricing rules enforced server-side during Freight quotes and booking creation."
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <FieldLabel>Max Loaders per Booking</FieldLabel>
                <SettingInput
                  type="number"
                  min={0}
                  max={10}
                  ariaLabel="Max Loaders per Booking"
                  value={settings.max_loaders}
                  onChange={(e) => updateSetting("max_loaders", e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Default Loader Rate / Person (PKR)</FieldLabel>
                <SettingInput
                  type="number"
                  min={0}
                  step="0.01"
                  ariaLabel="Default Loader Rate / Person (PKR)"
                  value={settings.loader_rate_per_person}
                  onChange={(e) => updateSetting("loader_rate_per_person", e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Closed Body Default Surcharge (PKR)</FieldLabel>
                <SettingInput
                  type="number"
                  min={0}
                  step="0.01"
                  ariaLabel="Closed Body Default Surcharge (PKR)"
                  value={settings.closed_body_surcharge}
                  onChange={(e) => updateSetting("closed_body_surcharge", e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Helper / Ride-Along Assist Fee (PKR)</FieldLabel>
                <SettingInput
                  type="number"
                  min={0}
                  step="0.01"
                  ariaLabel="Helper / Ride-Along Assist Fee (PKR)"
                  value={settings.passenger_assist_fee}
                  onChange={(e) => updateSetting("passenger_assist_fee", e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Extra Stop Charge (PKR / stop)</FieldLabel>
                <SettingInput
                  type="number"
                  min={0}
                  step="0.01"
                  ariaLabel="Extra Stop Charge (PKR / stop)"
                  value={settings.extra_stop_fee}
                  onChange={(e) => updateSetting("extra_stop_fee", e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Max Global Cargo Weight (kg)</FieldLabel>
                <SettingInput
                  type="number"
                  min={1}
                  step="1"
                  ariaLabel="Max Global Cargo Weight (kg)"
                  value={settings.max_weight_kg}
                  onChange={(e) => updateSetting("max_weight_kg", e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Free Loading/Unloading Wait (mins)</FieldLabel>
                <SettingInput
                  type="number"
                  min={0}
                  ariaLabel="Free Loading/Unloading Wait (mins)"
                  value={settings.waiting_free_minutes}
                  onChange={(e) => updateSetting("waiting_free_minutes", e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Waiting / Demurrage Charge (PKR / min)</FieldLabel>
                <SettingInput
                  type="number"
                  min={0}
                  step="0.01"
                  ariaLabel="Waiting / Demurrage Charge (PKR / min)"
                  value={settings.waiting_charge_per_min}
                  onChange={(e) => updateSetting("waiting_charge_per_min", e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Fragile Cargo Handling Fee (PKR)</FieldLabel>
                <SettingInput
                  type="number"
                  min={0}
                  step="0.01"
                  ariaLabel="Fragile Cargo Handling Fee (PKR)"
                  value={settings.fragile_surcharge}
                  onChange={(e) => updateSetting("fragile_surcharge", e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Cargo Insurance Rate (%)</FieldLabel>
                <SettingInput
                  type="number"
                  min={0}
                  max={50}
                  step="0.1"
                  ariaLabel="Cargo Insurance Rate (%)"
                  value={settings.insurance_percent}
                  onChange={(e) => updateSetting("insurance_percent", e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Max Declared Value (PKR)</FieldLabel>
                <SettingInput
                  type="number"
                  min={0}
                  step="100"
                  ariaLabel="Max Declared Value (PKR)"
                  value={settings.max_declared_value}
                  onChange={(e) => updateSetting("max_declared_value", e.target.value)}
                />
              </div>
            </div>
          </SettingsCard>
        </div>
      )}

      {/* TAB 4: FULFILLMENT, OTP & BIDDING */}
      {activeTab === "rules" && (
        <div className="space-y-6">
          <SettingsCard
            title="Service Mode, Bidding & Scheduling"
            description="Controls Freight marketplace enablement, counter-bidding vs fixed pricing, and advance notice."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-xl border border-line-soft bg-page/50 px-4 py-3">
                <div>
                  <p className="text-[13px] font-semibold text-ink">Freight Service Enabled</p>
                  <p className="text-[11px] text-ink-muted">Master toggle synced with svc-freight</p>
                </div>
                <Switch
                  checked={Boolean(settings.service_enabled)}
                  onChange={(val) => updateSetting("service_enabled", val)}
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-line-soft bg-page/50 px-4 py-3">
                <div>
                  <p className="text-[13px] font-semibold text-ink">Allow Driver Counter-Bidding</p>
                  <p className="text-[11px] text-ink-muted">Disable for fixed recommended fare dispatch</p>
                </div>
                <Switch
                  checked={Boolean(settings.bidding_enabled)}
                  onChange={(val) => updateSetting("bidding_enabled", val)}
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-line-soft bg-page/50 px-4 py-3">
                <div>
                  <p className="text-[13px] font-semibold text-ink">Night Surcharge Active</p>
                  <p className="text-[11px] text-ink-muted">Apply vehicle/zone night flat fee</p>
                </div>
                <Switch
                  checked={Boolean(settings.night_surcharge_enabled)}
                  onChange={(val) => updateSetting("night_surcharge_enabled", val)}
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-line-soft bg-page/50 px-4 py-3">
                <div>
                  <p className="text-[13px] font-semibold text-ink">Receiver-Pays (COD) Allowed</p>
                  <p className="text-[11px] text-ink-muted">Collect cash from consignee at drop-off</p>
                </div>
                <Switch
                  checked={Boolean(settings.receiver_pays_enabled)}
                  onChange={(val) => updateSetting("receiver_pays_enabled", val)}
                />
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <FieldLabel>Search Timer (sec)</FieldLabel>
                <SettingInput
                  type="number"
                  min={15}
                  max={3600}
                  ariaLabel="Search Timer (sec)"
                  value={settings.search_timer_seconds}
                  onChange={(e) => updateSetting("search_timer_seconds", e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Min Bid Discount Below Floor (%)</FieldLabel>
                <SettingInput
                  type="number"
                  min={0}
                  max={100}
                  step="0.5"
                  ariaLabel="Min Bid Discount Below Floor (%)"
                  value={settings.default_min_bid_below_percent}
                  onChange={(e) => updateSetting("default_min_bid_below_percent", e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Scheduled Advance Notice (mins)</FieldLabel>
                <SettingInput
                  type="number"
                  min={0}
                  max={43200}
                  ariaLabel="Scheduled Advance Notice (mins)"
                  value={settings.advance_booking_min_minutes}
                  onChange={(e) => updateSetting("advance_booking_min_minutes", e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>COD Collection Fee (PKR)</FieldLabel>
                <SettingInput
                  type="number"
                  min={0}
                  step="0.01"
                  ariaLabel="COD Collection Fee (PKR)"
                  value={settings.cod_fee}
                  onChange={(e) => updateSetting("cod_fee", e.target.value)}
                />
              </div>
            </div>

            {settings.night_surcharge_enabled && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel>Night Start Hour (0–23)</FieldLabel>
                  <SettingInput
                    type="number"
                    min={0}
                    max={23}
                    ariaLabel="Night Start Hour (0–23)"
                    value={settings.night_start_hour}
                    onChange={(e) => updateSetting("night_start_hour", e.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel>Night End Hour (0–23)</FieldLabel>
                  <SettingInput
                    type="number"
                    min={0}
                    max={23}
                    ariaLabel="Night End Hour (0–23)"
                    value={settings.night_end_hour}
                    onChange={(e) => updateSetting("night_end_hour", e.target.value)}
                  />
                </div>
              </div>
            )}
          </SettingsCard>

          <SettingsCard
            title="Pickup/Delivery OTP, Proof-of-Pickup/Delivery & Returns"
            description="Controls security PINs, photo proofs, brute-force lockouts, retry limits, and return-to-origin fees."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-xl border border-line-soft bg-page/50 px-4 py-3">
                <div>
                  <p className="text-[13px] font-semibold text-ink">Pickup OTP Required</p>
                  <p className="text-[11px] text-ink-muted">Verify sender 6-digit OTP when loading</p>
                </div>
                <Switch
                  checked={Boolean(settings.pickup_otp_required)}
                  onChange={(val) => updateSetting("pickup_otp_required", val)}
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-line-soft bg-page/50 px-4 py-3">
                <div>
                  <p className="text-[13px] font-semibold text-ink">Proof of Pickup (POP) Photo Required</p>
                  <p className="text-[11px] text-ink-muted">Require loaded cargo photo at trip start</p>
                </div>
                <Switch
                  checked={Boolean(settings.pickup_photo_required)}
                  onChange={(val) => updateSetting("pickup_photo_required", val)}
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-line-soft bg-page/50 px-4 py-3">
                <div>
                  <p className="text-[13px] font-semibold text-ink">Delivery Confirmation PIN Required</p>
                  <p className="text-[11px] text-ink-muted">Verify recipient 4-digit PIN before completing</p>
                </div>
                <Switch
                  checked={Boolean(settings.delivery_otp_required)}
                  onChange={(val) => updateSetting("delivery_otp_required", val)}
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-line-soft bg-page/50 px-4 py-3">
                <div>
                  <p className="text-[13px] font-semibold text-ink">Proof of Delivery (POD) Photo Required</p>
                  <p className="text-[11px] text-ink-muted">Require unloaded cargo/receipt photo on drop-off</p>
                </div>
                <Switch
                  checked={Boolean(settings.pod_photo_required)}
                  onChange={(val) => updateSetting("pod_photo_required", val)}
                />
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <FieldLabel>OTP Max Attempts</FieldLabel>
                <SettingInput
                  type="number"
                  min={1}
                  max={20}
                  ariaLabel="OTP Max Attempts"
                  value={settings.otp_max_attempts}
                  onChange={(e) => updateSetting("otp_max_attempts", e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>OTP Lockout Minutes</FieldLabel>
                <SettingInput
                  type="number"
                  min={1}
                  max={1440}
                  ariaLabel="OTP Lockout Minutes"
                  value={settings.otp_lockout_minutes}
                  onChange={(e) => updateSetting("otp_lockout_minutes", e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Max Delivery Attempts</FieldLabel>
                <SettingInput
                  type="number"
                  min={1}
                  max={10}
                  ariaLabel="Max Delivery Attempts"
                  value={settings.max_delivery_attempts}
                  onChange={(e) => updateSetting("max_delivery_attempts", e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Redelivery Retry Fee (PKR)</FieldLabel>
                <SettingInput
                  type="number"
                  min={0}
                  step="0.01"
                  ariaLabel="Redelivery Retry Fee (PKR)"
                  value={settings.retry_fee}
                  onChange={(e) => updateSetting("retry_fee", e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Return-to-Origin Fee (%)</FieldLabel>
                <SettingInput
                  type="number"
                  min={0}
                  max={200}
                  step="1"
                  ariaLabel="Return-to-Origin Fee (%)"
                  value={settings.return_to_origin_fee_percent}
                  onChange={(e) => updateSetting("return_to_origin_fee_percent", e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Return-to-Origin Min Fee (PKR)</FieldLabel>
                <SettingInput
                  type="number"
                  min={0}
                  step="0.01"
                  ariaLabel="Return-to-Origin Min Fee (PKR)"
                  value={settings.return_to_origin_min_fee}
                  onChange={(e) => updateSetting("return_to_origin_min_fee", e.target.value)}
                />
              </div>
            </div>
          </SettingsCard>
        </div>
      )}

      {/* Sticky Save Footer for Settings */}
      {(activeTab === "cargo" || activeTab === "rules") && (
        <div className="sticky bottom-4 flex items-center justify-between gap-4 rounded-2xl border border-line/80 bg-surface/95 px-5 py-3.5 shadow-lg backdrop-blur">
          <p className="text-xs font-medium text-ink-soft">
            {settingsDirty
              ? "You have unsaved Freight configuration changes."
              : "All Freight configuration changes are saved."}
          </p>
          <button
            type="button"
            disabled={savingSettings}
            onClick={handleSaveSettings}
            className="rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white shadow-sm shadow-brand/30 transition hover:bg-brand-dark disabled:opacity-60"
          >
            {savingSettings ? "Saving..." : "Save Freight Settings"}
          </button>
        </div>
      )}

      {zoneModal && (
        <CabZoneModal
          zone={zoneModal.zone}
          onClose={() => setZoneModal(null)}
          onSave={handleSaveZone}
        />
      )}

      {fareModal && (
        <FreightZoneFareModal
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
