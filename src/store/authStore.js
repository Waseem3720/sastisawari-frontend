import { useEffect, useState } from "react";
import { ADMIN_EMAIL, ADMIN_PASSWORD } from "../config/auth.js";
import { api, setToken } from "../api/client.js";

/**
 * Admin login ka state. Session sessionStorage mein rehta hai (tab band hone par khatam).
 * Profile aur password sirf memory mein hain; backend lagne par API se aayenge.
 */
const SESSION_KEY = "sasti-sawari-admin-session";

const readSession = () => {
  try {
    return sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
};

let profile = { firstName: "", lastName: "", email: ADMIN_EMAIL, phone: "", avatar: "" };
let password = ADMIN_PASSWORD;
let loggedIn = readSession();

const listeners = new Set();
const emit = () => listeners.forEach((listener) => listener());

export async function login(email, passwordInput) {
  try {
    const data = await api.post("/admin/auth/login", {
      email: email.trim().toLowerCase(),
      password: passwordInput,
    });
    if (!data || !data.token) return false;

    setToken(data.token);
    const fullName = data.employee?.full_name || "";
    const [firstName, ...rest] = fullName.split(" ");
    profile = {
      firstName: firstName || "",
      lastName: rest.join(" "),
      email: data.employee?.email || email.trim().toLowerCase(),
      phone: "",
      avatar: "",
    };
    loggedIn = true;
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      /* ignore */
    }
    emit();
    return true;
  } catch {
    return false;
  }
}

export function logout() {
  loggedIn = false;
  setToken("");
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
  emit();
}

export function updateAdminProfile(values) {
  profile = { ...profile, ...values };
  emit();
  // Backend par bhi save karo (fire-and-forget; UI local state se turant update hota hai).
  api.put("/admin/auth/profile", values).catch(() => {});
}

export async function changeAdminPassword(currentPassword, nextPassword) {
  if (!nextPassword || nextPassword.length < 8) {
    return { ok: false, error: "New password must be at least 8 characters." };
  }

  try {
    await api.post("/admin/auth/change-password", { currentPassword, nextPassword });
    password = nextPassword;
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

/** Logged-in admin ki identity (support ticket accept karne ke liye). */
export function getAdminIdentity() {
  return {
    name: `${profile.firstName} ${profile.lastName}`.trim() || "Admin",
    email: profile.email,
    phone: profile.phone,
  };
}

export function useAuthStore() {
  const [, setVersion] = useState(0);

  useEffect(() => {
    const listener = () => setVersion((current) => current + 1);
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, []);

  return {
    isAuthenticated: loggedIn,
    profile,
    login,
    logout,
    updateAdminProfile,
    changeAdminPassword,
  };
}
