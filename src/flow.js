'use strict';

// A node is my action. An optional condition lives on its incoming edge.
// Only the first unfinished action or condition can advance.
const Flow = (() => {
  function valid(steps) {
    if (steps === undefined) return true;
    if (!Array.isArray(steps)) return false;
    let locked = false;
    function timestamp(at) {
      if (!Number.isSafeInteger(at) || at < 0 || at >= 8640000000000000 || (locked && at))
        return false;
      if (!at) locked = true;
      return true;
    }
    for (const [i, step] of steps.entries()) {
      if (typeof step?.text !== 'string' || !step.text.trim() || step.text.length > 300)
        return false;
      const wait = step.before;
      if (wait !== undefined) {
        if (
          !i ||
          typeof wait?.person !== 'string' ||
          typeof wait.event !== 'string' ||
          wait.person.length > 60 ||
          wait.event.length > 200 ||
          !(wait.event.trim() || wait.person.trim()) ||
          !timestamp(wait.at)
        )
          return false;
      }
      if (!timestamp(step.at)) return false;
    }
    return true;
  }
  function copy(steps = [], reset = false) {
    return steps.map(({ text, at, before }) => {
      const item = { text, at: reset ? 0 : at };
      if (before)
        item.before = { person: before.person, event: before.event, at: reset ? 0 : before.at };
      return item;
    });
  }
  function inspect(steps) {
    const index = steps.findIndex((s) => !s.at);
    const current = steps[index];
    const wait = current?.before && !current.before.at ? current.before : null;
    const finished = index < 0 ? steps.length : index;
    // Backtracking always reopens the last action or the last confirmed condition.
    const last = current?.before?.at
      ? { index, edge: true }
      : finished
        ? { index: finished - 1, edge: false }
        : null;
    return { current, index, finished, wait, last, complete: steps.length > 0 && !current };
  }
  function status(steps) {
    const state = inspect(steps);
    return state.complete ? '已完成' : state.wait ? '跟进中' : '待处理';
  }
  function advance(steps, index, edge, at = Date.now()) {
    const state = inspect(steps);
    if (!state.current || state.index !== index || !!state.wait !== edge) return false;
    const item = edge ? state.wait : state.current;
    item.at = at;
    return true;
  }
  function reopen(steps) {
    const { last } = inspect(steps);
    if (!last) return false;
    const target = steps[last.index];
    if (last.edge) target.before.at = 0;
    else target.at = 0;
    return true;
  }
  function parse(text) {
    const steps = [];
    let pending;
    for (const line of text
      .split(/\r?\n/)
      .map((x) => x.trim())
      .filter(Boolean)) {
      const fields = line.split(/[|｜]/).map((s) => s.trim());
      if (fields[0] === '等待' && fields.length > 1) {
        if (!steps.length || pending) throw Error('等待条件要写在两个步骤之间。');
        pending = { person: fields[1], event: fields.slice(2).join('｜'), at: 0 };
      } else {
        const node = { text: line, at: 0 };
        if (pending) node.before = pending;
        steps.push(node);
        pending = undefined;
      }
    }
    if (pending) throw Error('请在等待条件后面写上你接下来要做的事。');
    if (!steps.length || !valid(steps)) throw Error('请检查步骤内容、等待人和事件是否填写正确。');
    return steps;
  }
  function apply(task, steps, day) {
    if (!valid(steps)) throw Error('Invalid flow');
    if (!steps.length) {
      delete task.steps;
      return;
    }
    const state = inspect(steps);
    task.steps = copy(steps);
    task.following = !!state.wait;
    task.done = state.complete ? task.done || day : '';
  }
  function waitText(wait) {
    return [wait.person, wait.event].filter(Boolean).join(' · ');
  }
  function hint(steps) {
    const { current, wait, complete } = inspect(steps);
    if (complete) return '所有步骤已完成';
    if (wait) return '等待 ' + waitText(wait);
    return current ? '轮到我 · ' + current.text : '';
  }
  function transition(old, task) {
    const first = old?.steps || [],
      next = task.steps || [];
    if (JSON.stringify(first) === JSON.stringify(next)) return '';
    if (!next.length) return '移除子任务流程';
    const changes = [];
    if (!first.length) changes.push('建立流程，共 ' + next.length + ' 步');
    for (const [i, step] of next.entries()) {
      const prev = first[i];
      if (step.before?.at && !prev?.before?.at) changes.push('已确认 ' + waitText(step.before));
      if (step.at && !prev?.at) changes.push('已完成「' + step.text + '」');
      if ((prev?.at && !step.at) || (prev?.before?.at && !step.before?.at))
        changes.push('退回第 ' + (i + 1) + ' 步');
    }
    return (changes.join('，') || '调整流程') + ' · ' + hint(next);
  }
  return {
    valid,
    copy,
    inspect,
    status,
    advance,
    reopen,
    parse,
    apply,
    hint,
    transition,
    waitText,
  };
})();
if (typeof module !== 'undefined') module.exports = Flow;
