'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Order = require('../src/task-order');

function index(data) {
  return Object.entries(data).flatMap(([s, day]) =>
    day.items.map((item, i) => ({ ...item, s, i }))).sort(Order.compare);
}

test('filtered moves preserve hidden and completed slots and undo restores sparse ranks', () => {
  const data = {
    '2026-01-01': { items: [{ text: 'A', order: 3 }, { text: 'hidden', order: 9 }] },
    '2026-01-02': { items: [{ text: 'done', done: '2026-01-02' }, { text: 'B' }] },
  };
  const before = structuredClone(data);
  const tasks = index(data);
  const movement = Order.movement(tasks, tasks[3], (x) => x.text !== 'hidden');
  assert.equal(movement.count, 2);
  const move = movement.plan(0);
  move.apply(data);
  assert.deepEqual(index(data).map((x) => x.text), ['B', 'hidden', 'done', 'A']);
  move.undo(data);
  assert.deepEqual(data, before);
});

test('pin and due take precedence over manual order and restrict targets', () => {
  const tasks = index({ day: { items: [
    { due: '', order: 0 }, { due: '2026-02-01T12:00' }, { due: '', pinned: true },
    { due: '', order: 4 }, { due: '', order: 2 },
  ] } });
  assert.deepEqual(tasks.map((x) => x.i), [2, 1, 0, 4, 3]);
  const movement = Order.movement(tasks, tasks[2], () => true);
  for (const other of tasks.slice(0, 2)) assert.equal(movement.position(other), -1);
  for (const to of [-1, 0, 3, 1.5]) assert.equal(movement.plan(to), null);
  assert.equal(Order.movement(tasks, tasks[2], (x) => x.i !== 0).plan(0), null);
});
