import { useEffect, useState } from "react";

const MAX_TOASTS = 4;

let toasts = [];
let counter = 0;

const listeners = new Set();
const emit = () => listeners.forEach((listener) => listener());

export function dismissToast(id) {
  toasts = toasts.filter((toast) => toast.id !== id);
  emit();
}

export function showToast(message, type = "success") {
  const id = ++counter;
  /* stack ko 4 tak mehdood rakho (BUG-30) */
  toasts = [...toasts, { id, message, type }].slice(-MAX_TOASTS);
  emit();

  window.setTimeout(() => {
    toasts = toasts.filter((toast) => toast.id !== id);
    emit();
  }, 3200);
}

export function useToasts() {
  const [, setVersion] = useState(0);

  useEffect(() => {
    const listener = () => setVersion((current) => current + 1);
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, []);

  return toasts;
}
