'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Flow = require('../src/flow');
const Trail = require('../src/trail');
const Schedule = require('../src/schedule');
const example = '提交申请\n等待｜项目组｜审批通过\n领取设备';
const day = '2026-03-16';

test('waiting belongs on the arrow and blocks the next action until confirmed', () => {
  const steps = Flow.parse(example);
  assert.equal(steps.length, 2);
  assert.equal(Flow.advance(steps, 1, true), false);
  assert.equal(Flow.advance(steps, 0, false, 10), true);
  assert.equal(Flow.advance(steps, 1, false), false);
  const task = {};
  Flow.apply(task, steps, day);
  assert.equal(Trail.stage(task), '跟进中');
  assert.equal(Flow.advance(steps, 1, true, 20), true);
  assert.equal(Flow.status(steps), '待处理');
  assert.equal(Flow.inspect(task.steps).wait.person, '项目组');
  const next = {};
  Flow.apply(next, steps, day);
  Trail.record(task, next);
  assert.match(Trail.searchText(next), /已确认 项目组 · 审批通过/);
  assert.equal(Flow.advance(steps, 1, false, 30), true);
  Flow.apply(next, steps, day);
  assert.equal(next.done, day);
  assert.equal(Trail.valid(next), true);
  for (const expected of ['待处理', '跟进中', '待处理']) {
    assert.equal(Flow.reopen(steps), true);
    assert.equal(Flow.status(steps), expected);
  }
  assert.equal(Flow.reopen(steps), false);
});
test('plain actions need no confirmation and older tasks have no steps', () => {
  assert.ok(Trail.valid({ done: '' }));
  const steps = Flow.parse('填写表格\r\n提交表格');
  Flow.advance(steps, 0, false);
  assert.equal(Flow.inspect(steps).wait, null);
  assert.ok(Flow.advance(steps, 1, false));
  assert.equal(Flow.status(steps), '已完成');
});
test('reject broken links, skipped actions and inconsistent backup states', () => {
  for (const text of [
    '等待|小组|回复\n提交',
    '提交\n等待|小组|回复',
    '提交\n等待||\n归档',
    '提交\n等待|甲\n等待||\n归档',
  ])
    assert.throws(() => Flow.parse(text));
  const steps = Flow.parse(example);
  assert.equal(Trail.valid({ steps, done: day }), false);
  assert.equal(Trail.valid({ steps, following: true }), false);
  steps[1].at = 42;
  assert.equal(Flow.valid(steps), false);
  steps[0].at = 32;
  assert.equal(Flow.valid(steps), false);
});
test('a recurrence keeps the diagram but starts with a fresh first action', () => {
  const steps = Flow.parse(example);
  Flow.advance(steps, 0, false);
  Flow.advance(steps, 1, true);
  const task = { text: '领取设备', steps, repeat: Schedule.makeRule('daily', '', day, day) };
  const data = { [day]: { work: '', items: [task] } };
  assert.equal(
    Schedule.generate(data, new Date(2026, 2, 17, 12), () => 'next'),
    1,
  );
  const fresh = data['2026-03-17'].items[0];
  assert.deepEqual(fresh.steps, Flow.parse(example));
  assert.ok(task.steps[1].before.at);
  assert.ok(Trail.valid(fresh));
});

const parallel = '分发初稿\n等待｜设计组｜核对插图\n等待｜编辑组｜核对文字\n送印';
test('all parallel confirmations are required, in either order', () => {
  for (const first of [0, 1]) {
    const steps = Flow.parse(parallel);
    assert.ok(Flow.valid(steps));
    assert.equal(Flow.confirm(steps, 1, first), false);
    Flow.advance(steps, 0, false, 10);
    assert.equal(Flow.advance(steps, 1, true), false);
    assert.ok(Flow.confirm(steps, 1, first, 20));
    assert.equal(Flow.confirm(steps, 1, first, 21), false);
    assert.equal(Flow.advance(steps, 1, false), false);
    const partial = {};
    Flow.apply(partial, steps, day);
    assert.equal(partial.following, true);
    assert.ok(Trail.valid(partial));
    assert.match(Flow.hint(steps), /1\/2/);
    assert.equal(Trail.valid({ ...partial, following: false }), false);
    assert.ok(Flow.confirm(steps, 1, 1 - first, 30));
    assert.equal(Flow.status(steps), '待处理');
    assert.equal(partial.steps[1].before[1 - first].at, 0);
    assert.ok(Flow.reopen(steps));
    assert.deepEqual(steps, partial.steps);
    assert.ok(Flow.unconfirm(steps, 1, first));
    assert.ok(Flow.reopen(steps));
    assert.deepEqual(steps, Flow.parse(parallel));
  }
});
test('cannot skip a branch in a backup or carry confirmations into a recurrence', () => {
  const steps = Flow.parse(parallel);
  const branch = steps[1].before[1];
  branch.at = 10;
  assert.equal(Flow.valid(steps), false);
  steps[0].at = 5;
  assert.ok(Flow.valid(steps));
  steps[1].at = 20;
  assert.equal(Flow.valid(steps), false);
  steps[1].at = 0;
  const old = {};
  Flow.apply(old, steps, day);
  Flow.confirm(steps, 1, 0, 21);
  assert.ok(Flow.advance(steps, 1, false, 22));
  assert.equal(Flow.unconfirm(steps, 1, 0), false);
  const task = { text: '准备手册', repeat: Schedule.makeRule('daily', '', day, day) };
  Flow.apply(task, steps, day);
  Trail.record(old, task);
  assert.match(Trail.searchText(task), /已确认 设计组/);
  assert.equal(task.done, day);
  const data = { [day]: { work: '', items: [task] } };
  Schedule.generate(data, new Date(2026, 2, 17, 12), () => 'next');
  assert.deepEqual(data['2026-03-17'].items[0].steps, Flow.parse(parallel));
  assert.equal(task.steps[1].before[1].at, 10);
});
test('three branches, including invalid input and targeted undo', () => {
  const steps = Flow.parse(parallel.replace('送印', '等待｜校对组｜检查页码\n送印'));
  Flow.advance(steps, 0, false);
  assert.ok(Flow.confirm(steps, 1, 2));
  assert.ok(Flow.confirm(steps, 1, 0));
  assert.ok(Flow.unconfirm(steps, 1, 2));
  assert.ok(steps[1].before[0].at);
  assert.equal(Flow.status(steps), '跟进中');
  assert.match(Flow.hint(steps), /1\/3/);
  for (const before of [
    [],
    [null, null],
    [steps[1].before[0]],
    [steps[1].before[0], { person: '甲', event: '', at: -1 }],
  ]) {
    assert.equal(Flow.valid([steps[0], { text: '送印', at: 0, before }]), false);
  }
});
