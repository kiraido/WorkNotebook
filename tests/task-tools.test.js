'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Edit = require('../src/task-edit');
const Trail = require('../src/trail');
const Flow = require('../src/flow');

const date = '2026-03-16';
const task = { text: '确认图稿', done: '', due: '', tags: ['设计'] };

test('follow-up clock tracks one uninterrupted wait and survives a backup', () => {
  const base = Edit.batch(task, 'stage', '跟进中', date, 1000);
  const edited = Edit.batch(base, 'add', ['活动'], date, 61000);
  assert.equal(Trail.elapsed(edited, 61000), '1 分钟');
  assert.equal(Trail.elapsed(Trail.fields(edited), 3601000), '1 小时');
  const done = Edit.batch(edited, 'stage', '已完成', date, 3602000);
  assert.equal(done.waitingSince, undefined);
  assert.equal(done.following, true);
  const again = Edit.batch(done, 'stage', '跟进中', date, 3603000);
  assert.equal(Trail.waitStart(again), 3603000);
  assert.equal(Trail.elapsed(again, 3602000), '');
  assert.equal(Trail.valid({ waitingSince: -1 }), false);
});

test('legacy events never infer a start from free text or the record date', () => {
  const legacy = {
    ...task,
    following: true,
    s: date,
    history: [{ type: 'progress', text: '待处理 → 跟进中', at: 1000 }],
  };
  assert.equal(Trail.elapsed(legacy), '');
  legacy.history.push({
    type: 'change',
    text: '修改任务内容，待处理 → 跟进中，标签 · 设计',
    at: 5000,
  });
  assert.equal(Trail.elapsed(legacy, 86405000), '1 天');
});

test('only a new waiting stage restarts the clock, and copies reset every branch', () => {
  const steps = Flow.parse('起草\n等待|甲\n等待|乙\n核对\n等待|丙\n发布');
  Flow.advance(steps, 0, false, 1000);
  const first = Trail.record(null, { ...task, steps, following: true }, '', 1100);
  const next = Flow.copy(steps);
  Flow.confirm(next, 1, 1, 2000);
  const partial = Trail.record(first, { ...first, steps: next }, '', 2100);
  assert.equal(Trail.waitStart(partial), 1100);
  assert.equal(Edit.batch(partial, 'stage', '已完成', date), partial);
  const third = Flow.copy(next);
  Flow.confirm(third, 1, 0, 3000);
  Flow.advance(third, 1, false, 4000);
  const last = Trail.record(partial, { ...partial, steps: third }, '', 4100);
  assert.equal(Trail.waitStart(last), 4100);
  const copy = Edit.duplicate({ ...last, id: 'old', pinned: true, repeat: {}, remind: 60 });
  assert.ok(Trail.valid(copy));
  assert.equal(Flow.inspect(copy.steps).finished, 0);
  assert.ok(copy.steps[1].before.every((w) => w.at === 0));
  assert.equal(copy.waitingSince, undefined);
  assert.ok(!copy.id && !copy.remind && !copy.repeat && !copy.pinned);
  copy.tags.push('活动');
  assert.deepEqual(last.tags, ['设计']);
  assert.equal(last.steps[1].before[0].at, 3000);
});

test('batch changes preserve unrelated fields and skip no-ops', () => {
  const due = { ...task, due: date + 'T15:00', remind: 30, order: 4, id: 'demo' };
  assert.equal(Edit.batch(due, 'add', ['设计'], date), due);
  const changed = Edit.batch(due, 'add', ['设计', '展览'], date);
  assert.deepEqual(changed.tags, ['设计', '展览']);
  assert.equal(changed.order, 4);
  assert.deepEqual(Edit.batch(changed, 'remove', ['设计'], date).tags, ['展览']);
  assert.deepEqual(Edit.batch(changed, 'clear', [], date).tags, []);
  const cleared = Edit.batch(changed, 'due', '', date);
  assert.equal(cleared.remind, undefined);
  assert.equal(cleared.order, undefined);
  assert.equal(cleared.id, 'demo');
});
