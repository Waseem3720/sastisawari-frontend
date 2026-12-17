import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { createCollection } from "../api/collection.js";

/**
 * Customers ka shared state API se aata hai. Wallet, points, aur status ka
 * calculation server karta hai; frontend sirf request bhejta hai aur jawab dikhata hai.
 */
const col = createCollection("/admin/customers");
const getState = () => col.get();

const listeners = new Set();
const emit = () => listeners.forEach((listener) => listener());
col.subscribe(() => emit());
col.load();

/** Server ko action bhejta hai. Jawab: { customer, ... }. */
async function customerAction(id, method, endpoint, body, fallbackMessage = "") {
  try {
    const response =
      method === "PUT"
        ? await api.put(`/admin/customers/${id}${endpoint}`, body)
        : method === "DELETE"
          ? await api.delete(`/admin/customers/${id}${endpoint}`)
          : await api.post(`/admin/customers/${id}${endpoint}`, body);
    const customer = response?.customer ?? response;
    if (customer?.id) col.applyServer(id, customer);
    return {
      ok: true,
      data: response,
      customer,
      message: response?.message || fallbackMessage,
    };
  } catch (error) {
    return { ok: false, message: error.message };
  }
}

export async function fetchCustomerDetail(id) {
  const response = await api.get(`/admin/customers/${id}`);
  const customer = response?.customer ?? response;
  if (customer?.id) col.applyServer(id, customer);
  return response;
}

export function topUpWallet(id, amount) {
  const value = Number(amount);
  if (!Number.isFinite(value) || value <= 0) {
    return Promise.resolve({ ok: false, message: "Enter a valid amount." });
  }
  return customerAction(id, "POST", "/wallet/topup", { amount: value }, `Rs ${value} credited to wallet.`);
}

export async function addLoyaltyPoints(id, points) {
  const value = Math.floor(Number(points));
  if (!Number.isFinite(value) || value <= 0) {
    return { ok: false, message: "Enter a valid number of points." };
  }
  return customerAction(id, "POST", "/points/add", { points: value }, `${value} loyalty points added.`);
}

/** Points conversion rules (minimum, rate) server settings se validate karta hai. */
export async function convertPoints(id, points) {
  const value = Math.floor(Number(points));
  if (!Number.isFinite(value) || value <= 0) {
    return { ok: false, message: "Enter a valid number of points." };
  }
  const result = await customerAction(id, "POST", "/points/convert", { points: value });
  if (result.ok && result.data?.conversion) {
    const { pointsConverted, walletCreditAmount } = result.data.conversion;
    result.message = `Converted ${pointsConverted} points into Rs ${walletCreditAmount} wallet credit.`;
  }
  return result;
}

export function updateCustomer(id, patch) {
  return customerAction(id, "PUT", "", patch, "Profile updated successfully.");
}

export async function removeCustomer(id) {
  try {
    await api.delete(`/admin/customers/${id}`);
    col.forgetLocal(id);
    return { ok: true };
  } catch (error) {
    return { ok: false, message: error.message };
  }
}

export function toggleCustomerActive(id) {
  return customerAction(id, "POST", "/toggle-active");
}

export function useCustomersStore() {
  const [, setVersion] = useState(0);

  useEffect(() => {
    const listener = () => setVersion((current) => current + 1);
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, []);

  return {
    customers: getState(),
    fetchCustomerDetail,
    topUpWallet,
    addLoyaltyPoints,
    convertPoints,
    updateCustomer,
    removeCustomer,
    toggleCustomerActive,
  };
}
