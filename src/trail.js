'use strict';

// Optional fields extend v2 records. A legacy task has no fabricated event time.
const Trail = (() => {
  const flow = typeof module === 'undefined' ? Flow : module.require('./flow');
  const stage = (task) => (task.done ? '已完成' : task.following ? '跟进中' : '待处理');
  function validTags(tags) {
    return (
      tags === undefined ||
      (Array.isArray(tags) &&
        new Set(tags).size === tags.length &&
        tags.every(
          (s) =>
            typeof s === 'string' &&
            s.trim() === s &&
            s.length > 0 &&
            Array.from(s).length <= 20 &&
            !/[\r\n]/.test(s),
        ))
    );
  }
  function valid(task) {
    return (
      (task.steps === undefined ||
        (flow.valid(task.steps) &&
          (!task.steps.length ||
            (flow.inspect(task.steps).complete === !!task.done &&
              !!flow.inspect(task.steps).wait === !!task.following)))) &&
      (task.waitingSince === undefined ||
        (Number.isSafeInteger(task.waitingSince) &&
          task.waitingSince > 0 &&
          task.waitingSince < 8640000000000000)) &&
      validTags(task.tags) &&
      (task.following === undefined || typeof task.following === 'boolean') &&
      (task.category === undefined ||
        (typeof task.category === 'string' && task.category.length <= 32)) &&
      (task.memo === undefined || typeof task.memo === 'string') &&
      (task.history === undefined ||
        (Array.isArray(task.history) &&
          task.history.every(
            (event) =>
              Number.isSafeInteger(event?.at) &&
              event.at > 0 &&
              event.at < 8640000000000000 &&
              ['created', 'change', 'progress', 'repeat'].includes(event.type) &&
              typeof event.text === 'string' &&
              event.text.trim().length > 0,
          )))
    );
  }
  function fields(task) {
    return {
      steps: task.steps ? flow.copy(task.steps) : undefined,
      category: task.category,
      tags: task.tags?.slice(),
      following: task.following,
      waitingSince: task.waitingSince,
      memo: task.memo,
      history: task.history?.map(({ at, type, text }) => ({ at, type, text })),
    };
  }
  function addEvent(t, type, text, at = Date.now()) {
    (t.history ??= []).push({ at, type, text });
  }
  const deadlineLabel = (s) => (s ? s.replace('T', ' ') : '无期限');
  function record(prev, item, progress = '', at = Date.now()) {
    if (stage(item) === '跟进中') {
      // A single flow edit can close one wait and advance to another.
      const sameWait = prev && stage(prev) === '跟进中' && gateTime(prev) === gateTime(item);
      const since = sameWait ? waitStart(prev) : at;
      if (since) item.waitingSince = since;
    } else delete item.waitingSince;
    if (prev) {
      if (prev.history) item.history = prev.history.slice();
      const changes = [];
      if (prev.text !== item.text) changes.push('修改任务内容');
      if (stage(prev) !== stage(item)) changes.push(stage(prev) + ' → ' + stage(item));
      if ((prev.category || '') !== (item.category || ''))
        changes.push('分类 · ' + (item.category || '未分类'));
      if (JSON.stringify(prev.tags || []) !== JSON.stringify(item.tags || []))
        changes.push('标签 · ' + (item.tags?.join('、') || '已清空'));
      if ((prev.memo || '') !== (item.memo || ''))
        changes.push(item.memo ? '更新任务备注' : '清空任务备注');
      if (prev.due !== item.due)
        changes.push('截止时间 · ' + deadlineLabel(prev.due) + ' → ' + deadlineLabel(item.due));
      if (!!prev.pinned !== !!item.pinned) changes.push(item.pinned ? '置顶任务' : '取消置顶');
      if (prev.remind !== item.remind)
        changes.push(
          item.remind === undefined
            ? '关闭提醒'
            : item.remind
              ? '提前 ' + item.remind + ' 分钟提醒'
              : '截止时提醒',
        );
      if (prev.repeat?.period !== item.repeat?.period)
        changes.push(item.repeat ? '设置重复任务' : '停止重复');
      if (changes.length) addEvent(item, 'change', changes.join('，'), at);
    } else {
      addEvent(
        item,
        'created',
        '创建任务 · ' +
          stage(item) +
          (item.category ? ' · ' + item.category : '') +
          (item.tags?.length ? ' · ' + item.tags.join('、') : ''),
        at,
      );
    }
    if (prev?.steps?.length || item.steps?.length) {
      const message = flow.transition(prev, item);
      if (message) addEvent(item, 'change', message, at);
    }
    if (progress.trim()) addEvent(item, 'progress', progress.trim(), at);
    return item;
  }
  function gateTime(t) {
    if (!t.steps?.length) return 0;
    const state = flow.inspect(t.steps);
    return state.wait ? t.steps[state.index - 1].at : 0;
  }
  function waitStart(t) {
    if (stage(t) !== '跟进中') return 0;
    if (t.waitingSince) return t.waitingSince;
    // Older versions wrote transitions at the beginning of a system event.
    const entry = t.history?.findLast(
      (e) =>
        (e.type === 'created' && /^创建任务 · 跟进中(?: · |$)/.test(e.text)) ||
        (e.type === 'change' &&
          /^(?:修改任务内容，)?(?:待处理|已完成) → 跟进中(?:，|$)/.test(e.text)),
    );
    return Math.max(entry?.at || 0, gateTime(t));
  }
  function elapsed(t, at = Date.now()) {
    const start = waitStart(t);
    if (!start || start > at) return '';
    const mins = Math.floor((at - start) / 60000);
    if (!mins) return '不足 1 分钟';
    if (mins < 60) return mins + ' 分钟';
    if (mins < 1440) return Math.floor(mins / 60) + ' 小时';
    return Math.floor(mins / 1440) + ' 天';
  }
  function searchText(t) {
    return [
      t.text,
      t.category,
      ...(t.tags || []),
      t.memo,
      stage(t),
      ...(t.history || []).map((e) => e.text),
    ]
      .filter(Boolean)
      .join(' ');
  }
  return { stage, validTags, valid, fields, addEvent, record, waitStart, elapsed, searchText };
})();
if (typeof module !== 'undefined') module.exports = Trail;
