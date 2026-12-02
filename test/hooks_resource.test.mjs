import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { createCatalogEventConnection } from '../src/api/catalogEvents.js';

const flush = () => new Promise((resolve) => setImmediate(resolve));

class FakeEventSource {
  static instances = [];
  constructor(url) { this.url = url; this.handlers = new Map(); this.closed = false; FakeEventSource.instances.push(this); }
  addEventListener(name, callback) { this.handlers.set(name, callback); }
  emit(name, data = '{}', lastEventId = '') { this.handlers.get(name)?.({ data, lastEventId }); }
  close() { this.closed = true; }
}

function fakeTarget() {
  const handlers = new Map();
  const timers = new Map();
  let nextTimer = 1;
  return {
    navigator: { onLine: true },
    handlers,
    timers,
    addEventListener(name, callback) {
      const callbacks = handlers.get(name) || new Set();
      callbacks.add(callback);
      handlers.set(name, callbacks);
    },
    removeEventListener(name, callback) {
      const callbacks = handlers.get(name);
      callbacks?.delete(callback);
      if (!callbacks?.size) handlers.delete(name);
    },
    emit(name) { for (const callback of handlers.get(name) || []) callback(); },
    setTimeout(callback, delay) {
      const id = nextTimer++;
      timers.set(id, { callback, delay });
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
  };
}

const browserWindow = fakeTarget();
const browserDocument = Object.assign(fakeTarget(), { visibilityState: 'visible' });
globalThis.__YOMART_DEPLOYMENT__ = { apiOrigin: 'https://api.example' };
globalThis.window = browserWindow;
globalThis.document = browserDocument;
globalThis.EventSource = FakeEventSource;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const { runResourceRequest, subscribeResourceInvalidations, useResource } = await import('../src/hooks.js');

function ResourceView({ load, resource, resourceKey = 'stable-key', name = 'resource' }) {
  const result = useResource(load, resourceKey, resource);
  return React.createElement('resource-view', {
    name,
    value: result.value,
    error: result.error,
    loading: result.loading,
  });
}

function view(tree, name = 'resource') {
  return tree.root.findAllByType('resource-view').find((node) => node.props.name === name);
}

test('useResource invalidates only matching topics and refreshes on resync', async () => {
  FakeEventSource.instances = [];
  let requests = 0;
  const load = async () => `result-${++requests}`;
  let tree;
  await act(async () => { tree = TestRenderer.create(React.createElement(ResourceView, { load, resource: 'products', resourceKey: 'event-invalidation-case' })); await flush(); });
  assert.equal(requests, 1);
  const source = FakeEventSource.instances[0];
  source.emit('catalog.changed', JSON.stringify({ resources: ['categories'] }), 'instance:1');
  await act(async () => { await flush(); });
  assert.equal(requests, 1);
  source.emit('catalog.changed', JSON.stringify({ resources: ['products'] }), 'instance:2');
  await act(async () => { await flush(); });
  assert.equal(requests, 2);
  source.emit('catalog.resync');
  await act(async () => { await flush(); });
  assert.equal(requests, 3);
  assert.equal(view(tree).props.value, 'result-3');
  await act(async () => tree.unmount());
  assert.equal(source.closed, true);
});

test('changing only the resource reloads with the new loader, aborts the old request, and ignores its late result', async () => {
  FakeEventSource.instances = [];
  let resolveOld;
  let resolveNew;
  let oldSignal;
  let newSignal;
  let oldCalls = 0;
  let newCalls = 0;
  const oldLoad = (signal) => {
    oldCalls += 1;
    oldSignal = signal;
    return new Promise((resolve) => { resolveOld = resolve; });
  };
  const newLoad = (signal) => {
    newCalls += 1;
    newSignal = signal;
    return new Promise((resolve) => { resolveNew = resolve; });
  };
  let tree;
  await act(async () => { tree = TestRenderer.create(React.createElement(ResourceView, { load: oldLoad, resource: 'products', resourceKey: 'same-key' })); await flush(); });
  assert.equal(oldCalls, 1);
  await act(async () => { tree.update(React.createElement(ResourceView, { load: newLoad, resource: 'categories', resourceKey: 'same-key' })); await flush(); });
  assert.equal(newCalls, 1);
  assert.equal(oldSignal.aborted, true);
  assert.equal(newSignal.aborted, false);
  resolveNew('new-category-data');
  await act(async () => { await flush(); });
  resolveOld('stale-product-data');
  await act(async () => { await flush(); });
  assert.equal(view(tree).props.value, 'new-category-data');
  assert.equal(view(tree).props.error, '');
  assert.equal(view(tree).props.loading, false);
  await act(async () => tree.unmount());
});

test('catalog data survives route-style remounts and matching events refresh without clearing the visible value', async () => {
  FakeEventSource.instances = [];
  browserWindow.handlers.clear();
  browserDocument.handlers.clear();
  browserWindow.timers.clear();
  const resourceKey = 'cache-navigation-stale-while-revalidate';
  let requests = 0;
  let finishRefresh;
  const load = () => {
    requests += 1;
    if (requests === 1) return Promise.resolve('catalog-v1');
    return new Promise((resolve) => { finishRefresh = resolve; });
  };
  let tree;
  await act(async () => { tree = TestRenderer.create(React.createElement(ResourceView, { load, resource: 'products', resourceKey })); await flush(); });
  assert.equal(view(tree).props.value, 'catalog-v1');
  await act(async () => tree.unmount());

  await act(async () => { tree = TestRenderer.create(React.createElement(ResourceView, { load, resource: 'products', resourceKey })); await flush(); });
  assert.equal(requests, 1, 'returning to a recently visited page reuses its cached API result');
  assert.equal(view(tree).props.value, 'catalog-v1');
  const source = FakeEventSource.instances.at(-1);
  source.emit('catalog.changed', JSON.stringify({ resources: ['products'] }), 'cache:refresh');
  await act(async () => { await flush(); });
  assert.equal(requests, 2);
  assert.equal(view(tree).props.value, 'catalog-v1', 'stale data stays visible while revalidation is pending');
  assert.equal(view(tree).props.loading, false);
  finishRefresh('catalog-v2');
  await act(async () => { await flush(); });
  assert.equal(view(tree).props.value, 'catalog-v2');
  await act(async () => tree.unmount());
});

test('two React subscribers share a stream; removing one preserves the other and final cleanup clears all resources', async () => {
  FakeEventSource.instances = [];
  browserWindow.handlers.clear();
  browserDocument.handlers.clear();
  browserWindow.timers.clear();
  let firstLoads = 0;
  let secondLoads = 0;
  function TwoViews({ showFirst = true }) {
    return React.createElement(React.Fragment, null,
      showFirst && React.createElement(ResourceView, { key: 'first', name: 'first', resource: 'products', resourceKey: 'shared-subscribers-case', load: async () => `first-${++firstLoads}` }),
      React.createElement(ResourceView, { key: 'second', name: 'second', resource: 'products', resourceKey: 'shared-subscribers-case', load: async () => `second-${++secondLoads}` }));
  }
  let tree;
  await act(async () => { tree = TestRenderer.create(React.createElement(TwoViews)); await flush(); });
  assert.equal(FakeEventSource.instances.length, 1);
  const source = FakeEventSource.instances[0];
  assert.equal(browserWindow.handlers.has('online'), true);
  assert.equal(browserDocument.handlers.has('visibilitychange'), true);

  await act(async () => { tree.update(React.createElement(TwoViews, { showFirst: false })); await flush(); });
  assert.equal(source.closed, false);
  const firstAfterUnmount = firstLoads;
  source.emit('catalog.changed', JSON.stringify({ resources: ['products'] }), 'instance:shared');
  await act(async () => { await flush(); });
  assert.equal(firstLoads, firstAfterUnmount);
  assert.equal(secondLoads, 1, 'the shared cache prevents a duplicate load during the invalidation');

  source.onerror();
  assert.equal(browserWindow.timers.size, 1);
  await act(async () => tree.unmount());
  assert.equal(source.closed, true);
  assert.equal(browserWindow.timers.size, 0);
  assert.equal(browserWindow.handlers.size, 0);
  assert.equal(browserDocument.handlers.size, 0);
});

test('StrictMode-style mount, cleanup, and repeated subscription cycles leave no listeners or timers', async () => {
  FakeEventSource.instances = [];
  browserWindow.handlers.clear();
  browserDocument.handlers.clear();
  browserWindow.timers.clear();
  for (let cycle = 0; cycle < 3; cycle += 1) {
    let tree;
    await act(async () => { tree = TestRenderer.create(React.createElement(React.StrictMode, null,
      React.createElement(ResourceView, { resource: 'products', resourceKey: `strict-mode-cycle-${cycle}`, load: async () => cycle }))); await flush(); });
    const active = FakeEventSource.instances.at(-1);
    active.onerror();
    assert.equal(browserWindow.timers.size, 1);
    await act(async () => tree.unmount());
    assert.equal(active.closed, true);
    assert.equal(browserWindow.timers.size, 0);
    assert.equal(browserWindow.handlers.size, 0);
    assert.equal(browserDocument.handlers.size, 0);
  }
  assert.equal(FakeEventSource.instances.length, 3);
});

test('closed EventSource callbacks cannot close or reschedule over a replacement source', () => {
  const windowRef = fakeTarget();
  const documentRef = Object.assign(fakeTarget(), { visibilityState: 'visible' });
  const connection = createCatalogEventConnection({ origin: 'https://api.example', EventSourceImpl: FakeEventSource, windowRef, documentRef });
  const changes = [];
  const dispose = connection.subscribe((resources) => changes.push(resources));
  const sourceA = FakeEventSource.instances.at(-1);
  documentRef.visibilityState = 'hidden';
  documentRef.emit('visibilitychange');
  documentRef.visibilityState = 'visible';
  documentRef.emit('visibilitychange');
  const sourceB = FakeEventSource.instances.at(-1);
  assert.notEqual(sourceA, sourceB);
  assert.equal(sourceA.closed, true);
  assert.equal(sourceB.closed, false);

  sourceA.onerror();
  sourceA.emit('catalog.resync');
  sourceA.emit('catalog.changed', JSON.stringify({ resources: ['products'] }), 'old-instance:1');
  assert.equal(sourceB.closed, false);
  assert.equal(windowRef.timers.size, 0);
  assert.deepEqual(changes, []);
  dispose();
  assert.equal(sourceB.closed, true);
});

test('resource helpers preserve matching and abort behavior', async () => {
  let callback;
  let invalidations = 0;
  const dispose = subscribeResourceInvalidations('products', (listener) => { callback = listener; return () => { callback = undefined; }; }, () => { invalidations += 1; });
  callback(['categories']);
  callback(['products']);
  callback(['*']);
  assert.equal(invalidations, 2);
  dispose();
  assert.equal(callback, undefined);

  let rejectRequest;
  const state = { values: [], errors: [], done: 0 };
  const cancel = runResourceRequest(() => new Promise((resolve, reject) => { rejectRequest = reject; }), {
    onStart() {}, onValue: (value) => state.values.push(value),
    onError: (error) => state.errors.push(error), onDone: () => { state.done += 1; },
  });
  await flush();
  cancel();
  rejectRequest(new Error('late failure'));
  await flush();
  assert.deepEqual(state, { values: [], errors: [], done: 0 });
});
