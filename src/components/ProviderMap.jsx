import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Link } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { api } from "../api/client.js";

const DEFAULT_CENTER = [31.5204, 74.3587];

let googleScriptPromise = null;
let loadedGoogleKey = null;

function loadGoogleMapsSdk(apiKey) {
  if (window.google?.maps && loadedGoogleKey === apiKey) {
    return Promise.resolve(window.google.maps);
  }
  if (googleScriptPromise && loadedGoogleKey === apiKey) {
    return googleScriptPromise;
  }
  loadedGoogleKey = apiKey;
  googleScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-ss-google-maps="1"]');
    if (existing) existing.remove();
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}`;
    script.async = true;
    script.defer = true;
    script.dataset.ssGoogleMaps = "1";
    script.onload = () => resolve(window.google.maps);
    script.onerror = () => reject(new Error("Failed to load Google Maps JavaScript SDK"));
    document.head.appendChild(script);
  });
  return googleScriptPromise;
}

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

const DRIVER_CAR_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28"><circle cx="14" cy="14" r="12" fill="#d40d16" stroke="#ffffff" stroke-width="2"/><g transform="translate(7.5 7.5) scale(0.54)" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17h14M6 17l-1-4 2-4h10l2 4-1 4"/><circle cx="8" cy="17" r="1.5"/><circle cx="16" cy="17" r="1.5"/></g></svg>`
);

const DRIVER_CAR_SELECTED_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36"><circle cx="18" cy="18" r="16.5" fill="rgba(212,13,22,0.22)" stroke="#d40d16" stroke-width="2"/><circle cx="18" cy="18" r="12" fill="#d40d16" stroke="#ffffff" stroke-width="2.2"/><g transform="translate(11.5 11.5) scale(0.54)" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17h14M6 17l-1-4 2-4h10l2 4-1 4"/><circle cx="8" cy="17" r="1.5"/><circle cx="16" cy="17" r="1.5"/></g></svg>`
);

function spreadMarkersForZoom(rawMarkers, mapZoom) {
  const safeZoom = Number.isFinite(Number(mapZoom)) ? Number(mapZoom) : 12;
  const degPerPxLng = 360 / (256 * Math.pow(2, safeZoom));
  const placed = [];

  return rawMarkers.map((item) => {
    const baseLat = Number(item.lat);
    const baseLng = Number(item.lng);
    const degPerPxLat = degPerPxLng * Math.max(0.2, Math.cos((baseLat * Math.PI) / 180));
    const minDistPx = 18;

    let displayLat = baseLat;
    let displayLng = baseLng;

    for (let step = 0; step <= 24; step += 1) {
      const collides = placed.some(([pLat, pLng]) => {
        const dLatPx = (displayLat - pLat) / degPerPxLat;
        const dLngPx = (displayLng - pLng) / degPerPxLng;
        return Math.hypot(dLatPx, dLngPx) < minDistPx;
      });
      if (!collides) break;

      const ring = 1 + Math.floor(step / 8);
      const angle = ((step % 8) * Math.PI) / 4;
      const offsetPx = 20 * ring;
      displayLat = baseLat + Math.sin(angle) * offsetPx * degPerPxLat;
      displayLng = baseLng + Math.cos(angle) * offsetPx * degPerPxLng;
    }

    placed.push([displayLat, displayLng]);
    return { ...item, displayLat, displayLng };
  });
}

function resolvePolylinePoints(line, displayByKey) {
  const rawPoints = Array.isArray(line.points)
    ? line.points
    : line.from && line.to
      ? [
          (line.fromKey && displayByKey.get(line.fromKey)) || line.from,
          (line.toKey && displayByKey.get(line.toKey)) || line.to,
        ]
      : [];

  return rawPoints
    .filter(
      (pt) =>
        Array.isArray(pt) &&
        Number.isFinite(Number(pt[0])) &&
        Number.isFinite(Number(pt[1]))
    )
    .map(([lat, lng]) => [Number(lat), Number(lng)]);
}

