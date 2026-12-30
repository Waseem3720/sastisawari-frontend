import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import L from "leaflet";
import PageHero from "../components/PageHero.jsx";
import { Car, ExternalLink, MapPin, RefreshCw } from "lucide-react";
import { api } from "../api/client.js";
import { useRemoteSettings } from "../api/settings.js";
import ProviderMap from "../components/ProviderMap.jsx";

const DEFAULT_CENTER = [31.5204, 74.3587];
const REFRESH_MS = 20000;
const PICKUP_COLOR = "#1d4ed8";
const DROPOFF_COLOR = "#16a34a";
const IDLE_DRIVER_COLOR = "#16a34a";

const activeCarIcon = L.divIcon({
  className: "",
  iconSize: [26, 26],
  iconAnchor: [13, 13],
  html: `<span style="display:grid;place-items:center;width:26px;height:26px;border-radius:999px;background:#d40d16;border:2px solid #ffffff;box-shadow:0 3px 8px rgba(0,0,0,.25)">
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M5 17h14M6 17l-1-4 2-4h10l2 4-1 4"/><circle cx="8" cy="17" r="1.5"/><circle cx="16" cy="17" r="1.5"/>
    </svg>
  </span>`,
});

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (character) => {
    const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return map[character];
  });

const validCoords = (lat, lng) =>
  lat !== null &&
  lat !== undefined &&
  lng !== null &&
  lng !== undefined &&
  Number.isFinite(Number(lat)) &&
  Number.isFinite(Number(lng));

const formatRideStatus = (raw) =>
  raw ? String(raw).replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "Active";

const STALE_PING_MS = 10 * 60 * 1000;

const formatLastPing = (raw) => {
  if (!raw) return { label: "Ping time unavailable", stale: false };
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return { label: "Ping time unavailable", stale: false };
  const diffMs = Math.max(0, Date.now() - parsed.getTime());
  const stale = diffMs > STALE_PING_MS;
  if (diffMs < 60_000) return { label: "Pinged just now", stale: false };
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return { label: `Pinged ${mins}m ago`, stale };
  const hours = Math.floor(mins / 60);
  if (hours < 24) return { label: `Pinged ${hours}h ago`, stale: true };
  return { label: `Pinged ${parsed.toLocaleDateString()}`, stale: true };
};

