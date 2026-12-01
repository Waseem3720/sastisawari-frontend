import { useEffect, useState } from "react";
import { api } from "../api/client.js";

/**
 * Settings pages ke list rows backend ke generic settings API se load/save karta hai.
 * GET/PUT /admin/settings/:key  ->  { rows: [...] }
 */
export function useRemoteRows(key, initial = []) {
  const [rows, setRows] = useState(initial);

  useEffect(() => {
    let alive = true;
    api
      .get(`/admin/settings/${encodeURIComponent(key)}`)
      .then((data) => {
        if (!alive) return;
        // Backend generic settings value ko alag-alag shape mein bhej sakta hai.
        const payload = data && typeof data === "object" && "value" in data ? data.value : data;
        const next = Array.isArray(payload) ? payload : payload?.rows;
        if (Array.isArray(next)) setRows(next);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [key]);

  const save = (next) => {
    api.put(`/admin/settings/${encodeURIComponent(key)}`, { rows: next }).catch(() => {});
  };

  return { rows, setRows, save };
}
