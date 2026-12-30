import L from "leaflet";

export function normalizeVehicleCategory(vehicleType) {
  const raw = String(vehicleType || "").trim().toLowerCase();
  if (!raw) return "car";
  if (/(bike|moto|scooter|cycle|2_wheeler|two_wheeler)/.test(raw)) return "bike";
  if (/(rikshaw|rickshaw|auto|tuk|3_wheeler|three_wheeler)/.test(raw)) return "rickshaw";
  if (/(truck|freight|cargo|loader|pickup_truck|mini_truck|mazda|shehzore)/.test(raw)) return "truck";
  if (/(suv|van|hiace|minivan|xl|7_seater|coach)/.test(raw)) return "suv";
  return "car";
}

function getVehicleBodyMarkup(category, accentColor) {
  if (category === "bike") {
    return `
      <ellipse cx="22" cy="23.5" rx="7.5" ry="12.5" fill="rgba(15,23,42,0.18)"/>
      <rect x="20.2" y="7.5" width="3.6" height="6.5" rx="1.8" fill="#1e293b"/>
      <rect x="20" y="29" width="4" height="6.8" rx="1.8" fill="#1e293b"/>
      <path d="M13.5 14.5 C17 13 27 13 30.5 14.5" stroke="#334155" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      <circle cx="13" cy="14.5" r="1.4" fill="#0f172a"/>
      <circle cx="31" cy="14.5" r="1.4" fill="#0f172a"/>
      <rect x="19" y="10.8" width="6" height="3.2" rx="1.4" fill="#fef08a" stroke="#cbd5e1" stroke-width="0.6"/>
      <path d="M18.2 15.5 C18.2 13.8 25.8 13.8 25.8 15.5 L25 22 C24.6 24.5 24.2 30 22 30 C19.8 30 19.4 24.5 19 22 Z" fill="#ffffff" stroke="#1e293b" stroke-width="1.1"/>
      <path d="M19.5 16.4 Q22 15.4 24.5 16.4 L24.1 20.3 Q22 21 19.9 20.3 Z" fill="${accentColor}"/>
      <rect x="20.1" y="21.2" width="3.8" height="7" rx="1.6" fill="#1e293b"/>
      <rect x="20.6" y="30.2" width="2.8" height="1.3" rx="0.6" fill="#ef4444"/>
    `;
  }

  if (category === "rickshaw") {
    return `
      <ellipse cx="22" cy="23.5" rx="9.5" ry="12.5" fill="rgba(15,23,42,0.18)"/>
      <rect x="20.3" y="7.5" width="3.4" height="5" rx="1.5" fill="#1e293b"/>
      <rect x="12.8" y="26.5" width="2.8" height="6.2" rx="1.2" fill="#1e293b"/>
      <rect x="28.4" y="26.5" width="2.8" height="6.2" rx="1.2" fill="#1e293b"/>
      <path d="M16.5 12.8 L27.5 12.8" stroke="#334155" stroke-width="2" stroke-linecap="round"/>
      <path d="M22 9.5 C26.8 9.5 29.4 13.8 29.4 20 L29 31.2 C29 33.2 27.4 34.4 25.2 34.4 L18.8 34.4 C16.6 34.4 15 33.2 15 31.2 L14.6 20 C14.6 13.8 17.2 9.5 22 9.5 Z" fill="#ffffff" stroke="#1e293b" stroke-width="1.1"/>
      <path d="M16.4 16.5 C18 13.5 26 13.5 27.6 16.5 L27.4 29.8 C27.4 31.3 26.2 32.3 24.6 32.3 L19.4 32.3 C17.8 32.3 16.6 31.3 16.6 29.8 Z" fill="#ecfdf5" stroke="${accentColor}" stroke-width="1.4"/>
      <path d="M17.5 16.2 Q22 14.3 26.5 16.2 L25.6 19.2 Q22 18.2 18.4 19.2 Z" fill="#1e293b"/>
      <circle cx="22" cy="10.8" r="1.4" fill="#fef08a"/>
    `;
  }

  if (category === "truck") {
    return `
      <ellipse cx="22" cy="23.2" rx="10" ry="14" fill="rgba(15,23,42,0.18)"/>
      <rect x="12.2" y="12.5" width="2.5" height="2" rx="0.8" fill="#475569"/>
      <rect x="29.3" y="12.5" width="2.5" height="2" rx="0.8" fill="#475569"/>
      <rect x="14.2" y="7.5" width="15.6" height="10.5" rx="3.2" fill="#ffffff" stroke="#1e293b" stroke-width="1.1"/>
      <path d="M16 11.2 Q22 9.8 28 11.2 L27.3 14.8 Q22 14 16.7 14.8 Z" fill="#1e293b"/>
      <rect x="13.8" y="18.6" width="16.4" height="16.8" rx="2.4" fill="#f8fafc" stroke="#1e293b" stroke-width="1.1"/>
      <rect x="15.6" y="20.4" width="12.8" height="13.2" rx="1.4" fill="#e2e8f0" stroke="${accentColor}" stroke-width="1.1"/>
      <line x1="17.5" y1="24" x2="26.5" y2="24" stroke="#94a3b8" stroke-width="1" stroke-linecap="round"/>
      <line x1="17.5" y1="27.2" x2="26.5" y2="27.2" stroke="#94a3b8" stroke-width="1" stroke-linecap="round"/>
      <line x1="17.5" y1="30.4" x2="26.5" y2="30.4" stroke="#94a3b8" stroke-width="1" stroke-linecap="round"/>
      <rect x="15.6" y="7.8" width="3" height="1.2" rx="0.5" fill="#fef08a"/>
      <rect x="25.4" y="7.8" width="3" height="1.2" rx="0.5" fill="#fef08a"/>
    `;
  }

  const isSuv = category === "suv";
  const roofBottomY = isSuv ? 30.8 : 28.5;
  return `
    <ellipse cx="22" cy="23.4" rx="9.8" ry="13.8" fill="rgba(15,23,42,0.18)"/>
    <path d="M13 15.2 L14.8 14.4 M31 15.2 L29.2 14.4" stroke="#334155" stroke-width="2" stroke-linecap="round"/>
    <rect x="14.2" y="7.5" width="15.6" height="29" rx="5.5" fill="#ffffff" stroke="#1e293b" stroke-width="1.15"/>
    <path d="M16.2 14.2 Q22 12.1 27.8 14.2 L26.9 18.6 Q22 17.6 17.1 18.6 Z" fill="#1e293b"/>
    <path d="M17.2 19.2 L26.8 19.2 L26.3 ${roofBottomY} L17.7 ${roofBottomY} Z" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="0.9"/>
    <path d="M17.3 ${roofBottomY + 0.8} Q22 ${roofBottomY + 1.6} 26.7 ${roofBottomY + 0.8} L27.3 ${roofBottomY + 3.8} Q22 ${roofBottomY + 4.7} 16.7 ${roofBottomY + 3.8} Z" fill="#334155"/>
    <rect x="16" y="8.4" width="3.2" height="1.4" rx="0.7" fill="#fef08a"/>
    <rect x="24.8" y="8.4" width="3.2" height="1.4" rx="0.7" fill="#fef08a"/>
    <rect x="16.2" y="34.6" width="2.8" height="1.2" rx="0.6" fill="#ef4444"/>
    <rect x="25" y="34.6" width="2.8" height="1.2" rx="0.6" fill="#ef4444"/>
  `;
}

