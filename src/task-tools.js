'use strict';

function duplicateTask(task) {
  const date = day;
  const index = data[date]?.items.length || 0;
  const copy = TaskEdit.duplicate(task);
  if (!commit((d) => (d[date] ??= blank()).items.push(copy))) return;
  locate(date, index);
  note(
    '已复制到 ' + short(date) + ' · 进度已重置，未设置期限',
    undoFor((d) => d[date].items.splice(index, 1)),
  );
}

// Keep selection separate from completion. Addresses are valid only for this data snapshot.
function createBatch() {
  let snapshot = null,
    selectedDay,
    pending = [],
    visible = [];
  const selected = new Set();
  const key = (t) => t.s + ':' + t.i;
  const allPending = () => pending.length > 0 && pending.every((t) => selected.has(key(t)));
  const bar = $('batchBar');

  function display() {
    $('batchCount').textContent = '已选 ' + selected.size;
    $('selectPending').disabled = !pending.length;
    $('selectPending').textContent = allPending() ? '取消全选' : '全选待办';
    for (const id of ['batchTags', 'batchDue', 'batchStage']) $(id).disabled = !selected.size;
  }
  function sync(shown, done) {
    if (snapshot !== data || selectedDay !== day) snapshot = null;
    pending = shown;
    $('batch').disabled = !shown.length && !done.length;
    document.querySelector('.heading').hidden = !!snapshot;
    bar.hidden = !snapshot;
    document.querySelector('.board').classList.toggle('selecting', !!snapshot);
    if (!snapshot) {
      selected.clear();
      visible = [];
      return;
    }
    visible = shown.concat(done);
    const keys = new Set(visible.map(key));
    for (const k of selected) if (!keys.has(k)) selected.delete(k);
    display();
  }
  function mark(r, t, checkbox) {
    const checked = selected.has(key(t));
    checkbox.classList.toggle('done', checked);
    checkbox.setAttribute('aria-checked', checked);
    r.classList.toggle('selectedTask', checked);
  }
  function bind(r, t, checkbox) {
    const id = key(t);
    for (const b of r.querySelectorAll('button')) {
      if (b !== checkbox) {
        b.tabIndex = -1;
        b.title = '';
      }
    }
    checkbox.title = '选择任务 · ' + t.text;
    checkbox.setAttribute('aria-label', checkbox.title);
    r.onkeydown = null;
    r.oncontextmenu = (e) => e.preventDefault();
    r.addEventListener(
      'click',
      (e) => {
        e.stopImmediatePropagation();
        if (selected.has(id)) selected.delete(id);
        else selected.add(id);
        mark(r, t, checkbox);
        display();
        checkbox.focus({ preventScroll: true });
      },
      true,
    );
    mark(r, t, checkbox);
  }
  $('batch').onclick = () => {
    snapshot = data;
    selectedDay = day;
    render();
    ($('selectPending').disabled ? $('exitBatch') : $('selectPending')).focus();
  };
  function exit() {
    snapshot = null;
    render();
    $('batch').focus({ preventScroll: true });
  }
  $('exitBatch').onclick = exit;
  $('selectPending').onclick = () => {
    const clear = allPending();
    if (clear) selected.clear();
    for (const t of clear ? visible : pending) {
      if (!clear) selected.add(key(t));
      const r = taskList.find(t.s, t.i);
      mark(r, t, r.querySelector('.check'));
    }
    display();
  };
  function dialog(kind) {
    const entries = visible.filter((t) => selected.has(key(t)));
    if (!entries.length) return;
    const original = snapshot;
    const date = mode === 'day' ? day : now();
    const locked = kind === '状态' ? entries.filter((t) => t.steps?.length).length : 0;
    show('批量修改' + kind + ' · ' + entries.length + ' 项');
    const summary = add(
      body,
      'p',
      entries
        .slice(0, 3)
        .map((t) => t.text.slice(0, 32))
        .join('、') + (entries.length > 3 ? ' 等' : ''),
    );
    summary.className = 'tagSubject';
    const controls = add(body, 'div', '');
    controls.className = 'batchOptions';
    let read;
    if (kind === '标签') {
      const method = optionList(
        controls,
        '操作',
        'tagMethod',
        [
          ['add', '追加标签'],
          ['remove', '移除指定标签'],
          ['clear', '清空全部标签'],
        ],
        'add',
      );
      const panel = add(body, 'div', '');
      const picker = tagPicker(panel);
      method.onchange = () => {
        panel.hidden = method.value === 'clear';
      };
      guardChanges(picker.changed);
      read = () => {
        if (method.value === 'clear') return ['clear', []];
        const tags = picker.value();
        if (!tags) return;
        if (!tags.length) return feedback('请先选择标签。', true);
        return [method.value, tags];
      };
    } else if (kind === '期限') {
      add(body, 'small', '仅修改本次期限。清除期限会一并关闭本次提醒。');
      const picker = dates();
      $('noDue').setAttribute('aria-pressed', 'false');
      let clear = false;
      $('noDue').addEventListener('click', () => {
        clear = true;
      });
      for (const input of body.querySelectorAll('input')) {
        input.addEventListener('input', () => {
          clear = false;
        });
      }
      for (const button of body.querySelectorAll('.relative button:not(#noDue)')) {
        button.addEventListener('click', () => {
          clear = false;
        });
      }
      guardChanges(() => !!picker.value() || !picker.check());
      read = () => {
        if (!picker.check()) return;
        if (!picker.value() && !clear)
          return feedback('请选择时间，或点击「不设期限」清除期限。', true);
        return ['due', picker.value()];
      };
    } else {
      if (locked) add(body, 'p', locked + ' 项由流程控制，将跳过。请在流程图中逐步确认。');
      if (locked === entries.length) {
        action('返回', dismiss);
        return;
      }
      const stage = optionList(
        controls,
        '改为',
        'batchTarget',
        [
          ['', '选择状态'],
          ['跟进中', '跟进中'],
          ['待处理', '待处理'],
          ['已完成', '已完成 · ' + date],
        ],
        '',
      );
      read = () => {
        if (!stage.value) return feedback('请选择目标状态。', true);
        return ['stage', stage.value];
      };
    }
    action('取消', dismiss);
    action(
      '应用修改',
      () => {
        if (original !== data || original !== snapshot) return fail('任务已更新，请重新选择。');
        const args = read();
        if (!args) return;
        const at = Date.now();
        const changes = [];
        for (const { s, i } of entries) {
          const old = data[s].items[i];
          const next = TaskEdit.batch(old, args[0], args[1], date, at);
          if (old !== next) changes.push({ s, i, old, next });
        }
        if (!changes.length) return feedback('可修改的任务已是该设置，无需更改。');
        const apply = (field) => (d) => {
          for (const change of changes) d[change.s].items[change.i] = change[field];
        };
        if (!commit(apply('next'))) return;
        modal.close();
        note(
          '已修改 ' + changes.length + ' 项' + (locked ? ' · 跳过 ' + locked + ' 项流程任务' : ''),
          undoFor(apply('old')),
        );
      },
      true,
    );
  }
  $('batchTags').onclick = () => dialog('标签');
  $('batchDue').onclick = () => dialog('期限');
  $('batchStage').onclick = () => dialog('状态');
  return {
    get active() {
      return !!snapshot;
    },
    sync,
    bind,
    exit,
  };
}

