import { useEffect, useMemo, useRef, useState } from "react";
import PageHero from "../components/PageHero.jsx";
import { Link } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPin, RefreshCw, Car } from "lucide-react";
import { useDriversStore } from "../store/driverStore";
import { useRemoteList } from "../api/collection.js";
import { useRemoteSettings } from "../api/settings.js";

const DEFAULT_CENTER = [31.5204, 74.3587];

/** Leaflet tooltip HTML render karta hai — record text escape karo (BUG-21). */
const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (character) => {
    const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return map[character];
  });

export default function OnlineDrivers() {
  const { drivers } = useDriversStore();
  const [locationRows, , , locationMeta] = useRemoteList("/admin/drivers/online-map");
  const { values: mapSettings } = useRemoteSettings("sasti-sawari-map-settings", {
    defaultLat: String(DEFAULT_CENTER[0]),
    defaultLng: String(DEFAULT_CENTER[1]),
  });

  const mapCenter = useMemo(() => {
    const lat = Number(mapSettings?.defaultLat);
    const lng = Number(mapSettings?.defaultLng);
    return Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : DEFAULT_CENTER;
  }, [mapSettings?.defaultLat, mapSettings?.defaultLng]);

  const mapContainer = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);

  const [refreshing, setRefreshing] = useState(false);
  const refreshTimer = useRef(null);

  /* Unmount par pending refresh timer clear */
  useEffect(() => () => window.clearTimeout(refreshTimer.current), []);

  /* Location service ke live locations + identity profile (naam, plate) ko merge karo. */
  const onlineDrivers = useMemo(() => {
    const byUserId = new Map(drivers.map((driver) => [driver.user_id ?? driver.id, driver]));
    const rows = Array.isArray(locationRows) ? locationRows : [];
    return rows
      .map((row) => {
        const profile = byUserId.get(row.driver_user_id);
        return {
          id: row.driver_user_id,
          name: profile?.name || profile?.full_name || `Driver ${String(row.driver_user_id || "").slice(0, 8)}`,
          area: row.vehicle_type_code || profile?.vehicle?.type || "",
          vehicle: { plate: profile?.vehicle?.plate || "" },
          lat: Number(row.latitude),
          lng: Number(row.longitude),
        };
      })
      .filter((driver) => Number.isFinite(driver.lat) && Number.isFinite(driver.lng));
  }, [locationRows, drivers]);

  /* map ek hi dafa banta hai */
  useEffect(() => {
    if (!containerReady()) return undefined;

    function containerReady() {
      return Boolean(mapContainer.current && !mapRef.current);
    }

    const map = L.map(mapContainer.current, {
      center: mapCenter,
      zoom: 12,
      zoomControl: true,
      attributionControl: true,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (mapRef.current && onlineDrivers.length === 0) {
      mapRef.current.setView(mapCenter, 12);
    }
  }, [mapCenter, onlineDrivers.length]);

  /* online drivers ke green dots */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    onlineDrivers.forEach((driver) => {
      const marker = L.circleMarker([driver.lat, driver.lng], {
        radius: 7,
        color: "var(--color-surface)",
        weight: 2,
        fillColor: "var(--color-accent-green)",
        fillOpacity: 1,
      })
        .addTo(map)
        .bindTooltip(
          `<strong>${escapeHtml(driver.name)}</strong><br/>${escapeHtml(
            driver.area
          )}<br/>${escapeHtml(driver.vehicle?.plate ?? "—")}`,
          { direction: "top", offset: [0, -8], opacity: 0.95 }
        );

      marker.on("click", () => map.flyTo([driver.lat, driver.lng], 15, { duration: 0.6 }));
      markersRef.current.push(marker);
    });
  }, [onlineDrivers]);

  const handleRefresh = () => {
    const map = mapRef.current;
    setRefreshing(true);
    if (map) {
      map.closePopup();
      map.setView(mapCenter, 12);
    }
    locationMeta.reload?.();
    setRefreshing(false);
  };

  const focusDriver = (driver) => {
    mapRef.current?.flyTo([driver.lat, driver.lng], 15, { duration: 0.6 });
  };

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Online Drivers" icon={Car} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
            <span className="rounded-xl bg-brand-soft px-4 py-2.5 text-sm font-bold text-brand">
              {onlineDrivers.length} Online
            </span>
            <button
              type="button"
              onClick={handleRefresh}
              aria-label="Refresh map"
              title="Refresh map"
              className="grid size-11 place-items-center rounded-xl text-ink-soft transition hover:bg-input hover:text-ink active:scale-95"
            >
              <RefreshCw size={18} className={refreshing ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="relative z-0 h-[520px] overflow-hidden rounded-2xl ring-1 ring-line">
            <div ref={mapContainer} className="size-full" />
          </div>

          <div className="flex h-[520px] flex-col rounded-2xl bg-input p-4">
            <h3 className="text-[15px] font-bold text-ink">Drivers on map</h3>

            {onlineDrivers.length === 0 ? (
              <div className="flex flex-1 items-center justify-center px-2 text-center">
                <p className="text-sm text-ink-muted">No drivers are online right now.</p>
              </div>
            ) : (
              <ul className="mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
                {onlineDrivers.map((driver) => (
                  <li key={driver.id}>
                    <button
                      type="button"
                      onClick={() => focusDriver(driver)}
                      className="flex w-full items-center gap-3 rounded-xl bg-surface px-3.5 py-3 text-left transition hover:bg-hover active:scale-[0.99]"
                    >
                      <span className="relative grid size-9 flex-none place-items-center rounded-full bg-avatar text-ink-muted">
                        <MapPin size={16} />
                        <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-surface bg-accent-green" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[13.5px] font-semibold text-ink">
                          {driver.name}
                        </span>
                        <span className="block truncate text-[12px] text-ink-muted">
                          {driver.area}
                        </span>
                      </span>
                      <span className="ml-auto whitespace-nowrap rounded-md bg-input px-2 py-1 text-[11px] font-semibold text-ink-soft">
                        {driver.vehicle?.plate ?? "—"}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
