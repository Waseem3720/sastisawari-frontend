import { useEffect, useMemo, useSyncExternalStore } from "react";
import { api } from "./client.js";
import { showToast } from "../store/toastStore.js";

/**
 * Remote collection: ek resource (jaise /banners) ki list.
 * - Load: GET {path}
 * - Change: set/commit par list ka diff nikaal kar API calls hoti hain
 *     naya item  -> POST {path}
 *     badla item -> PUT {path}/{id}
 *     hataya item -> DELETE {path}/{id}
 * - Koi local/fake data nahi: list sirf API ke jawab se bhari jati hai.
 */

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function createCollection(path) {
  let items = [];
  let snapshot = [];
  let status = { loading: false, error: "", loaded: false };
  let queue = Promise.resolve();
  const listeners = new Set();
  const emit = () => listeners.forEach((listener) => listener());

  const setItemsRaw = (next) => {
    items = next;
    emit();
  };

  async function load() {
    status = { ...status, loading: true, error: "" };
    emit();
    try {
      const data = await api.get(path);
      items = Array.isArray(data) ? data : [];
      snapshot = items;
      status = { loading: false, error: "", loaded: true };
    } catch (error) {
      status = { loading: false, error: error.message, loaded: true };
    }
    emit();
  }

  /** Snapshot (server ki maani hui list) aur current items ka diff API calls mein badalta hai. */
  async function sync() {
    const current = items;
    const nextIds = new Set(current.map((item) => item.id));
    const prevById = new Map(snapshot.map((item) => [item.id, item]));
    const ops = [];

    snapshot.forEach((item) => {
      if (!nextIds.has(item.id)) ops.push(() => api.delete(`${path}/${item.id}`));
    });

    current.forEach((item) => {
      const old = prevById.get(item.id);
      if (!old) {
        ops.push(async () => {
          const saved = await api.post(path, item);
          if (saved && saved.id !== item.id) {
            setItemsRaw(items.map((x) => (x.id === item.id ? { ...x, ...saved } : x)));
          }
        });
      } else if (!same(old, item)) {
        ops.push(async () => {
          const saved = await api.put(`${path}/${item.id}`, item);
          if (saved) setItemsRaw(items.map((x) => (x.id === item.id ? { ...x, ...saved } : x)));
        });
      }
    });

    try {
      for (const op of ops) await op();
      snapshot = items;
    } catch (error) {
      showToast(error.message, "error");
      await load();
    }
  }

  function commit(next) {
    setItemsRaw(next);
    queue = queue.then(sync).catch(() => {});
  }

  return {
    get: () => items,
    getStatus: () => status,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    load,
    commit,
    /** Server ka jawab (ek item) local list mein daal dein, bina dobara sync ke. */
    applyServer: (id, item) => {
      items = items.map((x) => (x.id === id ? { ...x, ...item } : x));
      snapshot = snapshot.map((x) => (x.id === id ? { ...x, ...item } : x));
      emit();
    },
    /** Server se hata diya gaya item local list se bhi hatayein. */
    forgetLocal: (id) => {
      items = items.filter((x) => x.id !== id);
      snapshot = snapshot.filter((x) => x.id !== id);
      emit();
    },
    set: (updater) => commit(typeof updater === "function" ? updater(items) : updater),
  };
}

/** Component ke liye: [items, setItems, { loading, error, loaded, reload }] */
export function useRemoteList(path) {
  const collection = useMemo(() => createCollection(path), [path]);
  const items = useSyncExternalStore(collection.subscribe, collection.get, collection.get);
  const status = useSyncExternalStore(collection.subscribe, collection.getStatus, collection.getStatus);

  useEffect(() => {
    if (!status.loaded && !status.loading) collection.load();
  }, [collection, status.loaded, status.loading]);

  return [items, collection.set, { ...status, reload: collection.load }];
}

/** Module-level collection ke items component mein reactive rakhne ke liye. */
export function useCollectionItems(collection) {
  return useSyncExternalStore(collection.subscribe, collection.get, collection.get);
}
