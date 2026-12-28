'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Edit = require('../src/task-edit');

const task = {
  text: '回访', due: '2026-03-16T10:00', done: '', order: 0, remind: 0,
  history: [{ at: 1, type: 'created', text: '创建任务' }],
};
test('rescheduling and a full edit record the same change exactly once', () => {
  const before = structuredClone(task);
  const due = '2026-03-17T10:00';
  const quick = Edit.reschedule(task, due, 2);
  const full = Edit.finish(task, { text: task.text, done: '', due, remind: 0 }, '', 2);
  assert.deepEqual(quick, full);
  assert.equal('order' in quick, false);
  assert.equal(quick.remind, 0);
  assert.equal(quick.history.length, 2);
  assert.match(quick.history[1].text, /截止时间/);
  assert.deepEqual(task, before);
});
test('clearing the deadline removes the reminder and rank in one event', () => {
  const next = Edit.reschedule(task, '', 2);
  assert.equal('remind' in next, false);
  assert.equal('order' in next, false);
  assert.equal(next.history.length, 2);
  assert.match(next.history[1].text, /无期限.*关闭提醒/);
});
test('unchanged deadline preserves rank and permits explicit removal of a reminder', () => {
  assert.deepEqual(Edit.reschedule(task, task.due), task);
  const next = Edit.finish(task, { text: task.text, due: task.due, done: '' }, ' 回电 ', 3);
  assert.equal(next.order, 0);
  assert.equal('remind' in next, false);
  assert.deepEqual(next.history.at(-1), { at: 3, type: 'progress', text: '回电' });
});
