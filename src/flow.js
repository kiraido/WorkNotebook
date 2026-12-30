'use strict';

// Keep the single-condition format for existing tasks. Multiple conditions on
// one arrow can be confirmed in any order, but all must pass before the next action.
const Flow = (() => {
  const conditions = (before) =>
    before === undefined ? [] : Array.isArray(before) ? before : [before];
  function validTime(at) {
    return Number.isSafeInteger(at) && at >= 0 && at < 8640000000000000;
  }
  function valid(steps) {
    if (steps === undefined) return true;
    if (!Array.isArray(steps)) return false;
    let locked = false;
    for (const [i, step] of steps.entries()) {
      if (
        typeof step?.text !== 'string' ||
        !step.text.trim() ||
        step.text.length > 300 ||
        !validTime(step.at)
      )
        return false;
      const waits = conditions(step.before);
      if ((!i && waits.length) || (Array.isArray(step.before) && waits.length < 2)) return false;
      for (const wait of waits) {
        if (
          typeof wait?.person !== 'string' ||
          typeof wait.event !== 'string' ||
          wait.person.length > 60 ||
          wait.event.length > 200 ||
          !(wait.event.trim() || wait.person.trim()) ||
          !validTime(wait.at) ||
          (locked && wait.at)
        )
          return false;
      }
      if (step.at && (locked || waits.some((w) => !w.at))) return false;
      if (!step.at) locked = true;
    }
    return true;
  }
  function copy(steps = [], reset = false) {
    return steps.map(({ text, at, before }) => {
      const node = { text, at: reset ? 0 : at };
      const waits = conditions(before).map((w) => ({
        person: w.person,
        event: w.event,
        at: reset ? 0 : w.at,
      }));
      if (waits.length) node.before = waits.length === 1 ? waits[0] : waits;
      return node;
    });
  }
  function inspect(steps) {
    const index = steps.findIndex((s) => !s.at);
    const current = steps[index];
    const waits = conditions(current?.before);
    const wait = waits.find((w) => !w.at) || null;
    const finished = index < 0 ? steps.length : index;
    let last = finished ? { index: finished - 1, edge: false } : null;
    let latest = 0;
    waits.forEach((w, branch) => {
      if (w.at && w.at >= latest) {
        latest = w.at;
        last = { index, edge: true, branch };
      }
    });
    return { current, index, finished, wait, waits, last, complete: steps.length > 0 && !current };
  }
  function status(steps) {
    const state = inspect(steps);
    return state.complete ? '已完成' : state.wait ? '跟进中' : '待处理';
  }
  function confirm(steps, index, branch, at = Date.now()) {
    const state = inspect(steps);
    if (
      !state.current ||
      state.index !== index ||
      !Number.isInteger(branch) ||
      !validTime(at) ||
      !at
    )
      return false;
    const selected = state.waits[branch];
    if (!selected || selected.at || !(selected.person.trim() || selected.event.trim()))
      return false;
    selected.at = at;
    return true;
  }
  function unconfirm(steps, index, branch) {
    const state = inspect(steps);
    if (state.index !== index || !state.waits[branch]?.at) return false;
    state.waits[branch].at = 0;
    return true;
  }
  function advance(steps, index, edge, at = Date.now()) {
    const state = inspect(steps);
    if (!state.current || state.index !== index || !validTime(at) || !at) return false;
    if (edge) return state.waits.length === 1 && confirm(steps, index, 0, at);
    if (state.wait) return false;
    state.current.at = at;
    return true;
  }
  function reopen(steps) {
    const { last } = inspect(steps);
    if (!last) return false;
    if (last.edge) return unconfirm(steps, last.index, last.branch);
    steps[last.index].at = 0;
    return true;
  }
  function parse(text) {
    const steps = [];
    let pending = [];
    for (const line of text
      .split(/\r?\n/)
      .map((x) => x.trim())
      .filter(Boolean)) {
      const fields = line.split(/[|｜]/).map((s) => s.trim());
      if (fields[0] === '等待' && fields.length > 1) {
        if (!steps.length) throw Error('等待条件要写在两个步骤之间。');
        pending.push({ person: fields[1], event: fields.slice(2).join('｜'), at: 0 });
      } else {
        const node = { text: line, at: 0 };
        if (pending.length) node.before = pending.length === 1 ? pending[0] : pending;
        steps.push(node);
        pending = [];
      }
    }
    if (pending.length) throw Error('请在等待条件后面写上你接下来要做的事。');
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
    const { current, wait, waits, complete } = inspect(steps);
    if (complete) return '所有步骤已完成';
    if (wait && waits.length > 1) {
      const open = waits.filter((w) => !w.at);
      return (
        '已确认 ' +
        (waits.length - open.length) +
        '/' +
        waits.length +
        ' · 等待 ' +
        open.map((w) => w.person || w.event || '待填写').join('、')
      );
    }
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
      const before = conditions(prev?.before);
      const after = conditions(step.before);
      const matches = (a, b) => a.at === b.at && a.person === b.person && a.event === b.event;
      for (const w of after) {
        if (w.at && !before.some((old) => matches(old, w))) changes.push('已确认 ' + waitText(w));
      }
      for (const w of before) {
        if (w.at && !after.some((now) => matches(now, w))) changes.push('撤回确认 ' + waitText(w));
      }
      if (step.at && !prev?.at) changes.push('已完成「' + step.text + '」');
      if (prev?.at && !step.at) changes.push('退回第 ' + (i + 1) + ' 步');
    }
    return (changes.join('，') || '调整流程') + ' · ' + hint(next);
  }
  return {
    valid,
    copy,
    inspect,
    status,
    conditions,
    confirm,
    unconfirm,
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
