import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogEventMatchesResource, catalogResourceForKey, createCatalogEventConnection } from '../src/api/catalogEvents.js';

test('a catalog event refetches only matching resources, while resync refreshes all active data', () => {
  assert.equal(catalogEventMatchesResource(['products'], 'products'), true);
  assert.equal(catalogEventMatchesResource(['products'], 'categories'), false);
  assert.equal(catalogEventMatchesResource(['*'], 'collections'), true);
  assert.equal(catalogResourceForKey('home-products'), 'products');
  assert.equal(catalogResourceForKey('home-categories'), 'categories');
  assert.equal(catalogResourceForKey('catalog-categories'), 'categories');
  assert.equal(catalogResourceForKey('search|category|false'), 'products');
});

class FakeEventSource {
  static instances = [];
  constructor(url) { this.url = url; this.handlers = new Map(); this.closed = false; FakeEventSource.instances.push(this); }
  addEventListener(name, listener) { this.handlers.set(name, listener); }
  emit(name, data = '{}', lastEventId = '') { this.handlers.get(name)?.({ data, lastEventId }); }
  close() { this.closed = true; }
}

function fakeTarget() {
  const handlers = new Map();
  return { navigator: { onLine: true }, addEventListener: (name, fn) => handlers.set(name, fn), removeEventListener: (name) => handlers.delete(name), emit: (name) => handlers.get(name)?.() };
}

test('catalog SSE refetches on resync and allowlisted invalidations, ignoring malformed or private topics', () => {
  FakeEventSource.instances = [];
  const windowRef = fakeTarget();
  const documentRef = { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} };
  const connection = createCatalogEventConnection({ origin: 'https://api.example', EventSourceImpl: FakeEventSource, windowRef, documentRef });
  const changes = [];
  const dispose = connection.subscribe((resources) => changes.push(resources));
  const source = FakeEventSource.instances[0];
  assert.equal(source.url, 'https://api.example/events/catalog');
  source.emit('catalog.resync');
  source.emit('catalog.changed', JSON.stringify({ resources: ['products'] }), 'instance:1');
  source.emit('catalog.changed', JSON.stringify({ resources: ['products'] }), 'instance:1');
  source.emit('catalog.changed', JSON.stringify({ resources: ['orders'] }));
  source.emit('catalog.changed', 'not-json');
  assert.deepEqual(changes, [['*'], ['products']]);
  dispose();
  assert.equal(source.closed, true);
});

test('connection pauses while hidden, resumes on visibility and cleans up after the last subscriber', () => {
  FakeEventSource.instances = [];
  const windowRef = fakeTarget();
  const documentHandlers = new Map();
  const documentRef = { visibilityState: 'visible', addEventListener: (name, fn) => documentHandlers.set(name, fn), removeEventListener: (name) => documentHandlers.delete(name) };
  const connection = createCatalogEventConnection({ origin: 'https://api.example/', EventSourceImpl: FakeEventSource, windowRef, documentRef });
  const dispose = connection.subscribe(() => {});
  const first = FakeEventSource.instances[0];
  documentRef.visibilityState = 'hidden'; documentHandlers.get('visibilitychange')();
  assert.equal(first.closed, true);
  documentRef.visibilityState = 'visible'; documentHandlers.get('visibilitychange')();
  assert.equal(FakeEventSource.instances.length, 2);
  dispose();
  assert.equal(FakeEventSource.instances[1].closed, true);
  assert.equal(documentHandlers.size, 0);
});

test('transport errors reconnect with bounded delay and offline resume triggers a fresh resync', () => {
  FakeEventSource.instances = [];
  const timers = [];
  const windowRef = fakeTarget();
  windowRef.setTimeout = (callback, delay) => { timers.push({ callback, delay }); return timers.length; };
  windowRef.clearTimeout = (id) => { if (timers[id - 1]) timers[id - 1].cancelled = true; };
  const documentRef = { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} };
  let changes = 0;
  const dispose = createCatalogEventConnection({ origin: 'https://api.example', EventSourceImpl: FakeEventSource, windowRef, documentRef }).subscribe(() => changes++);
  const first = FakeEventSource.instances[0];
  first.onerror();
  assert.equal(first.closed, true);
  assert.equal(timers[0].delay, 2000);
  timers[0].callback();
  assert.equal(FakeEventSource.instances.length, 2);
  FakeEventSource.instances[1].emit('catalog.resync');
  assert.equal(changes, 1);
  dispose();
});
