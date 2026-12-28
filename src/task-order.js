'use strict';

const TaskOrder = (() => {
  function priority(a, b) {
    return Number(!!b.pinned) - Number(!!a.pinned) ||
      (a.due || 'z').localeCompare(b.due || 'z');
  }
  function compare(a, b) {
    return priority(a, b) ||
      (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) ||
      a.s.localeCompare(b.s) || a.i - b.i;
  }
  const sameGroup = (a, b) => !!a && !!b && priority(a, b) === 0;

  // The index is already sorted. Hidden and completed tasks keep their slots.
  function movement(index, task, shown) {
    const group = index.filter((x) => sameGroup(x, task));
    const slots = [];
    group.forEach((x, i) => {
      if (!x.done && shown(x)) slots.push(i);
    });
    const position = (target) => slots.findIndex((i) =>
      group[i].s === target.s && group[i].i === target.i);
    const from = position(task);
    function plan(to) {
      if (from < 0 || from === to || !Number.isInteger(to) || slots[to] === undefined)
        return null;
      const visible = slots.map((i) => group[i]);
      visible.splice(to, 0, ...visible.splice(from, 1));
      const reordered = group.slice();
      slots.forEach((slot, i) => {
        reordered[slot] = visible[i];
      });
      return {
        apply(data) {
          reordered.forEach(({ s, i }, order) => {
            data[s].items[i].order = order;
          });
        },
        undo(data) {
          for (const { s, i, order } of group) {
            if (order === undefined) delete data[s].items[i].order;
            else data[s].items[i].order = order;
          }
        },
      };
    }
    return { from, count: slots.length, position, plan };
  }
  return { compare, sameGroup, movement };
})();
if (typeof module !== 'undefined') module.exports = TaskOrder;
