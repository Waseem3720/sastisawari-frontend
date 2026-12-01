import { useEffect, useState } from "react";

/**
 * Destructive actions se pehle confirmation (BUG-16).
 * `await confirmAction("Delete this coupon?")` -> true/false.
 */
let state = { open: false, message: "", confirmLabel: "Delete", resolve: null };
const listeners = new Set();
const emit = () => listeners.forEach((listener) => listener());

export function confirmAction(message, options = {}) {
  return new Promise((resolve) => {
    state = {
      open: true,
      message,
      confirmLabel: options.confirmLabel || "Delete",
      resolve,
    };
    emit();
  });
}

/** Shortcut: confirm karo, phir action chalao. */
export async function confirmDelete(action, message = "Delete this record? This cannot be undone.") {
  const ok = await confirmAction(message);
  if (ok) action();
  return ok;
}

export function resolveConfirm(value) {
  const { resolve } = state;
  state = { open: false, message: "", confirmLabel: "Delete", resolve: null };
  emit();
  if (resolve) resolve(value);
}

export function useConfirmDialog() {
  const [, setVersion] = useState(0);

  useEffect(() => {
    const listener = () => setVersion((current) => current + 1);
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, []);

  return state;
}
