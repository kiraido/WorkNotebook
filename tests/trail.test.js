'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Trail = require('../src/trail');
const Schedule = require('../src/schedule');

test('old records have no invented creation time and old histories stay immutable', () => {
  const old = { text: '旧任务', done: '', due: '' };
  const current = Trail.record(
    old,
    { ...old, following: true, category: '会议', memo: '准备附件' },
    '已约好时间',
    1000,
  );
  assert.equal(old.history, undefined);
  assert.deepEqual(
    current.history.map((e) => e.type),
    ['change', 'progress'],
  );
  assert.match(current.history[0].text, /待处理 → 跟进中/);
  const completed = Trail.record(current, { ...current, done: '2026-06-01' }, '', 1100);
  assert.equal(current.history.length, 2);
  assert.equal(Trail.stage(completed), '已完成');
  assert.equal(Trail.stage({ ...completed, done: '' }), '跟进中');
  assert.match(Trail.searchText(completed), /已约好时间/);
  assert.deepEqual(Trail.fields(completed).history, completed.history);
});
test('reject corrupt tracking data and keep valid v2 fields', () => {
  assert.ok(Trail.valid({}));
  assert.ok(!Trail.valid({ category: 3 }));
  assert.ok(!Trail.valid({ following: 'false' }));
  assert.ok(!Trail.valid({ memo: [] }));
  assert.ok(!Trail.valid({ history: [{ at: -1, type: 'progress', text: 'x' }] }));
  assert.ok(!Trail.valid({ history: [{ at: 1, type: 'invalid', text: 'x' }] }));
});
test('a new repeat has notes and category, but its own timeline', () => {
  const original = {
    text: '周会',
    following: true,
    category: '会议',
    memo: '带上议程',
    history: [{ type: 'progress', at: 1, text: '原进展' }],
    due: '',
    done: '',
    repeat: Schedule.makeRule('weekly', '', '2026-03-02', '2026-03-02'),
  };
  const records = { '2026-03-02': { work: '', items: [original] } };
  assert.equal(
    Schedule.generate(records, new Date('2026-03-09T09:00'), () => 'new-id'),
    1,
  );
  const next = records['2026-03-09'].items[0];
  assert.equal(next.memo, original.memo);
  assert.equal(next.category, original.category);
  assert.equal(Trail.stage(next), '待处理');
  assert.equal(next.history.length, 1);
  assert.equal(next.history[0].type, 'repeat');
  assert.ok(Trail.valid(next));
});
