import { useEffect, useState } from "react";
import { Compass, KeyRound, Map, PlugZap, Server } from "lucide-react";
import Dropdown from "../../components/Dropdown.jsx";
import {
  ConnectionStatusBadge,
  FieldLabel,
  RadioGroup,
  SaveBar,
  SettingInput,
  SettingsShell,
  useSettingsStore,
} from "../../components/SettingsUI.jsx";
import { api } from "../../api/client.js";
import { showToast } from "../../store/toastStore.js";

const STORAGE_KEY = "sasti-sawari-map-settings";

const defaults = {
  enabled: true,
  mapboxToken: "",
  hasMapboxToken: false,
  googleKey: "",
  hasGoogleKey: false,
  googleServerKey: "",
  hasGoogleServerKey: false,
  mapType: "Mapbox",
  defaultLat: "31.5204",
  defaultLng: "74.3587",
  last_test_status: null,
  last_tested_at: null,
  last_test_error: null,
};

const mapTypes = ["Mapbox", "Google Map"];

export default function MapSettings() {
  const { values, update, setValues } = useSettingsStore(STORAGE_KEY, defaults);
  const [testing, setTesting] = useState(false);

  const activeProvider = values.mapType === "Google Map" ? "Google Map" : "Mapbox";

  useEffect(() => {
    if (values.mapType && !mapTypes.includes(values.mapType)) {
      setValues((current) => ({ ...current, mapType: "Mapbox" }));
    }
  }, [setValues, values.mapType]);

  const handleSave = async () => {
    try {
      const payload = { ...values, mapType: activeProvider };
      const saved = await api.put(`/admin/settings/${encodeURIComponent(STORAGE_KEY)}`, payload);
      setValues((current) => ({
        ...current,
        ...(saved || {}),
        mapType: saved?.mapType === "Google Map" ? "Google Map" : "Mapbox",
        mapboxToken: "",
        googleKey: "",
        googleServerKey: "",
      }));
      showToast("Map settings saved securely");
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      const res = await api.post("/admin/settings/map/test", { ...values, mapType: activeProvider });
      setValues((current) => ({
        ...current,
        last_test_status: res?.last_test_status || "connected",
        last_tested_at: res?.last_tested_at || new Date().toISOString(),
        last_test_error: null,
      }));
      showToast(`Map provider (${activeProvider}) verified`);
    } catch (error) {
      setValues((current) => ({
        ...current,
        last_test_status: "failed",
        last_tested_at: new Date().toISOString(),
        last_test_error: error.message,
      }));
      showToast(error.message, "error");
    } finally {
      setTesting(false);
    }
  };

  return (
    <SettingsShell
      title="Map Settings"
      description="Select one active map provider (Mapbox by default, or Google Map). Client SDK tokens are safely served to apps while Google Server keys stay strictly on the backend."
      action={
        <button
          type="button"
          onClick={handleTest}
          disabled={testing}
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-brand px-5 text-sm font-semibold text-brand transition hover:bg-brand-soft active:scale-95 disabled:opacity-50"
        >
          <PlugZap size={16} />
          {testing ? "Testing…" : "Test Connection"}
        </button>
      }
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <FieldLabel info="Turn the live map interface on or off inside the apps and location services.">
            Enable Dynamic Map Interface
          </FieldLabel>
          <RadioGroup
            name="enabled"
            value={values.enabled !== false ? "Active" : "Inactive"}
            onChange={(choice) => update("enabled")(choice === "Active")}
            className="mt-2"
          />
        </div>
        <ConnectionStatusBadge
          status={values.last_test_status}
          testedAt={values.last_tested_at}
          errorMessage={values.last_test_error}
        />
      </div>

      <div className="space-y-5">
        <div>
          <FieldLabel info="Only one provider is active platform-wide at a time. Mapbox is default.">
            Active Map Provider
          </FieldLabel>
          <Dropdown
            value={activeProvider}
            options={mapTypes}
            onChange={update("mapType")}
            variant="filled"
            className="mt-2"
          />
        </div>

        {activeProvider === "Mapbox" ? (
          <div>
            <FieldLabel info="Mapbox public/default access token (pk.eyJ...) used for Mapbox tiles, Places Geocoding, and Driving Directions.">
              Mapbox Access Token
            </FieldLabel>
            <SettingInput
              icon={Map}
              type="password"
              value={values.mapboxToken || ""}
              onChange={update("mapboxToken")}
              placeholder={
                values.hasMapboxToken ? "Configured (hidden — leave blank to keep existing)" : "pk.eyJ..."
              }
              ariaLabel="Mapbox Access Token"
            />
          </div>
        ) : (
          <div className="space-y-5">
            <div>
              <FieldLabel info="Client-side key (restricted by app package / HTTP referrer) delivered safely to apps via /api/v1/content/map-config.">
                Google Maps Client SDK Key
              </FieldLabel>
              <SettingInput
                icon={KeyRound}
                type="password"
                value={values.googleKey || ""}
                onChange={update("googleKey")}
                placeholder={
                  values.hasGoogleKey
                    ? "Configured (hidden — leave blank to keep existing)"
                    : "Enter Google Maps client SDK key"
                }
                ariaLabel="Google Map Key"
              />
            </div>

            <div>
              <FieldLabel info="Server key used exclusively by Location Service for Geocoding & Directions. Never sent to browsers or mobile apps.">
                Google Maps Server Key (Geocoding / Directions)
              </FieldLabel>
              <SettingInput
                icon={Server}
                type="password"
                value={values.googleServerKey || ""}
                onChange={update("googleServerKey")}
                placeholder={
                  values.hasGoogleServerKey
                    ? "Configured (hidden — leave blank to keep existing)"
                    : "Enter server-side Google API key"
                }
                ariaLabel="Google Server Key"
              />
            </div>
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <FieldLabel>Default Map Center Latitude</FieldLabel>
            <SettingInput
              icon={Compass}
              value={values.defaultLat || ""}
              onChange={update("defaultLat")}
              placeholder="31.5204"
              ariaLabel="Default Map Center Latitude"
            />
          </div>
          <div>
            <FieldLabel>Default Map Center Longitude</FieldLabel>
            <SettingInput
              icon={Compass}
              value={values.defaultLng || ""}
              onChange={update("defaultLng")}
              placeholder="74.3587"
              ariaLabel="Default Map Center Longitude"
            />
          </div>
        </div>
      </div>

      <SaveBar onSave={handleSave} />
    </SettingsShell>
  );
}