function buildGoogleMarkerIcon(gMaps, item) {
  if (item.kind === "driver" || (item.icon && !item.color)) {
    const isSelected = Boolean(item.selected);
    const size = isSelected ? 36 : 28;
    const half = size / 2;
    return {
      url: `data:image/svg+xml;charset=UTF-8,${isSelected ? DRIVER_CAR_SELECTED_SVG : DRIVER_CAR_SVG}`,
      scaledSize: new gMaps.Size(size, size),
      anchor: new gMaps.Point(half, half),
    };
  }
  return {
    path: gMaps.SymbolPath.CIRCLE,
    scale: item.selected ? 9.5 : 8,
    fillColor: item.color || "#16a34a",
    fillOpacity: 1,
    strokeColor: "#ffffff",
    strokeWeight: item.selected ? 3 : 2,
  };
}

const ProviderMap = forwardRef(function ProviderMap(
  {
    center = DEFAULT_CENTER,
    zoom = 12,
    interactive = true,
    scrollWheelZoom,
    markers = [],
    polylines = [],
    fitToMarkers = false,
    className = "size-full",
  },
  ref
) {
  const hostRef = useRef(null);
  const leafletRef = useRef(null);
  const leafletMarkersRef = useRef([]);
  const leafletPolylinesRef = useRef([]);
  const googleMapRef = useRef(null);
  const googleMarkersRef = useRef([]);
  const googlePolylinesRef = useRef([]);
  const lastFitSignatureRef = useRef("");
  const openPopupKeyRef = useRef(null);
  const suppressPopupCloseRef = useRef(false);
  const wheelZoomEnabled = scrollWheelZoom !== undefined ? Boolean(scrollWheelZoom) : interactive;

  const [config, setConfig] = useState(null);
  const [configError, setConfigError] = useState("");
  const [leafletMapTick, setLeafletMapTick] = useState(0);
  const [googleMapTick, setGoogleMapTick] = useState(0);

  useEffect(() => {
    let active = true;
    api
      .get("/content/map-config", { auth: false })
      .then((res) => {
        if (!active) return;
        const cfg = res?.data ?? res;
        setConfig(cfg);
      })
      .catch((err) => {
        if (active) setConfigError(err.message || "Unable to load map configuration");
      });
    return () => {
      active = false;
    };
  }, []);

  const effectiveLat = Number.isFinite(Number(config?.default_lat)) ? Number(config.default_lat) : center[0];
  const effectiveLng = Number.isFinite(Number(config?.default_lng)) ? Number(config.default_lng) : center[1];
  const activeType = config?.map_type === "Google Map" ? "Google Map" : "Mapbox";
  const isEnabled = config ? config.enabled !== false : false;
  const hasKey =
    activeType === "Google Map" ? Boolean(config?.google_map_key) : Boolean(config?.mapbox_token);

  useImperativeHandle(ref, () => ({
    flyTo(lat, lng, targetZoom = 15) {
      if (leafletRef.current) {
        leafletRef.current.flyTo([lat, lng], targetZoom, { duration: 0.6 });
      } else if (googleMapRef.current) {
        googleMapRef.current.panTo({ lat, lng });
        googleMapRef.current.setZoom(targetZoom);
      }
    },
    resetView() {
      if (leafletRef.current) {
        leafletRef.current.closePopup();
        leafletRef.current.setView([effectiveLat, effectiveLng], zoom);
      } else if (googleMapRef.current) {
        googleMapRef.current.setCenter({ lat: effectiveLat, lng: effectiveLng });
        googleMapRef.current.setZoom(zoom);
      }
    },
  }));

  useEffect(() => {
    if (!config || !isEnabled || !hasKey || !hostRef.current) return undefined;

    let cancelled = false;

    if (activeType === "Mapbox") {
      if (googleMapRef.current) googleMapRef.current = null;
      if (leafletRef.current) {
        leafletRef.current.remove();
        leafletRef.current = null;
      }

      const map = L.map(hostRef.current, {
        center: [effectiveLat, effectiveLng],
        zoom,
        zoomControl: interactive,
        attributionControl: interactive,
        scrollWheelZoom: wheelZoomEnabled,
        dragging: interactive,
      });

      lastFitSignatureRef.current = "";

      L.tileLayer(
        `https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/256/{z}/{x}/{y}@2x?access_token=${encodeURIComponent(
          config.mapbox_token
        )}`,
        {
          maxZoom: 19,
          tileSize: 256,
          attribution: "&copy; Mapbox",
        }
      ).addTo(map);

      leafletRef.current = map;
      map.whenReady(() => {
        if (!cancelled) setLeafletMapTick((count) => count + 1);
      });
      const resizeTimer = window.setTimeout(() => {
        map.invalidateSize();
      }, 100);

      return () => {
        cancelled = true;
        window.clearTimeout(resizeTimer);
        map.remove();
        leafletRef.current = null;
        leafletMarkersRef.current = [];
        leafletPolylinesRef.current = [];
      };
    }

    // Google Map mode
    if (leafletRef.current) {
      leafletRef.current.remove();
      leafletRef.current = null;
    }

    loadGoogleMapsSdk(config.google_map_key)
      .then((gMaps) => {
        if (cancelled || !hostRef.current) return;
        lastFitSignatureRef.current = "";
        googleMapRef.current = new gMaps.Map(hostRef.current, {
          center: { lat: effectiveLat, lng: effectiveLng },
          zoom,
          disableDefaultUI: !interactive,
          scrollwheel: wheelZoomEnabled,
          gestureHandling: interactive ? "auto" : "none",
        });
        setGoogleMapTick((count) => count + 1);
      })
      .catch((err) => {
        if (!cancelled) setConfigError(err.message);
      });

    return () => {
      cancelled = true;
      googleMarkersRef.current.forEach((m) => m.setMap(null));
      googleMarkersRef.current = [];
      googlePolylinesRef.current.forEach((p) => p.setMap(null));
      googlePolylinesRef.current = [];
      googleMapRef.current = null;
    };
  }, [activeType, config, effectiveLat, effectiveLng, hasKey, interactive, isEnabled, wheelZoomEnabled, zoom]);

  // Render markers cleanly on active provider
  useEffect(() => {
    const boundsSignature = markers
      .map((m) => `${Number(m.lat).toFixed(5)},${Number(m.lng).toFixed(5)}`)
      .sort()
      .join("|");

    if (activeType === "Mapbox" && leafletRef.current) {
      const map = leafletRef.current;

      if (fitToMarkers && boundsSignature !== lastFitSignatureRef.current) {
        lastFitSignatureRef.current = boundsSignature;
        if (markers.length >= 2) {
          map.fitBounds(
            L.latLngBounds(markers.map((m) => [m.lat, m.lng])),
            { padding: [36, 36], maxZoom: 14 }
          );
        } else if (markers.length === 1) {
          map.setView([markers[0].lat, markers[0].lng], Math.max(zoom, 13));
        } else {
          map.setView([effectiveLat, effectiveLng], zoom);
        }
      }

      const drawLeafletMarkers = () => {
        suppressPopupCloseRef.current = true;
        leafletPolylinesRef.current.forEach((p) => p.remove());
        leafletPolylinesRef.current = [];
        leafletMarkersRef.current.forEach((m) => m.remove());
        leafletMarkersRef.current = [];
        suppressPopupCloseRef.current = false;

        const spread = spreadMarkersForZoom(markers, map.getZoom());
        const displayByKey = new Map();
        spread.forEach((item) => {
          if (item.markerKey) {
            displayByKey.set(item.markerKey, [item.displayLat, item.displayLng]);
          }
        });

        polylines.forEach((line) => {
          const validPoints = resolvePolylinePoints(line, displayByKey);
          if (validPoints.length < 2) return;

          const dashed = line.dashed !== false;
          const polyline = L.polyline(validPoints, {
            color: line.color || "#2563eb",
            weight: Number.isFinite(Number(line.weight)) ? Number(line.weight) : 2.5,
            opacity: Number.isFinite(Number(line.opacity)) ? Number(line.opacity) : 0.72,
            dashArray: dashed ? (typeof line.dashArray === "string" ? line.dashArray : "6 6") : undefined,
            interactive: false,
          }).addTo(map);
          leafletPolylinesRef.current.push(polyline);
        });

        spread.forEach((item) => {
          const marker = item.icon
            ? L.marker([item.displayLat, item.displayLng], {
                icon: item.icon,
                zIndexOffset: item.selected ? 1000 : 0,
              }).addTo(map)
            : L.circleMarker([item.displayLat, item.displayLng], {
                radius: item.selected ? 8.5 : 7,
                color: "#ffffff",
                weight: item.selected ? 3 : 2,
                fillColor: item.color || "#16a34a",
                fillOpacity: 1,
              }).addTo(map);

          if (item.popupHtml) {
            marker.bindPopup(item.popupHtml, {
              maxWidth: 270,
              minWidth: 215,
              closeButton: true,
              autoPanPadding: [24, 24],
            });
            marker.on("popupclose", () => {
              if (!suppressPopupCloseRef.current && item.popupKey && openPopupKeyRef.current === item.popupKey) {
                openPopupKeyRef.current = null;
              }
            });
          } else if (item.tooltipHtml) {
            marker.bindTooltip(item.tooltipHtml, { direction: "top", offset: [0, -8], opacity: 0.95 });
          } else if (item.title) {
            marker.bindTooltip(escapeHtml(item.title), { direction: "top", offset: [0, -8] });
          }

          if (interactive || typeof item.onClick === "function" || item.popupKey) {
            marker.on("click", () => {
              if (item.popupKey) openPopupKeyRef.current = item.popupKey;
              if (typeof item.onClick === "function") item.onClick(item);
              if (interactive && !item.popupHtml) map.flyTo([item.lat, item.lng], 15, { duration: 0.6 });
            });
          }

          if (item.popupHtml && item.popupKey && openPopupKeyRef.current === item.popupKey) {
            marker.openPopup();
          }
          leafletMarkersRef.current.push(marker);
        });
      };

      drawLeafletMarkers();
      map.on("zoomend", drawLeafletMarkers);
      return () => {
        map.off("zoomend", drawLeafletMarkers);
      };
    } else if (activeType === "Google Map" && googleMapRef.current && window.google?.maps) {
      const gMaps = window.google.maps;
      const gMap = googleMapRef.current;

      if (fitToMarkers && boundsSignature !== lastFitSignatureRef.current) {
        lastFitSignatureRef.current = boundsSignature;
        if (markers.length >= 2) {
          const bounds = new gMaps.LatLngBounds();
          markers.forEach((m) => bounds.extend({ lat: m.lat, lng: m.lng }));
          gMap.fitBounds(bounds, 36);
          gMaps.event.addListenerOnce(gMap, "bounds_changed", () => {
            if (gMap.getZoom() > 14) gMap.setZoom(14);
          });
        } else if (markers.length === 1) {
          gMap.setCenter({ lat: markers[0].lat, lng: markers[0].lng });
          gMap.setZoom(Math.max(zoom, 13));
        } else {
          gMap.setCenter({ lat: effectiveLat, lng: effectiveLng });
          gMap.setZoom(zoom);
        }
      }

      const info = new gMaps.InfoWindow();
      const closeListener = info.addListener("closeclick", () => {
        openPopupKeyRef.current = null;
      });

      const drawGoogleMarkers = () => {
        googlePolylinesRef.current.forEach((p) => p.setMap(null));
        googlePolylinesRef.current = [];
        googleMarkersRef.current.forEach((m) => m.setMap(null));
        googleMarkersRef.current = [];

        const spread = spreadMarkersForZoom(markers, gMap.getZoom());
        const displayByKey = new Map();
        spread.forEach((item) => {
          if (item.markerKey) {
            displayByKey.set(item.markerKey, [item.displayLat, item.displayLng]);
          }
        });

        polylines.forEach((line) => {
          const validPoints = resolvePolylinePoints(line, displayByKey);
          if (validPoints.length < 2) return;

          const color = line.color || "#2563eb";
          const weight = Number.isFinite(Number(line.weight)) ? Number(line.weight) : 2.5;
          const opacity = Number.isFinite(Number(line.opacity)) ? Number(line.opacity) : 0.72;
          const dashed = line.dashed !== false;

          const polyline = new gMaps.Polyline({
            path: validPoints.map(([lat, lng]) => ({ lat, lng })),
            map: gMap,
            clickable: false,
            strokeColor: color,
            strokeOpacity: dashed ? 0 : opacity,
            strokeWeight: weight,
            zIndex: 1,
            icons: dashed
              ? [
                  {
                    icon: {
                      path: "M 0,-1 0,1",
                      strokeColor: color,
                      strokeOpacity: opacity,
                      strokeWeight: weight,
                      scale: 2.5,
                    },
                    offset: "0",
                    repeat: "12px",
                  },
                ]
              : undefined,
          });
          googlePolylinesRef.current.push(polyline);
        });

        spread.forEach((item) => {
          const marker = new gMaps.Marker({
            position: { lat: item.displayLat, lng: item.displayLng },
            map: gMap,
            title: item.title || "",
            icon: buildGoogleMarkerIcon(gMaps, item),
            zIndex: item.selected ? 1000 : undefined,
          });
          const html = item.popupHtml || item.tooltipHtml || (item.title ? escapeHtml(item.title) : "");
          if (html || typeof item.onClick === "function" || item.popupKey) {
            marker.addListener("click", () => {
              if (item.popupKey) openPopupKeyRef.current = item.popupKey;
              if (typeof item.onClick === "function") item.onClick(item);
              if (html) {
                info.setContent(html);
                info.open({ anchor: marker, map: gMap });
              }
              if (interactive && !item.popupHtml) gMap.panTo({ lat: item.lat, lng: item.lng });
            });
          }
          if (item.popupHtml && item.popupKey && openPopupKeyRef.current === item.popupKey) {
            info.setContent(item.popupHtml);
            info.open({ anchor: marker, map: gMap });
          }
          googleMarkersRef.current.push(marker);
        });
      };

      drawGoogleMarkers();
      const zoomListener = gMap.addListener("zoom_changed", drawGoogleMarkers);
      return () => {
        gMaps.event.removeListener(closeListener);
        gMaps.event.removeListener(zoomListener);
      };
    }
  }, [activeType, effectiveLat, effectiveLng, fitToMarkers, googleMapTick, interactive, leafletMapTick, markers, polylines, zoom]);

  if (config && (!isEnabled || !hasKey)) {
    return (
      <div className={`flex flex-col items-center justify-center gap-2 bg-input px-4 text-center ${className}`}>
        <p className="text-sm font-bold text-ink">
          {!isEnabled ? "Map Provider is disabled" : `${activeType} key/token is not configured`}
        </p>
        <p className="max-w-sm text-xs text-ink-muted">
          Configure {activeType === "Google Map" ? "Google Maps Client SDK Key" : "Mapbox Access Token"} in Map Settings to render map tiles.
        </p>
        <Link
          to="/settings/map"
          className="mt-1 rounded-xl bg-brand px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-dark"
        >
          Open Map Settings
        </Link>
      </div>
    );
  }

  if (configError) {
    return (
      <div className={`flex items-center justify-center bg-input px-4 text-center text-xs font-semibold text-red-text ${className}`}>
        {configError}
      </div>
    );
  }

  return <div ref={hostRef} className={className} />;
});

export default ProviderMap;
