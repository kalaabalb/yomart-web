import { useCallback, useEffect, useState } from 'react';
import { catalogEventMatchesResource, catalogResourceForKey, subscribeCatalogChanges } from './api/catalogEvents.js';

const apiOrigin = typeof __YOMART_DEPLOYMENT__ === 'undefined' ? '' : __YOMART_DEPLOYMENT__.apiOrigin;
const RESOURCE_CACHE_TTL = 60_000;
const RESOURCE_CACHE_LIMIT = 80;
const resourceCache = new Map();

function cacheIdFor(resource, key) {
  return `${resource}\u0000${key}`;
}

function cacheEntry(resource, key) {
  return resourceCache.get(cacheIdFor(resource, key));
}

function storeCacheEntry(cacheId, entry) {
  resourceCache.delete(cacheId);
  resourceCache.set(cacheId, entry);
  while (resourceCache.size > RESOURCE_CACHE_LIMIT) {
    const oldestEvictable = [...resourceCache].find(([, candidate]) => !candidate.request);
    if (!oldestEvictable) break;
    resourceCache.delete(oldestEvictable[0]);
  }
}

function markResourceStale(resource) {
  for (const entry of resourceCache.values()) {
    if (entry.resource === resource) entry.stale = true;
  }
}

function subscribeCachedRequest(resource, key, load, callbacks) {
  const cacheId = cacheIdFor(resource, key);
  let entry = resourceCache.get(cacheId);
  if (!entry?.request) {
    const controller = new AbortController();
    const request = { controller, subscribers: new Set(), settled: false };
    entry = { resource, value: entry?.value, stale: true, updatedAt: entry?.updatedAt || 0, request };
    storeCacheEntry(cacheId, entry);
    Promise.resolve()
      .then(() => load(controller.signal))
      .then((value) => {
        if (controller.signal.aborted || resourceCache.get(cacheId)?.request !== request) return;
        request.settled = true;
        storeCacheEntry(cacheId, { resource, value, stale: false, updatedAt: Date.now() });
        request.subscribers.forEach((subscriber) => {
          if (subscriber.active) { subscriber.onValue(value); subscriber.onDone(); }
        });
      })
      .catch((failure) => {
        if (controller.signal.aborted || resourceCache.get(cacheId)?.request !== request) return;
        request.settled = true;
        const latest = resourceCache.get(cacheId);
        if (latest) { latest.stale = true; delete latest.request; }
        request.subscribers.forEach((subscriber) => {
          if (subscriber.active) {
            if (failure.name !== 'AbortError') subscriber.onError(failure.message || 'Could not load this information.');
            subscriber.onDone();
          }
        });
      });
  }

  const request = entry.request;
  const subscriber = { ...callbacks, active: true };
  callbacks.onStart(entry.value);
  request.subscribers.add(subscriber);
  return () => {
    subscriber.active = false;
    request.subscribers.delete(subscriber);
    if (!request.subscribers.size && !request.settled) {
      request.controller.abort();
      const current = resourceCache.get(cacheId);
      if (current?.request === request) {
        delete current.request;
        current.stale = true;
      }
    }
  };
}

export function subscribeResourceInvalidations(resource, subscribe, invalidate) {
  return subscribe((changed) => {
    if (catalogEventMatchesResource(changed, resource)) invalidate();
  });
}

export function runResourceRequest(load, { onStart, onValue, onError, onDone }) {
  const controller = new AbortController();
  onStart();
  Promise.resolve()
    .then(() => load(controller.signal))
    .then((result) => {
      if (!controller.signal.aborted) onValue(result);
    })
    .catch((failure) => {
      if (!controller.signal.aborted && failure.name !== 'AbortError') {
        onError(failure.message || 'Could not load this information.');
      }
    })
    .finally(() => {
      if (!controller.signal.aborted) onDone();
    });
  return () => controller.abort();
}

export function useResource(load, key = '', resource = catalogResourceForKey(key)) {
  const cacheId = cacheIdFor(resource, key);
  const initialEntry = cacheEntry(resource, key);
  const [state, setState] = useState(() => ({
    cacheId,
    value: initialEntry?.value ?? null,
    error: '',
    loading: initialEntry === undefined,
  }));
  const [revision, setRevision] = useState(0);

  useEffect(() => subscribeResourceInvalidations(
    resource,
    (listener) => subscribeCatalogChanges(listener, apiOrigin),
    () => {
      markResourceStale(resource);
      setRevision((current) => current + 1);
    },
  ), [resource]);

  useEffect(() => {
    const cached = cacheEntry(resource, key);
    if (cached && !cached.stale && Date.now() - cached.updatedAt < RESOURCE_CACHE_TTL) {
      setState({ cacheId, value: cached.value, error: '', loading: false });
      return undefined;
    }

    return subscribeCachedRequest(resource, key, load, {
      onStart: (staleValue) => setState((current) => ({
        cacheId,
        value: current.cacheId === cacheId ? current.value : staleValue ?? null,
        error: '',
        loading: staleValue === undefined,
      })),
      onValue: (value) => setState({ cacheId, value, error: '', loading: false }),
      onError: (error) => {
        const current = cacheEntry(resource, key);
        if (current) current.stale = true;
        setState((previous) => ({
          cacheId,
          value: previous.cacheId === cacheId ? previous.value : current?.value ?? null,
          error,
          loading: false,
        }));
      },
      onDone: () => setState((current) => current.cacheId === cacheId ? { ...current, loading: false } : current),
    });
  }, [cacheId, key, resource, revision]);

  const retry = useCallback(() => {
    const cached = cacheEntry(resource, key);
    if (cached) cached.stale = true;
    setRevision((current) => current + 1);
  }, [key, resource]);
  const matchingState = state.cacheId === cacheId ? state : {
    cacheId,
    value: initialEntry?.value ?? null,
    error: '',
    loading: initialEntry === undefined,
  };
  return { value: matchingState.value, error: matchingState.error, loading: matchingState.loading, retry };
}

/** Fades [data-reveal] elements in as they scroll into view. Content stays visible without JS or IntersectionObserver. */
export function useRevealOnScroll(routeKey) {
  useEffect(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return undefined;
    const root = document.documentElement;
    root.classList.add('js-reveal');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    const seen = new WeakSet();
    const scan = () => document.querySelectorAll('[data-reveal]:not(.is-in)').forEach((element) => {
      if (seen.has(element)) return;
      seen.add(element);
      observer.observe(element);
    });
    scan();
    const mutations = new MutationObserver(scan);
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => { observer.disconnect(); mutations.disconnect(); };
  }, [routeKey]);
}
