import { useEffect, useState } from "react";
import { ADMIN_AUTH_STORAGE_KEY, ADMIN_PROFILE_STORAGE_KEY } from "../config/auth.js";
import { api, setToken } from "../api/client.js";

const readSession = () => {
  try {
    return sessionStorage.getItem(ADMIN_AUTH_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
};

const readStoredProfile = () => {
  try {
    const raw = sessionStorage.getItem(ADMIN_PROFILE_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return { firstName: "", lastName: "", email: "", phone: "", avatar: "" };
};

let profile = readStoredProfile();
let loggedIn = readSession();

const listeners = new Set();
const emit = () => listeners.forEach((listener) => listener());

function persistAdminSession(data, fallbackEmail = "") {
  setToken(data.token);
  const fullName = data.employee?.full_name || "";
  const [firstName, ...rest] = fullName.split(" ");
  profile = {
    firstName: firstName || "",
    lastName: rest.join(" "),
    email: data.employee?.email || fallbackEmail,
    phone: "",
    avatar: "",
  };
  loggedIn = true;
  try {
    sessionStorage.setItem(ADMIN_AUTH_STORAGE_KEY, "1");
    sessionStorage.setItem(ADMIN_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    /* ignore */
  }
  emit();
}

export async function login(email, passwordInput) {
  try {
    const data = await api.post("/admin/auth/login", {
      email: email.trim().toLowerCase(),
      password: passwordInput,
    });
    if (!data || !data.token) return false;
    persistAdminSession(data, email.trim().toLowerCase());
    return true;
  } catch {
    return false;
  }
}

export function logout() {
  loggedIn = false;
  profile = { firstName: "", lastName: "", email: "", phone: "", avatar: "" };
  setToken("");
  try {
    sessionStorage.removeItem(ADMIN_AUTH_STORAGE_KEY);
    sessionStorage.removeItem(ADMIN_PROFILE_STORAGE_KEY);
  } catch {
    /* ignore */
  }
  emit();
}

export function updateAdminProfile(values) {
  profile = { ...profile, ...values };
  try {
    sessionStorage.setItem(ADMIN_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    /* ignore */
  }
  emit();
  api.put("/admin/auth/profile", values).catch(() => {});
}

export async function changeAdminPassword(currentPassword, nextPassword) {
  if (!nextPassword || nextPassword.length < 8) {
    return { ok: false, error: "New password must be at least 8 characters." };
  }

  try {
    await api.post("/admin/auth/change-password", { currentPassword, nextPassword });
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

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
