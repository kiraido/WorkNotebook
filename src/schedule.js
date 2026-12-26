'use strict';
// Local civil time for weekly and monthly work. An original month-end anchor
// survives February. Delaying one occurrence never shifts the repeating rule.
const Schedule = (() => {
  const periods = { daily: '每天', weekly: '每周', monthly: '每月' };
  const pad2 = (n) => String(n).padStart(2, '0');
  const dateOf = (d) => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  const minute = (d) => dateOf(d) + 'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  const isDate = (s) =>
    typeof s === 'string' &&
    /^\d{4}-\d\d-\d\d$/.test(s) &&
    s >= '1000-01-02' &&
    s <= '9999-12-30' &&
    dateOf(new Date(s + 'T12:00')) === s;
  const validReminder = (n) => Number.isInteger(n) && n >= 0 && n <= 43200;
  const validId = (s) => typeof s === 'string' && /^[a-zA-Z0-9-]{1,80}$/.test(s);
  function validRule(r) {
    return (
      r &&
      Object.hasOwn(periods, r.period) &&
      typeof r.period === 'string' &&
      isDate(r.next) &&
      Number.isInteger(r.anchor) &&
      r.anchor >= 1 &&
      r.anchor <= 31 &&
      typeof r.time === 'string' &&
      (!r.time || /^([01]\d|2[0-3]):[0-5]\d$/.test(r.time))
    );
  }
  function check(t) {
    return (
      (t.pinned === undefined || typeof t.pinned === 'boolean') &&
      (t.id === undefined || validId(t.id)) &&
      (t.remind === undefined || (!!t.due && validId(t.id) && validReminder(t.remind))) &&
      (t.repeat === undefined || validRule(t.repeat))
    );
  }
  function options(t) {
    const { pinned, id, remind, repeat } = t;
    return {
      pinned,
      id,
      remind,
      repeat: repeat && {
        period: repeat.period,
        next: repeat.next,
        anchor: repeat.anchor,
        time: repeat.time,
      },
    };
  }
  function next(date, period, anchor) {
    const d = new Date(date + 'T12:00');
    if (period === 'monthly') {
      d.setDate(1);
      d.setMonth(d.getMonth() + 1);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      d.setDate(Math.min(end, anchor));
    } else d.setDate(d.getDate() + (period === 'weekly' ? 7 : 1));
    return dateOf(d);
  }
  function makeRule(period, due, record, today) {
    if (!period) return undefined;
    const start = due ? due.slice(0, 10) : record;
    const rule = { period, anchor: Number(start.slice(-2)), time: due.slice(11), next: start };
    // Starting a rule on an old record must not backfill time before it was set.
    const base = today > start ? today : start;
    if (period === 'daily' || period === 'weekly') {
      const delta = (Date.parse(base) - Date.parse(start)) / 86400000;
      const step = period === 'weekly' ? 7 : 1;
      const date = new Date(start + 'T12:00');
      date.setDate(date.getDate() + (Math.floor(delta / step) + 1) * step);
      rule.next = dateOf(date);
    } else {
      if (base.slice(0, 7) > start.slice(0, 7)) {
        const d = new Date(base.slice(0, 7) + '-01T12:00');
        d.setMonth(d.getMonth() - 1);
        rule.next = dateOf(d);
      }
      do {
        rule.next = next(rule.next, period, rule.anchor);
      } while (rule.next <= base && isDate(rule.next));
    }
    return validRule(rule) ? rule : undefined;
  }
  function postpone(due, amount, unit, clock = new Date()) {
    const date = due && new Date(due) > clock ? new Date(due) : new Date(clock);
    if (unit === 'days') date.setDate(date.getDate() + amount);
    else date.setTime(date.getTime() + amount * 3600000);
    return minute(date);
  }
  function alarmTime(t) {
    return t.due && validReminder(t.remind) ? Date.parse(t.due) - t.remind * 60000 : Infinity;
  }
  function shouldGenerate(t, clock) {
    const rule = t.repeat;
    if (!rule) return false;
    if (rule.next <= dateOf(clock)) return true;
    // If a reminder precedes midnight, create its task early enough to notify.
    return (
      !!rule.time &&
      alarmTime({ due: rule.next + 'T' + rule.time, remind: t.remind }) <= clock.getTime()
    );
  }
  function generate(data, clock, uid) {
    const heads = Object.values(data).flatMap((d) => d.items.filter((t) => t.repeat));
    let count = 0;
    for (let task of heads) {
      while (shouldGenerate(task, clock)) {
        if (count >= 1000) return count; // Continue a large catch-up on the next tick.
        const r = task.repeat;
        const date = r.next;
        const due = r.time ? date + 'T' + r.time : '';
        const following = next(date, r.period, r.anchor);
        const fresh = { text: task.text, done: '', due, pinned: !!task.pinned, id: uid() };
        if (task.steps?.length) {
          fresh.steps = task.steps.map(({ text, before }) => {
            const node = { text, at: 0 };
            if (before) node.before = { person: before.person, event: before.event, at: 0 };
            return node;
          });
        }
        if (task.tags?.length) fresh.tags = task.tags.slice();
        if (task.category) fresh.category = task.category;
        if (task.memo) fresh.memo = task.memo;
        fresh.history = [
          { at: clock.getTime(), type: 'repeat', text: '自动生成 · ' + periods[r.period] + '任务' },
        ];
        if (due && validReminder(task.remind)) fresh.remind = task.remind;
        if (isDate(following)) fresh.repeat = { ...r, next: following };
        delete task.repeat;
        (data[date] ??= { work: '', items: [] }).items.push(fresh);
        task = fresh;
        count++;
      }
    }
    return count;
  }
  return {
    periods,
    check,
    options,
    validReminder,
    makeRule,
    postpone,
    alarmTime,
    shouldGenerate,
    generate,
    minute,
  };
})();
if (typeof module !== 'undefined') module.exports = Schedule;
