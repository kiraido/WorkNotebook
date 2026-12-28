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

  return { finish, reschedule };
})();
if (typeof module !== 'undefined') module.exports = TaskEdit;
