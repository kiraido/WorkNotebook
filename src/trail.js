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
      memo: task.memo,
      history: task.history?.map(({ at, type, text }) => ({ at, type, text })),
    };
  }
  function addEvent(t, type, text, at = Date.now()) {
    (t.history ??= []).push({ at, type, text });
  }
  const deadlineLabel = (s) => (s ? s.replace('T', ' ') : '无期限');
  function record(prev, item, progress = '', at = Date.now()) {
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
  return { stage, validTags, valid, fields, addEvent, record, searchText };
})();
if (typeof module !== 'undefined') module.exports = Trail;
