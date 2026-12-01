import { useEffect, useState } from "react";
import { api } from "./client.js";

/**
 * Settings ka endpoint: GET/PUT /settings/:key
 * `defaults` sirf shape ke liye hain (values khali); asli values API se aati hain.
 */
/** App Settings ka key (points rules isi se aate hain). */
export const APP_SETTINGS_KEY = "sasti-sawari-app-settings";

export function settingsPath(key) {
  return `/admin/settings/${encodeURIComponent(key)}`;
}

export async function loadSettings(key, defaults) {
  const remote = await api.get(settingsPath(key));
  return { ...defaults, ...(remote || {}) };
}

export async function saveSettings(key, values) {
  return api.put(settingsPath(key), values);
}

/** Read-only settings (jaise points conversion ya map center) API se. */
export function useRemoteSettings(key, defaults) {
  const [values, setValues] = useState(defaults);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    loadSettings(key, defaults)
      .then((data) => alive && setValues(data))
      .catch(() => {})
      .finally(() => alive && setLoaded(true));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { values, loaded };
}
