const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const schedule = require('../src/schedule');
const { createVault } = require('../src/vault');

test('month-end rules return to the original day; completion does not stop recurrence', () => {
  const t = {
    text: '月报',
    done: '2028-01-31',
    due: '2028-01-31T10:00',
    pinned: true,
    remind: 30,
    repeat: schedule.makeRule('monthly', '2028-01-31T10:00', '2028-01-31', '2028-01-31'),
  };
  const data = { '2028-01-31': { items: [t], work: '' } };
  const run = (at) => schedule.generate(data, new Date(at), () => 'future-id');
  assert.equal(run('2028-03-31T10:00'), 2);
  assert.equal(run('2028-03-31T10:01'), 0);
  assert.equal(data['2028-02-29'].items[0].due, '2028-02-29T10:00');
  assert.equal(data['2028-03-31'].items[0].repeat.next, '2028-04-30');
  assert.equal(data['2028-03-31'].items[0].pinned, true);
  assert.equal(data['2028-03-31'].items[0].remind, 30);
  assert.equal(t.repeat, undefined);
});
test('daily and weekly catch up once, including a lead time crossing midnight', () => {
  const base = '2026-12-31';
  const daily = schedule.makeRule('daily', base + 'T00:30', base, base);
  const weekly = schedule.makeRule('weekly', '', base, base);
  const data = {
    [base]: {
      items: [
        { text: 'a', repeat: daily, remind: 60 },
        { text: 'b', repeat: weekly },
      ],
      work: '',
    },
  };
  let n = 0;
  const run = (at) => schedule.generate(data, new Date(at), () => 'id-' + ++n);
  assert.equal(run('2026-12-31T23:29'), 0);
  assert.equal(run('2026-12-31T23:30'), 1);
  assert.equal(run('2027-01-01T00:01'), 0);
  assert.equal(run('2027-01-07T04:00'), 7);
  assert.equal(data['2027-01-07'].items.length, 2);
  assert.equal(data['2027-01-07'].items.find((t) => t.text === 'b').due, '');
});
test('postpone from deadline or current time, whichever is later', () => {
  const at = new Date('2026-12-31T22:59');
  assert.equal(schedule.postpone('2026-12-31T23:55', 1, 'hours', at), '2027-01-01T00:55');
  assert.equal(schedule.postpone('2025-12-10T14:40', 3, 'hours', at), '2027-01-01T01:59');
  assert.equal(schedule.postpone('', 1, 'days', at), '2027-01-01T22:59');
});
test('backup retention, serialization and restore safety', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'wn-vault-'));
  t.after(async () => {
    for (const file of await fs.readdir(dir)) await fs.unlink(path.join(dir, file));
    await fs.rmdir(dir);
  });
  let date = new Date(2026, 0, 1);
  const vault = createVault(dir, () => date);
  const snapshot = (i) => JSON.stringify({ version: 2, data: { value: i } });
  await fs.writeFile(path.join(dir, 'personal.json'), 'unrelated');
  for (let i = 1; i <= 33; i++) {
    date = new Date(2026, 0, i);
    await vault.save(snapshot(i));
  }
  assert.equal((await vault.list()).length, 30);
  const saved = await vault.save(snapshot(99), true);
  await Promise.all([vault.save(snapshot(10)), vault.save(snapshot(11))]);
  assert.equal((await vault.list()).length, 31);
  assert.equal(await vault.read(saved), snapshot(99));
  assert.equal(await vault.read('daily-2026-02-02.json'), snapshot(11));
  assert.equal(await fs.readFile(path.join(dir, 'personal.json'), 'utf8'), 'unrelated');
  await assert.rejects(vault.read('../personal.json'));
  await assert.rejects(vault.save('{}'));
});
