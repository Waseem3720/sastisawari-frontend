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

const ProviderMap = forwardRef(function ProviderMap(
  {
    center = DEFAULT_CENTER,
    zoom = 12,
    interactive = true,
    markers = [],
    className = "size-full",
  },
  ref
) {
  const hostRef = useRef(null);
  const leafletRef = useRef(null);
  const leafletMarkersRef = useRef([]);
  const googleMapRef = useRef(null);
  const googleMarkersRef = useRef([]);

  const [config, setConfig] = useState(null);
  const [configError, setConfigError] = useState("");

  useEffect(() => {
    let active = true;
    api
      .get("/content/map-config")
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
        scrollWheelZoom: interactive,
        dragging: interactive,
      });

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

      return () => {
        map.remove();
        leafletRef.current = null;
        leafletMarkersRef.current = [];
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
        googleMapRef.current = new gMaps.Map(hostRef.current, {
          center: { lat: effectiveLat, lng: effectiveLng },
          zoom,
          disableDefaultUI: !interactive,
          gestureHandling: interactive ? "auto" : "none",
        });
      })
      .catch((err) => {
        if (!cancelled) setConfigError(err.message);
      });

    return () => {
      cancelled = true;
      googleMarkersRef.current.forEach((m) => m.setMap(null));
      googleMarkersRef.current = [];
      googleMapRef.current = null;
    };
  }, [activeType, config, effectiveLat, effectiveLng, hasKey, interactive, isEnabled, zoom]);

  // Render markers cleanly on active provider
  useEffect(() => {
    if (activeType === "Mapbox" && leafletRef.current) {
      const map = leafletRef.current;
      leafletMarkersRef.current.forEach((m) => m.remove());
      leafletMarkersRef.current = [];

      markers.forEach((item) => {
        const marker = item.icon
          ? L.marker([item.lat, item.lng], { icon: item.icon }).addTo(map)
          : L.circleMarker([item.lat, item.lng], {
              radius: 7,
              color: "#ffffff",
              weight: 2,
              fillColor: item.color || "#16a34a",
              fillOpacity: 1,
            }).addTo(map);

        if (item.tooltipHtml) {
          marker.bindTooltip(item.tooltipHtml, { direction: "top", offset: [0, -8], opacity: 0.95 });
        } else if (item.title) {
          marker.bindTooltip(escapeHtml(item.title), { direction: "top", offset: [0, -8] });
        }
        if (interactive) {
          marker.on("click", () => map.flyTo([item.lat, item.lng], 15, { duration: 0.6 }));
        }
        leafletMarkersRef.current.push(marker);
      });
    } else if (activeType === "Google Map" && googleMapRef.current && window.google?.maps) {
      const gMaps = window.google.maps;
      const gMap = googleMapRef.current;
      googleMarkersRef.current.forEach((m) => m.setMap(null));
      googleMarkersRef.current = [];

      const info = new gMaps.InfoWindow();
      markers.forEach((item) => {
        const marker = new gMaps.Marker({
          position: { lat: item.lat, lng: item.lng },
          map: gMap,
          title: item.title || "",
        });
        if (item.tooltipHtml || item.title) {
          marker.addListener("click", () => {
            info.setContent(item.tooltipHtml || escapeHtml(item.title));
            info.open({ anchor: marker, map: gMap });
            if (interactive) gMap.panTo({ lat: item.lat, lng: item.lng });
          });
        }
        googleMarkersRef.current.push(marker);
      });
    }
  }, [activeType, interactive, markers]);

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
