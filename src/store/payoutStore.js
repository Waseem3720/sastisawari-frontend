import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { showToast } from "../store/toastStore.js";
import { createCollection } from "../api/collection.js";

/** Payout requests ka shared state API se. */
const col = createCollection("/admin/payout-requests");
const getState = () => col.get();

const listeners = new Set();
const emit = () => listeners.forEach((listener) => listener());
col.subscribe(() => emit());
col.load();

/** Payout request approve/reject — server par status badalta hai. */
export async function setPayoutStatus(id, status) {
  try {
    const saved = await api.put(`/admin/payout-requests/${id}/status`, { status });
    if (saved?.id) col.applyServer(id, saved);
    return { ok: true };
  } catch (error) {
    showToast(error.message, "error");
    return { ok: false, message: error.message };
  }
}

export function usePayoutStore() {
  const [, setVersion] = useState(0);

  useEffect(() => {
    const listener = () => setVersion((current) => current + 1);
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, []);

  return { requests: getState(), setPayoutStatus };
}
