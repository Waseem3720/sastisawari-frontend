import { useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import L from "leaflet";
import { ArrowRight, MapPin, Radio } from "lucide-react";
import { useRemoteList } from "../api/collection.js";
import { useRemoteSettings } from "../api/settings.js";
import { formatRs } from "../utils/format.js";
import ProviderMap from "./ProviderMap.jsx";

const DEFAULT_CENTER = [31.5204, 74.3587];
const REFRESH_MS = 20000;
const PICKUP_COLOR = "#1d4ed8";
const DROPOFF_COLOR = "#16a34a";
const DRIVER_COLOR = "#d40d16";

const carIcon = L.divIcon({
  className: "",
  iconSize: [26, 26],
  iconAnchor: [13, 13],
  html: `<span style="display:grid;place-items:center;width:26px;height:26px;border-radius:999px;background:${DRIVER_COLOR};border:2px solid #ffffff;box-shadow:0 3px 8px rgba(0,0,0,.25)">
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M5 17h14M6 17l-1-4 2-4h10l2 4-1 4"/><circle cx="8" cy="17" r="1.5"/><circle cx="16" cy="17" r="1.5"/>
    </svg>
  </span>`,
});

const LEGEND = [
  { label: "Pickup", tone: PICKUP_COLOR },
  { label: "Drop-off", tone: DROPOFF_COLOR },
  { label: "Driver", tone: DRIVER_COLOR },
];

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

const safeAvatarUrl = (url) => {
  const str = String(url || "").trim();
  return /^https?:\/\//i.test(str) ? escapeHtml(str) : "";
};

const initials = (name) =>
  String(name || "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "D";

const validCoords = (lat, lng) =>
  lat !== null &&
  lat !== undefined &&
  lng !== null &&
  lng !== undefined &&
  Number.isFinite(Number(lat)) &&
  Number.isFinite(Number(lng));

const formatRideStatus = (status) =>
  status ? String(status).replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "Active";

function buildDriverPopupHtml(ride) {
  const driverName = escapeHtml(ride.driver?.full_name || "Driver");
  const rating = ride.driver?.rating_avg != null ? escapeHtml(ride.driver.rating_avg) : "—";
  const vehicleParts = [ride.vehicle?.brand_name, ride.vehicle?.model_name].filter(Boolean).join(" ");
  const vehicleLabel = escapeHtml(vehicleParts || ride.vehicle?.vehicle_type_title || "—");
  const plate = ride.vehicle?.license_plate ? ` · ${escapeHtml(ride.vehicle.license_plate)}` : "";
  const statusLabel = escapeHtml(formatRideStatus(ride.status));
  const orderId = escapeHtml(ride.order_id || "");
  const fare = ride.fare !== undefined && ride.fare !== null ? escapeHtml(formatRs(ride.fare)) : "";
  const passengerName = ride.passenger?.full_name ? escapeHtml(ride.passenger.full_name) : "";
  const pickupAddr = ride.pickup?.address ? escapeHtml(ride.pickup.address) : "";
  const dropoffAddr = ride.dropoff?.address ? escapeHtml(ride.dropoff.address) : "";
  const avatarSrc = safeAvatarUrl(ride.driver?.avatar_url);

  const avatarHtml = avatarSrc
    ? `<img src="${avatarSrc}" alt="${driverName}" style="width:34px;height:34px;border-radius:999px;object-fit:cover;flex:none;border:1px solid #e5e7eb;" />`
    : `<span style="display:grid;place-items:center;width:34px;height:34px;border-radius:999px;background:#fee2e2;color:#b91c1c;font-weight:700;font-size:11px;flex:none;">${escapeHtml(
        initials(ride.driver?.full_name || "Driver")
      )}</span>`;

  return `
    <div style="min-width:205px;max-width:250px;font-family:inherit;color:#111827;line-height:1.35;">
      <div style="display:flex;align-items:center;gap:8px;">
        ${avatarHtml}
        <div style="min-width:0;flex:1;">
          <div style="font-size:12.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${driverName}</div>
          <div style="font-size:11px;font-weight:700;color:#d97706;">★ ${rating}</div>
        </div>
        <span style="font-size:10px;font-weight:700;color:${DRIVER_COLOR};background:#fee2e2;padding:2px 7px;border-radius:999px;white-space:nowrap;">${statusLabel}</span>
      </div>
      <div style="margin-top:7px;padding-top:6px;border-top:1px solid #e5e7eb;font-size:11px;color:#374151;font-weight:600;">
        ${vehicleLabel}${plate}
      </div>
      <div style="margin-top:4px;display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:10.5px;">
        <span style="font-weight:700;color:#6b7280;text-transform:uppercase;">Ride #${orderId}</span>
        ${fare ? `<span style="font-weight:700;color:#111827;">${fare}</span>` : ""}
      </div>
      ${passengerName ? `<div style="margin-top:3px;font-size:10.5px;color:#4b5563;">Passenger: ${passengerName}</div>` : ""}
      ${
        pickupAddr || dropoffAddr
          ? `<div style="margin-top:6px;padding-top:6px;border-top:1px solid #e5e7eb;font-size:10.5px;color:#4b5563;display:grid;gap:4px;">
              ${
                pickupAddr
                  ? `<div style="display:flex;align-items:flex-start;gap:6px;"><span style="width:7px;height:7px;border-radius:999px;background:${PICKUP_COLOR};margin-top:4px;flex:none;"></span><span>${pickupAddr}</span></div>`
                  : ""
              }
              ${
                dropoffAddr
                  ? `<div style="display:flex;align-items:flex-start;gap:6px;"><span style="width:7px;height:7px;border-radius:999px;background:${DROPOFF_COLOR};margin-top:4px;flex:none;"></span><span>${dropoffAddr}</span></div>`
                  : ""
              }
            </div>`
          : ""
      }
    </div>
  `;
}

export default function LiveRideMap() {
  const [ongoingRides, , meta] = useRemoteList("/admin/dashboard/ongoing-rides");
  const { values: mapSettings } = useRemoteSettings("sasti-sawari-map-settings", {
    defaultLat: String(DEFAULT_CENTER[0]),
    defaultLng: String(DEFAULT_CENTER[1]),
  });

  const reload = meta.reload;
  useEffect(() => {
    const timer = window.setInterval(() => reload(), REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [reload]);

  const center = useMemo(() => {
    const lat = Number(mapSettings?.defaultLat);
    const lng = Number(mapSettings?.defaultLng);
    return Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : DEFAULT_CENTER;
  }, [mapSettings?.defaultLat, mapSettings?.defaultLng]);

  const rides = useMemo(
    () => (Array.isArray(ongoingRides) ? ongoingRides : []),
    [ongoingRides]
  );

  const { markers, polylines } = useMemo(() => {
    const markerList = [];
    const polylineList = [];

    rides.forEach((ride) => {
      const pickup = ride.pickup || {};
      const dropoff = ride.dropoff || {};
      const location = ride.location || {};
      const hasPickup = validCoords(pickup.latitude, pickup.longitude);
      const hasDropoff = validCoords(dropoff.latitude, dropoff.longitude);
      const pickupKey = `pickup-${ride.id}`;
      const dropoffKey = `dropoff-${ride.id}`;

      if (hasPickup) {
        markerList.push({
          kind: "pickup",
          markerKey: pickupKey,
          lat: Number(pickup.latitude),
          lng: Number(pickup.longitude),
          color: PICKUP_COLOR,
          title: `Pickup (#${ride.order_id || ""}): ${pickup.address || "—"}`,
        });
      }
      if (hasDropoff) {
        markerList.push({
          kind: "dropoff",
          markerKey: dropoffKey,
          lat: Number(dropoff.latitude),
          lng: Number(dropoff.longitude),
          color: DROPOFF_COLOR,
          title: `Drop-off (#${ride.order_id || ""}): ${dropoff.address || "—"}`,
        });
      }
      if (hasPickup && hasDropoff) {
        polylineList.push({
          id: `route-${ride.id}`,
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
      if (validCoords(location.latitude, location.longitude)) {
        markerList.push({
          kind: "driver",
          popupKey: `ride-${ride.id}`,
          lat: Number(location.latitude),
          lng: Number(location.longitude),
          title: `${ride.driver?.full_name || "Driver"} · Ride #${ride.order_id || ""}`,
          icon: carIcon,
          popupHtml: buildDriverPopupHtml(ride),
        });
      }
    });
    return { markers: markerList, polylines: polylineList };
  }, [rides]);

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
          {rides.length} Live {rides.length === 1 ? "Ride" : "Rides"}
          <Radio size={13} className="text-brand" />
        </span>
      </div>

      <div className="relative z-10 mt-4 flex-1 overflow-hidden rounded-[18px] ring-1 ring-line">
        <ProviderMap
          center={center}
          zoom={12}
          interactive
          scrollWheelZoom={false}
          markers={markers}
          polylines={polylines}
          fitToMarkers
          className="z-0 h-[320px] w-full bg-line-soft"
        />

        {meta.loaded && rides.length === 0 && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center p-4">
            <p className="rounded-xl bg-surface/95 px-4 py-2 text-[12px] font-semibold text-ink-soft shadow ring-1 ring-black/5">
              No ongoing rides right now.
            </p>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-2 bottom-2 flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-full bg-surface/95 px-2.5 py-1.5 text-[10px] font-semibold text-ink-soft shadow ring-1 ring-black/5">
            {LEGEND.map((item) => (
              <span key={item.label} className="inline-flex items-center gap-1">
                <span className="size-1.5 rounded-full" style={{ background: item.tone }} />
                {item.label}
              </span>
            ))}
          </div>

          <Link
            to="/drivers/online"
            className="pointer-events-auto inline-flex flex-none items-center gap-1.5 rounded-full bg-brand px-3 py-1.5 text-[11px] font-bold text-white shadow-[0_10px_20px_-14px_rgba(212,13,22,0.95)] transition hover:bg-brand-dark active:scale-95"
          >
            View Details
            <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    </article>
  );
}
