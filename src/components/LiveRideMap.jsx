import { useEffect, useRef } from "react";
import { useDriversStore } from "../store/driverStore.js";
import { Link } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ArrowRight, Car, MapPin, Radio, Star } from "lucide-react";
import { useRemoteSettings } from "../api/settings.js";

const DEFAULT_CENTER = [31.5204, 74.3587];
const carIcon = L.divIcon({
  className: "",
  iconSize: [26, 26],
  iconAnchor: [13, 13],
  html: `<span style="display:grid;place-items:center;width:26px;height:26px;border-radius:999px;background:var(--color-brand);border:2px solid var(--color-surface);box-shadow:0 3px 8px rgba(0,0,0,.25)">
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M5 17h14M6 17l-1-4 2-4h10l2 4-1 4"/><circle cx="8" cy="17" r="1.5"/><circle cx="16" cy="17" r="1.5"/>
    </svg>
  </span>`,
});

const initials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

const LEGEND = [
  { label: "Pickup", tone: "var(--color-brand)" },
  { label: "In Transit", tone: "var(--color-orange-text)" },
  { label: "Arrived", tone: "var(--color-green-text)" },
  { label: "Completed", tone: "var(--color-ink-muted)" },
];

export default function LiveRideMap() {
  const { drivers: allDrivers } = useDriversStore();
  const { values: mapSettings } = useRemoteSettings("sasti-sawari-map-settings", {
    defaultLat: String(DEFAULT_CENTER[0]),
    defaultLng: String(DEFAULT_CENTER[1]),
  });
  const container = useRef(null);
  const mapRef = useRef(null);
  const driver = allDrivers.find((item) => item.online) ?? allDrivers[0];
  const rideId = String(driver?.id ?? "").replace("drv-", "").toUpperCase();

  useEffect(() => {
    if (!container.current || mapRef.current) return undefined;

    const lat = Number(mapSettings?.defaultLat);
    const lng = Number(mapSettings?.defaultLng);
    const center = Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : DEFAULT_CENTER;

    const map = L.map(container.current, {
      center,
      zoom: 12,
      zoomControl: false,
      attributionControl: false,
      scrollWheelZoom: false,
      dragging: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19 }).addTo(map);

    const online = allDrivers.filter((item) => item.online).slice(0, 6);
    const positions = online.map((item) => [item.lat, item.lng]);

    positions.forEach((position) => L.marker(position, { icon: carIcon }).addTo(map));

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  return (
    <article className="relative flex flex-col overflow-hidden rounded-[24px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 sm:p-5">
      <span className="pointer-events-none absolute -right-16 -top-24 size-60 rounded-full bg-brand/10 blur-2xl" />

      <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-11 flex-none place-items-center rounded-2xl bg-gradient-to-br from-brand to-brand-dark text-white shadow-[0_14px_26px_-16px_rgba(212,13,22,0.9)]">
            <MapPin size={20} />
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-[17px] font-extrabold tracking-tight text-ink">
              Live Ride Map
            </h3>
            <p className="mt-0.5 truncate text-[12px] text-ink-muted">
              Track ongoing rides in real-time
            </p>
          </div>
        </div>

        <span className="inline-flex flex-none items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-[11.5px] font-semibold text-ink shadow-sm">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-2 animate-ping rounded-full bg-brand/70" />
            <span className="relative inline-flex size-2 rounded-full bg-brand" />
          </span>
          Live Tracking
          <Radio size={13} className="text-brand" />
        </span>
      </div>

      <div className="relative z-10 mt-4 flex-1 overflow-hidden rounded-[18px] ring-1 ring-line">
        <div ref={container} className="z-0 h-[300px] w-full bg-line-soft" />

        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 size-full text-brand"
        >
          <path
            d="M 27 72 C 38 86 45 58 55 54 C 65 50 71 38 79 28"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            opacity="0.9"
          />
        </svg>

        {driver && (
          <div className="absolute left-3 top-3 w-[188px] rounded-2xl bg-surface/95 p-2.5 shadow-[0_16px_34px_-26px_rgba(20,22,28,0.9)] ring-1 ring-black/5 backdrop-blur sm:w-[200px]">
            <div className="flex items-center gap-2.5">
              <span className="grid size-10 flex-none place-items-center overflow-hidden rounded-full bg-brand-soft text-[12px] font-bold text-brand ring-2 ring-white">
                {driver.image ? (
                  <img src={driver.image} alt={driver.name} className="size-full object-cover" />
                ) : (
                  initials(driver.name)
                )}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-bold text-ink">{driver.name}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] font-bold text-amber-text">
                  <Star size={10} fill="currentColor" />
                  {driver.rating}
                </p>
              </div>
            </div>

            <div className="mt-2 flex items-center gap-1.5 border-t border-line pt-2 text-[10.5px] font-medium text-ink-soft">
              <Car size={13} className="flex-none text-brand" />
              <span className="truncate">
                {driver.vehicle?.brand} {driver.vehicle?.model}
              </span>
            </div>
            <p className="mt-1 truncate text-[9.5px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
              Ride #{rideId}
            </p>
          </div>
        )}

        <span className="absolute left-[19%] top-[63%] inline-flex items-center gap-1 rounded-full bg-surface/95 px-2.5 py-1 text-[10.5px] font-bold text-ink shadow ring-1 ring-black/5">
          <MapPin size={12} className="text-brand" fill="currentColor" />
          Pickup
        </span>

        <span className="absolute right-[6%] top-[19%] inline-flex items-center gap-1 rounded-full bg-surface/95 px-2.5 py-1 text-[10.5px] font-bold text-ink shadow ring-1 ring-black/5">
          <MapPin size={12} className="text-brand" fill="currentColor" />
          Drop-off
        </span>

        <div className="absolute inset-x-2 bottom-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-full bg-surface/95 px-2.5 py-1.5 text-[10px] font-semibold text-ink-soft shadow ring-1 ring-black/5">
            {LEGEND.map((item) => (
              <span key={item.label} className="inline-flex items-center gap-1">
                <span
                  className="size-1.5 rounded-full"
                  style={{ background: item.tone }}
                />
                {item.label}
              </span>
            ))}
          </div>

          <Link
            to="/drivers/online"
            className="inline-flex flex-none items-center gap-1.5 rounded-full bg-brand px-3 py-1.5 text-[11px] font-bold text-white shadow-[0_10px_20px_-14px_rgba(212,13,22,0.95)] transition hover:bg-brand-dark active:scale-95"
          >
            View Details
            <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    </article>
  );
}