function weeklyReport(start, end) {
  const within = (s) => s >= start && s <= end;
  const completed = tasks
    .filter((t) => within(t.done))
    .sort((a, b) => a.done.localeCompare(b.done));
  const open = tasks.filter((t) => !t.done && t.s <= end);
  const carry = open.filter((t) => t.s < start);
  const waiting = open.filter((t) => t.following);
  const later = tasks.filter((t) => t.s <= end && t.done > end);
  const label = (t) => (t.category ? '【' + t.category + '】' : '') + t.text;
  const out = [
    '工作周报  ' + start + ' 至 ' + end,
    '本周完成 ' +
      completed.length +
      ' 项 · 目前未结 ' +
      open.length +
      ' 项（含跨周 ' +
      carry.length +
      ' 项，跟进中 ' +
      waiting.length +
      ' 项）',
  ];
  function section(title, rows) {
    if (rows.length) out.push(title + '\n' + rows.map((r) => '• ' + r).join('\n'));
  }
  section(
    '本周成果',
    completed.map((t) => short(t.done) + '  ' + label(t)),
  );
  const at = Date.now();
  function line(t) {
    const details = [];
    if (t.s < start) details.push('跨周 · ' + short(t.s) + ' 记录');
    if (t.steps?.length) {
      const { finished, waits } = Flow.inspect(t.steps);
      details.push('流程 ' + finished + '/' + t.steps.length);
      if (t.following && waits.length > 1)
        details.push('已确认 ' + waits.filter((w) => w.at).length + '/' + waits.length);
    }
    const elapsed = Trail.elapsed(t, at);
    if (elapsed) details.push('已等 ' + elapsed);
    if (t.due)
      details.push((Date.parse(t.due) < at ? '已逾期 ' : '截止 ') + t.due.replace('T', ' '));
    return label(t) + (details.length ? '（' + details.join('，') + '）' : '');
  }
  section('跟进中 · 当前仍在等待', waiting.map(line));
  section('待处理 · 当前仍未完成', open.filter((t) => !t.following).map(line));
  section(
    '周末未结 · 后续已完成',
    later.map((t) => label(t) + '（' + t.done + ' 完成）'),
  );
  const progress = [];
  for (const t of tasks) {
    for (const e of t.history || []) {
      if (e.type === 'progress' && within(fmt(new Date(e.at)))) progress.push({ t, e });
    }
  }
  section(
    '本周跟进记录',
    progress
      .sort((a, b) => a.e.at - b.e.at)
      .map(({ t, e }) => short(fmt(new Date(e.at))) + '  ' + t.text + ' · ' + e.text),
  );
  const notes = [];
  for (let i = 0; i < 7; i++) {
    const s = shift(start, i);
    if (data[s]?.work.trim()) notes.push(short(s) + ' ' + wd(s) + '  ' + data[s].work);
  }
  section('日备注', notes);
  return out;
}