export function buildVehicleSvg({
  vehicleType = "car",
  status = "available",
  heading = 0,
  selected = false,
  size = 40,
} = {}) {
  const category = normalizeVehicleCategory(vehicleType);
  const isOnRide = status === "on_ride";
  const accentColor = isOnRide ? "#d40d16" : "#16a34a";
  const safeHeading = Number.isFinite(Number(heading)) ? Number(heading) : 0;
  const ringMarkup = selected
    ? `<circle cx="22" cy="22" r="20.5" fill="rgba(212,13,22,0.14)" stroke="${accentColor}" stroke-width="2"/>`
    : `<circle cx="22" cy="22" r="19.5" fill="rgba(255,255,255,0.72)" stroke="${accentColor}" stroke-width="1.5"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 44 44" style="display:block;width:${size}px;height:${size}px;">
    ${ringMarkup}
    <g transform="rotate(${safeHeading} 22 22)">
      ${getVehicleBodyMarkup(category, accentColor)}
    </g>
    <circle cx="34.5" cy="9.5" r="4.2" fill="${accentColor}" stroke="#ffffff" stroke-width="1.6"/>
  </svg>`;
}

export function createLeafletVehicleIcon({
  vehicleType = "car",
  status = "available",
  heading = 0,
  selected = false,
  size = 40,
} = {}) {
  const half = size / 2;
  return L.divIcon({
    className: "ss-vehicle-marker",
    iconSize: [size, size],
    iconAnchor: [half, half],
    html: buildVehicleSvg({ vehicleType, status, heading, selected, size }),
  });
}

export function createGoogleVehicleIcon(
  gMaps,
  { vehicleType = "car", status = "available", heading = 0, selected = false, size = 40 } = {}
) {
  const effectiveSize = selected ? Math.round(size * 1.12) : size;
  const half = effectiveSize / 2;
  const svg = encodeURIComponent(
    buildVehicleSvg({ vehicleType, status, heading, selected, size: effectiveSize })
  );
  return {
    url: `data:image/svg+xml;charset=UTF-8,${svg}`,
    scaledSize: new gMaps.Size(effectiveSize, effectiveSize),
    anchor: new gMaps.Point(half, half),
  };
}
