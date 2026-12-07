import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { showToast } from "../store/toastStore.js";
import { createCollection } from "../api/collection.js";

/** Drivers ka shared state API se. Wallet, approval aur status ka calculation server par. */
const col = createCollection("/admin/drivers");
const getState = () => col.get();

const listeners = new Set();
const emit = () => listeners.forEach((listener) => listener());
col.subscribe(() => emit());
col.load();

async function driverAction(id, method, endpoint, body) {
  try {
    const path = `/admin/drivers/${id}${endpoint}`;
    const response =
      method === "PUT" ? await api.put(path, body) : await api.post(path, body);
    const driver = response?.driver ?? response;
    if (driver?.id) col.applyServer(id, driver);
    return { ok: true, message: response?.message || "" };
  } catch (error) {
    showToast(error.message, "error");
    return { ok: false, message: error.message };
  }
}

export function topUpDriverWallet(id, amount) {
  const value = Number(amount);
  if (!Number.isFinite(value) || value <= 0) {
    return Promise.resolve({ ok: false, message: "Enter a valid amount." });
  }
  return driverAction(id, "POST", "/wallet/topup", { amount: value });
}

export async function updateDriverVehicle(id, vehicle) {
  try {
    const response = await api.put(`/admin/drivers/${id}/vehicle`, vehicle);
    showToast("Driver vehicle updated");
    return { ok: true, vehicle: response };
  } catch (error) {
    showToast(error.message, "error");
    return { ok: false, message: error.message };
  }
}

/** Driver approval — pending se approved list mein jata hai (server par). */
export function setDriverVerified(id, verified, reason = "") {
  return driverAction(id, "POST", "/verify", {
    status: verified ? "approved" : "rejected",
    rejection_reason: verified ? "" : reason || "Rejected by admin",
  });
}

export function toggleDriverActive(id) {
  return driverAction(id, "POST", "/toggle-active");
}

export async function removeDriver(id) {
  try {
    await api.delete(`/admin/drivers/${id}`);
    col.forgetLocal(id);
    return { ok: true };
  } catch (error) {
    showToast(error.message, "error");
    return { ok: false, message: error.message };
  }
}

export function useDriversStore() {
  const [, setVersion] = useState(0);

  useEffect(() => {
    const listener = () => setVersion((current) => current + 1);
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, []);

  return {
    drivers: getState(),
    topUpDriverWallet,
    updateDriverVehicle,
    setDriverVerified,
    toggleDriverActive,
    removeDriver,
  };
}
