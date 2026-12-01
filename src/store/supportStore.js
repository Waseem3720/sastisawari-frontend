import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { showToast } from "../store/toastStore.js";
import { createCollection } from "../api/collection.js";

/** Support tickets ka shared state API se. */
const col = createCollection("/admin/support/tickets");
const getState = () => col.get();

const listeners = new Set();
const emit = () => listeners.forEach((listener) => listener());
col.subscribe(() => emit());
col.load();

/** Status sirf aage barh sakta hai — Completed se Pending par wapas nahi (BUG-23). */
const STATUS_RANK = { Pending: 0, Active: 1, Rejected: 2, Approved: 2, Completed: 3 };

async function ticketAction(id, method, endpoint, body) {
  try {
    const path = `/admin/support/tickets/${id}${endpoint}`;
    const response =
      method === "DELETE"
        ? await api.delete(path)
        : method === "PUT"
          ? await api.put(path, body)
          : await api.post(path, body);
    const ticket = response?.ticket ?? response;
    if (method === "DELETE") {
      col.forgetLocal(id);
    } else if (ticket?.id) {
      col.applyServer(id, ticket);
    }
    return { ok: true };
  } catch (error) {
    showToast(error.message, "error");
    return { ok: false, message: error.message };
  }
}

/** Ticket accept karte waqt agent ki identity server par save hoti hai (BUG-24). */
export function acceptTicket(id, agent = {}) {
  return ticketAction(id, "POST", "/accept", {
    name: agent.name || "",
    email: agent.email || "",
    phone: agent.phone || "",
  });
}

export function setTicketStatus(id, status) {
  const ticket = getState().find((item) => item.id === id);
  if (!ticket) return false;

  const currentRank = STATUS_RANK[ticket.status] ?? 0;
  const nextRank = STATUS_RANK[status] ?? 0;
  if (nextRank < currentRank) return false;

  ticketAction(id, "PUT", "/status", { status });
  return true;
}

export function removeTicket(id) {
  return ticketAction(id, "DELETE", "");
}

export function sendMessage(id, text) {
  const value = text.trim();
  if (!value) return Promise.resolve({ ok: false });
  return ticketAction(id, "POST", "/messages", { text: value });
}

export function useSupportStore() {
  const [, setVersion] = useState(0);

  useEffect(() => {
    const listener = () => setVersion((current) => current + 1);
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, []);

  return { tickets: getState(), acceptTicket, setTicketStatus, removeTicket, sendMessage };
}
