'use strict';

const TaskEdit = (() => {
  const trail = typeof module === 'undefined' ? Trail : module.require('./trail');

  // A full edit replaces optional fields. A quick date change keeps them.
  function finish(previous, fields, progress = '', at = Date.now()) {
    const next = { ...fields };
    if (!next.due) delete next.remind;
    if (previous && previous.due === next.due && previous.order !== undefined)
      next.order = previous.order;
    else delete next.order;
    return trail.record(previous, next, progress, at);
  }

  function reschedule(task, due, at = Date.now()) {
    return finish(task, { ...task, due }, '', at);
  }

  function duplicate(task, at = Date.now()) {
    const flow = typeof module === 'undefined' ? Flow : module.require('./flow');
    const next = { text: task.text, done: '', due: '', following: false };
    if (task.category) next.category = task.category;
    if (task.tags?.length) next.tags = task.tags.slice();
    if (task.memo) next.memo = task.memo;
    if (task.steps?.length) next.steps = flow.copy(task.steps, true);
    return finish(null, next, '', at);
  }

  function batch(task, op, value, date, at = Date.now()) {
    const next = { ...task };
    switch (op) {
      case 'due':
        if (task.due === value) return task;
        return reschedule(task, value, at);
      case 'stage':
        if (task.steps?.length || trail.stage(task) === value) return task;
        next.done = value === '已完成' ? date : '';
        next.following = value === '跟进中' || (value === '已完成' && !!task.following);
        break;
      case 'add':
      case 'remove':
      case 'clear': {
        const tags = task.tags || [];
        next.tags =
          op === 'add'
            ? [...new Set([...tags, ...value])]
            : op === 'remove'
              ? tags.filter((tag) => !value.includes(tag))
              : [];
        if (next.tags.length === tags.length) return task;
        break;
      }
      default:
        throw Error('Unknown batch operation');
    }
    return finish(task, next, '', at);
  }

  return { finish, reschedule, duplicate, batch };
})();
if (typeof module !== 'undefined') module.exports = TaskEdit;
