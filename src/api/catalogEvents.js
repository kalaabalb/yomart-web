const resources = new Set(['categories', 'subCategories', 'brands', 'products', 'posters', 'stories', 'collections', 'store-settings', 'retailer-contacts', 'support-content']);

export function catalogEventMatchesResource(changed, resource) {
  return Array.isArray(changed) && typeof resource === 'string' && (changed.includes('*') || changed.includes(resource));
}

export function catalogResourceForKey(key) {
  const normalized = String(key);
  if (normalized.startsWith('home-')) return normalized.slice(5);
  if (normalized === 'catalog-categories') return 'categories';
  return 'products';
}

export function createCatalogEventConnection({ origin, EventSourceImpl, windowRef, documentRef }) {
  const listeners = new Set();
  let source = null;
  let retryTimer = null;
  let failures = 0;
  let lastEventId = '';

  const notify = (changed) => listeners.forEach((listener) => listener(changed));
  const open = () => {
    if (!listeners.size || source || retryTimer !== null || documentRef.visibilityState === 'hidden' || !windowRef.navigator.onLine) return;
    const eventSource = new EventSourceImpl(`${origin.replace(/\/$/, '')}/events/catalog`);
    source = eventSource;
    eventSource.onopen = () => {
      if (source === eventSource) failures = 0;
    };
    eventSource.onerror = () => {
      // A queued callback from a source closed during a visibility/online
      // transition must not close or reschedule the replacement connection.
      if (source !== eventSource) return;
      eventSource.close();
      source = null;
      failures += 1;
      const delay = Math.min(60_000, 2_000 * (2 ** Math.min(failures - 1, 5)));
      retryTimer = windowRef.setTimeout(() => { retryTimer = null; open(); }, delay);
    };
    eventSource.addEventListener('catalog.resync', () => {
      if (source === eventSource) notify(['*']);
    });
    eventSource.addEventListener('catalog.changed', (event) => {
      if (source !== eventSource) return;
      try {
        if (event.lastEventId && event.lastEventId === lastEventId) return;
        const changed = JSON.parse(event.data)?.resources;
        if (Array.isArray(changed) && changed.length && changed.every((resource) => resources.has(resource))) {
          lastEventId = event.lastEventId || '';
          notify(changed);
        }
      } catch { /* Invalid event data is ignored; API fetches remain authoritative. */ }
    });
  };
  const close = () => {
    const activeSource = source;
    source = null;
    activeSource?.close();
    if (retryTimer !== null) windowRef.clearTimeout(retryTimer);
    retryTimer = null;
  };
  const onVisibility = () => documentRef.visibilityState === 'hidden' ? close() : open();
  // Retries continue with a maximum 60-second interval while subscribed. A
  // new stream begins with catalog.resync, so it also refreshes after reconnect.
  // The retry timer and stream stop when the final listener unsubscribes.
  // Rely on resync instead of issuing an eager duplicate refresh here.
  const onOnline = () => { failures = 0; close(); open(); };

  return {
    subscribe(listener) {
      listeners.add(listener);
      if (listeners.size === 1) {
        documentRef.addEventListener('visibilitychange', onVisibility);
        windowRef.addEventListener('online', onOnline);
      }
      open();
      return () => {
        listeners.delete(listener);
        if (!listeners.size) {
          close();
          documentRef.removeEventListener('visibilitychange', onVisibility);
          windowRef.removeEventListener('online', onOnline);
        }
      };
    },
  };
}

let sharedConnection;
export function subscribeCatalogChanges(listener, origin) {
  if (!sharedConnection && origin && typeof window !== 'undefined' && typeof EventSource !== 'undefined') {
    sharedConnection = createCatalogEventConnection({ origin, EventSourceImpl: EventSource, windowRef: window, documentRef: document });
  }
  return sharedConnection?.subscribe(listener) || (() => {});
}