export default function OnlineDrivers() {
  const [locationRows, setLocationRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");

  const { values: mapSettings } = useRemoteSettings("sasti-sawari-map-settings", {
    defaultLat: String(DEFAULT_CENTER[0]),
    defaultLng: String(DEFAULT_CENTER[1]),
  });

  const mapCenter = useMemo(() => {
    const lat = Number(mapSettings?.defaultLat);
    const lng = Number(mapSettings?.defaultLng);
    return Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : DEFAULT_CENTER;
  }, [mapSettings?.defaultLat, mapSettings?.defaultLng]);

  const mapRef = useRef(null);
  const inFlightRef = useRef(false);
  const mountedRef = useRef(true);
  const refreshTimerRef = useRef(null);

  const loadOnlineDrivers = useCallback(async ({ manual = false } = {}) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    if (manual) setRefreshing(true);

    try {
      const data = await api.get("/admin/drivers/online-map");
      if (!mountedRef.current) return;
      setLocationRows(Array.isArray(data) ? data : []);
      setLoadError("");
    } catch (err) {
      if (!mountedRef.current) return;
      setLoadError(err?.message || "Unable to refresh online drivers.");
    } finally {
      inFlightRef.current = false;
      if (mountedRef.current) {
        setLoading(false);
        if (manual) {
          refreshTimerRef.current = window.setTimeout(() => {
            if (mountedRef.current) setRefreshing(false);
          }, 300);
        }
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    loadOnlineDrivers();

    const intervalId = window.setInterval(() => {
      loadOnlineDrivers();
    }, REFRESH_MS);

    return () => {
      mountedRef.current = false;
      window.clearInterval(intervalId);
      window.clearTimeout(refreshTimerRef.current);
    };
  }, [loadOnlineDrivers]);

  const onlineDrivers = useMemo(() => {
    const rows = Array.isArray(locationRows) ? locationRows : [];
    return rows
      .map((row) => {
        const driverName = String(row.driver_name || row.full_name || "").trim() || "—";
        const plate = String(row.vehicle?.plate || "").trim() || "—";
        const vehicleSummary =
          [row.vehicle?.brand, row.vehicle?.model].filter(Boolean).join(" ") ||
          row.vehicle?.title ||
          row.vehicle?.type ||
          row.vehicle_type_code ||
          "—";
        const activeRide = row.active_ride || null;
        const isOnActiveRide = Boolean(row.is_on_active_ride || activeRide || row.current_ride_id);

        return {
          id: row.driver_user_id,
          profileId: row.driver_profile_id || null,
          name: driverName,
          avatarUrl: row.avatar_url || "",
          lastPingAt: row.last_ping_at || null,
          vehicleLabel: vehicleSummary,
          vehicle: {
            plate,
            brand: row.vehicle?.brand || "",
            model: row.vehicle?.model || "",
            type: row.vehicle?.type || row.vehicle_type_code || "",
          },
          isOnActiveRide,
          availabilityStatus: isOnActiveRide ? "On Ride" : "Available",
          activeRide,
          currentRideId: activeRide?.id || row.current_ride_id || null,
          lat: Number(row.latitude),
          lng: Number(row.longitude),
        };
      })
      .filter((driver) => Number.isFinite(driver.lat) && Number.isFinite(driver.lng));
  }, [locationRows]);

  const activeRideCount = useMemo(
    () => onlineDrivers.filter((d) => d.isOnActiveRide).length,
    [onlineDrivers]
  );

  const { mapMarkers, mapPolylines } = useMemo(() => {
    const markers = [];
    const polylines = [];

    onlineDrivers.forEach((d) => {
      const rideLabel = d.activeRide?.order_id
        ? `<br/><span style="color:#d40d16;font-weight:700">Ride #${escapeHtml(d.activeRide.order_id)} (${escapeHtml(
            formatRideStatus(d.activeRide.status)
          )})</span>`
        : `<br/><span style="color:#15803d;font-weight:600">Available</span>`;

      markers.push({
        kind: d.isOnActiveRide ? "driver" : "available_driver",
        lat: d.lat,
        lng: d.lng,
        color: d.isOnActiveRide ? undefined : IDLE_DRIVER_COLOR,
        icon: d.isOnActiveRide ? activeCarIcon : undefined,
        title: d.name,
        tooltipHtml: `<strong>${escapeHtml(d.name)}</strong><br/>${escapeHtml(
          d.vehicleLabel
        )} · ${escapeHtml(d.vehicle.plate)}${rideLabel}`,
      });

      const pickup = d.activeRide?.pickup;
      const dropoff = d.activeRide?.dropoff;
      const hasPickup = Boolean(pickup && validCoords(pickup.latitude, pickup.longitude));
      const hasDropoff = Boolean(dropoff && validCoords(dropoff.latitude, dropoff.longitude));
      const rideKey = d.currentRideId || d.id;
      const pickupKey = `driver-pickup-${rideKey}`;
      const dropoffKey = `driver-dropoff-${rideKey}`;

      if (hasPickup) {
        markers.push({
          kind: "pickup",
          markerKey: pickupKey,
          lat: Number(pickup.latitude),
          lng: Number(pickup.longitude),
          color: PICKUP_COLOR,
          title: `Pickup${d.activeRide?.order_id ? ` (#${d.activeRide.order_id})` : ""}: ${
            pickup.address || "—"
          }`,
        });
      }

      if (hasDropoff) {
        markers.push({
          kind: "dropoff",
          markerKey: dropoffKey,
          lat: Number(dropoff.latitude),
          lng: Number(dropoff.longitude),
          color: DROPOFF_COLOR,
          title: `Drop-off${d.activeRide?.order_id ? ` (#${d.activeRide.order_id})` : ""}: ${
            dropoff.address || "—"
          }`,
        });
      }

      if (hasPickup && hasDropoff) {
        polylines.push({
          id: `driver-route-${rideKey}`,
          fromKey: pickupKey,
          toKey: dropoffKey,
          from: [Number(pickup.latitude), Number(pickup.longitude)],
          to: [Number(dropoff.latitude), Number(dropoff.longitude)],
          color: PICKUP_COLOR,
          weight: 2.5,
          opacity: 0.72,
          dashed: true,
        });
      }
    });

    return { mapMarkers: markers, mapPolylines: polylines };
  }, [onlineDrivers]);

  const handleRefresh = () => {
    mapRef.current?.resetView();
    loadOnlineDrivers({ manual: true });
  };

  const focusDriver = (driver) => {
    mapRef.current?.flyTo(driver.lat, driver.lng, 15);
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Online Drivers" icon={Car} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-xl bg-brand-soft px-4 py-2 text-sm font-bold text-brand">
              {onlineDrivers.length} Online
            </span>
            <span className="rounded-xl bg-green-bg px-3.5 py-2 text-xs font-semibold text-green-text">
              {onlineDrivers.length - activeRideCount} Available
            </span>
            <span className="rounded-xl bg-blue-bg px-3.5 py-2 text-xs font-semibold text-blue-text">
              {activeRideCount} On Active Ride
            </span>
            <button
              type="button"
              onClick={handleRefresh}
              aria-label="Refresh map"
              title="Refresh online drivers and reset view"
              className="grid size-10 place-items-center rounded-xl text-ink-soft transition hover:bg-input hover:text-ink active:scale-95"
            >
              <RefreshCw size={18} className={refreshing ? "animate-spin" : ""} />
            </button>
          </div>

          {loadError && (
            <p className="rounded-xl bg-red-bg px-3 py-1.5 text-xs font-semibold text-red-text">
              {loadError}
            </p>
          )}
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_350px]">
          <div className="relative z-0 h-[520px] overflow-hidden rounded-2xl ring-1 ring-line">
            <ProviderMap
              ref={mapRef}
              center={mapCenter}
              zoom={12}
              interactive
              markers={mapMarkers}
              polylines={mapPolylines}
              className="size-full"
            />
          </div>

          <div className="flex h-[520px] flex-col rounded-2xl bg-input p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold text-ink">Drivers on map</h3>
              <span className="text-[11px] font-medium text-ink-muted">Auto-updates 20s</span>
            </div>

            {loading && onlineDrivers.length === 0 ? (
              <div className="flex flex-1 items-center justify-center px-2 text-center">
                <p className="text-sm text-ink-muted">Loading online drivers...</p>
              </div>
            ) : onlineDrivers.length === 0 ? (
              <div className="flex flex-1 items-center justify-center px-2 text-center">
                <p className="text-sm text-ink-muted">No drivers are online right now.</p>
              </div>
            ) : (
              <ul className="mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
                {onlineDrivers.map((driver) => {
                  const pingMeta = formatLastPing(driver.lastPingAt);
                  return (
                  <li
                    key={driver.id}
                    className="rounded-xl bg-surface p-3 shadow-2xs ring-1 ring-line-soft transition hover:ring-line"
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => focusDriver(driver)}
                        className="flex min-w-0 flex-1 items-start gap-3 text-left"
                        title="Focus driver on map"
                      >
                        <span className="relative mt-0.5 size-9 flex-none">
                          {driver.avatarUrl ? (
                            <img
                              src={driver.avatarUrl}
                              alt={driver.name}
                              className="size-9 rounded-full object-cover ring-1 ring-line-soft"
                            />
                          ) : (
                            <span className="grid size-9 place-items-center rounded-full bg-avatar text-ink-muted">
                              <MapPin size={16} />
                            </span>
                          )}
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-surface ${
                              driver.isOnActiveRide ? "bg-brand" : "bg-accent-green"
                            }`}
                          />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2">
                            <span className="block truncate text-[13.5px] font-semibold text-ink">
                              {driver.name}
                            </span>
                            <span
                              className={`inline-flex flex-none rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                driver.isOnActiveRide
                                  ? "bg-brand-soft text-brand"
                                  : "bg-green-bg text-green-text"
                              }`}
                            >
                              {driver.availabilityStatus}
                            </span>
                          </span>
                          <span className="mt-0.5 block truncate text-[12px] text-ink-muted">
                            {driver.vehicleLabel}
                          </span>
                          <span
                            className={`mt-0.5 block truncate text-[11px] ${
                              pingMeta.stale ? "font-medium text-amber-text" : "text-ink-muted"
                            }`}
                          >
                            {pingMeta.label}
                          </span>
                        </span>
                      </button>

                      <div className="flex flex-none flex-col items-end gap-1.5">
                        <span className="whitespace-nowrap rounded-md bg-input px-2 py-1 text-[11px] font-semibold text-ink-soft">
                          {driver.vehicle.plate}
                        </span>
                        {driver.profileId && (
                          <Link
                            to={`/drivers/${driver.profileId}`}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:underline"
                          >
                            Profile
                            <ExternalLink size={11} />
                          </Link>
                        )}
                      </div>
                    </div>

                    {driver.isOnActiveRide && (
                      <div className="mt-2.5 space-y-1 border-t border-line-soft pt-2 text-[11px] text-ink-soft">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-ink">
                            {driver.activeRide?.order_id
                              ? `Ride #${driver.activeRide.order_id}`
                              : `Ride ${String(driver.currentRideId || "").slice(0, 8)}`}
                          </span>
                          {driver.activeRide?.status && (
                            <span className="rounded bg-blue-bg px-1.5 py-0.5 text-[10px] font-bold text-blue-text">
                              {formatRideStatus(driver.activeRide.status)}
                            </span>
                          )}
                        </div>
                        {driver.activeRide?.pickup?.address && (
                          <p className="truncate">
                            <span className="font-semibold text-blue-text">Pickup:</span>{" "}
                            {driver.activeRide.pickup.address}
                          </p>
                        )}
                        {driver.activeRide?.dropoff?.address && (
                          <p className="truncate">
                            <span className="font-semibold text-green-text">Drop-off:</span>{" "}
                            {driver.activeRide.dropoff.address}
                          </p>
                        )}
                      </div>
                    )}
                  </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
