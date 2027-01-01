// A small stand-in for the browser's IndexedDB, which jsdom doesn't have. It copies what it stores, answers
// later like the real one, and can act as a full or broken device.
export function fakeDeviceStorage() {
  const saved = new Map();
  const device = { full: false, broken: false, saved, writes: 0 };
  const later = (fn) => setTimeout(fn, 0);

  const transaction = () => {
    const tx = { error: null };
    const undo = new Map(saved);
    let waiting = 0;
    const settle = () => {
      if (waiting > 0) return;
      if (tx.error) {
        saved.clear();
        undo.forEach((v, k) => saved.set(k, v));
        tx.onabort?.();
      } else tx.oncomplete?.();
    };
    const ask = (act) => {
      const request = {};
      waiting++;
      later(() => {
        if (!tx.error) request.result = act();
        request.onsuccess?.();
        waiting--;
        later(settle);
      });
      return request;
    };
    tx.objectStore = () => ({
      get: (key) => ask(() => structuredClone(saved.get(key))),
      put: (value, key) => {
        const copy = structuredClone(value);
        return ask(() => {
          if (device.full) { tx.error = new DOMException("The device is full", "QuotaExceededError"); return; }
          device.writes++;
          saved.set(key, copy);
        });
      },
      delete: (key) => ask(() => { saved.delete(key); }),
    });
    return tx;
  };

  const db = { createObjectStore() {}, close() {}, transaction };
  device.indexedDB = {
    open() {
      const request = { result: db };
      later(() => {
        if (device.broken) { request.error = new Error("Storage is not working"); request.onerror?.(); return; }
        request.onupgradeneeded?.();
        request.onsuccess?.();
      });
      return request;
    },
  };
  return device;
}
