'use strict';

const $ = (id) => document.getElementById(id),
  modal = $('modal'),
  body = $('body');
const paths = {
  plus: 'M4 12h16M12 4v16',
  branch: 'M3 3h7v6H3zM14 15h7v6h-7zM6.5 9v9H14M10 6h7.5v9',
  dots: 'M5 12h.2M12 12h.2M19 12h.2',
  calendar: 'M4 5h16v16H4zM8 3v4M16 3v4M4 10h16M8 14h2M14 14h2M8 17h2',
  inbox: 'M3 13l4-9h10l4 9v7H3zM3 13h5l2 3h4l2-3h5',
  tag: 'M3 4h9l9 9-8 8-10-10zM8 8h.1',
  history: 'M3 11a9 9 0 1 1 2 7M3 4v7h7M12 7v6l4 2',
  follow: 'M6 3h12M6 21h12M7 3v4l5 5-5 5v4M17 3v4l-5 5 5 5v4',
  memo: 'M5 3h14v13l-5 5H5zM14 21v-5h5M8 8h8M8 12h4',
  funnel: 'M3 5h18l-7 8v5l-4 2v-7z',
  bell: 'M5 10a7 7 0 1 1 14 0v5l2 3H3l2-3zM10 21h4',
  delay: 'M20 10a8 8 0 1 0-2 8M12 7v5l2 1M17 16h6M20 13v6',
  up: 'M5 11l7-7 7 7M12 4v16',
  down: 'M5 13l7 7 7-7M12 4v16',
  grip: 'M9 5h.1M15 5h.1M9 12h.1M15 12h.1M9 19h.1M15 19h.1',
  trash: 'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
  copy: 'M9 9h12v12H9zM15 6V3H3v12h3',
  check: 'M4 12l5 5L20 6',
  panel: 'M3 4h18v16H3zM9 4v16',
  book: 'M5 3h14v18H5zM8 3v18M11 8h5',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  left: 'M15 6l-6 6 6 6',
  right: 'M9 6l6 6-6 6',
  box: 'M3 4h18v5H3zM5 9v11h14V9M10 13h4',
  menu: 'M3 6h18M3 12h18M3 18h18',
  pin: 'M7 3h10l-2 3v5l4 4H5l4-4V6zM12 15v7',
  week: 'M5 3h14v18H5zM9 8h6M9 12h6M9 16h4',
  pen: 'M4 20l1-5L17 3l4 4L9 19zM14 6l4 4',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l4 2',
  flag: 'M5 21V4q4-2 8 0t7 0v10q-3 2-7 0t-8 0',
  loop: 'M4 10a8 8 0 0 1 15-2l1 2m0-6v6h-6M20 14a8 8 0 0 1-15 2l-1-2m0 6v-6h6',
  close: 'M6 6l12 12M18 6L6 18',
};
document.querySelectorAll('[data-i]').forEach((e) => e.prepend(svg(e.dataset.i)));
function add(parent, tag, text, fn) {
  const e = document.createElement(tag);
  e.textContent = text;
  if (fn) e.onclick = fn;
  parent.append(e);
  return e;
}
let timeout,
  stamp = 0,
  closeGuard = null;
function clearToast() {
  clearTimeout(timeout);
  $('toast').hidden = true;
  $('toast').replaceChildren();
}
// Dialog changes are explicit. Pending edits can veto both Esc and a window close.
function show(t) {
  modal.classList.remove('flowDialog');
  closeTaskMenu();
  clearToast();
  closeGuard = null;
  stamp++;
  $('title').textContent = t;
  body.replaceChildren();
  body.scrollTop = 0;
  $('actions').replaceChildren();
  $('feedback').hidden = true;
  if (!modal.open) modal.showModal();
}
function feedback(text, warn = false) {
  const e = $('feedback');
  e.className = warn ? 'warn' : '';
  e.textContent = text;
  e.hidden = !text;
}
function action(t, fn, primary = false) {
  const b = add($('actions'), 'button', t, fn);
  if (primary) b.className = 'primary';
  return b;
}
function dismiss() {
  if (!closeGuard || closeGuard()) modal.close();
}
$('close').onclick = dismiss;
modal.oncancel = (e) => {
  e.preventDefault();
  dismiss();
};
modal.onclick = (e) => {
  if (e.target === modal) {
    const r = modal.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dismiss();
  }
};
function note(t, undo = null, warn = false) {
  if (modal.open) {
    feedback(t, warn);
    return;
  }
  clearToast();
  const el = $('toast');
  el.className = warn ? 'warn' : '';
  add(el, 'span', t);
  if (undo)
    add(el, 'button', '撤销', () => {
      clearToast();
      undo();
    });
  el.hidden = false;
  timeout = setTimeout(clearToast, undo ? 6000 : 2500);
}
function fail(t) {
  note(t, null, true);
}
function svg(name) {
  const v = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, value] of Object.entries({
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '1.8',
    'stroke-linejoin': 'round',
    'stroke-linecap': 'round',
    'aria-hidden': 'true',
  }))
    v.setAttribute(k, value);
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', paths[name]);
  v.append(path);
  return v;
}
function spot(e) {
  if (!e) return;
  e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  e.classList.add('spot');
  setTimeout(() => e.classList.remove('spot'), 1900);
}
function locate(s, i) {
  const t = tasks.find((x) => x.s === s && x.i === i);
  if (t?.done && !categoryMatches(t)) {
    categoryScope = null;
    tagScope = null;
    render();
  }
  if (t?.done && t.done === day) {
    openDone = true;
    toggleDone();
  }
  if (t && !t.done && (!inScope(t) || !included(t, filter))) {
    if (!categoryMatches(t)) {
      categoryScope = null;
      tagScope = null;
    }
    if (!sameMode(t)) mode = 'all';
    filter = 0;
    render();
  }

  spot(taskList.find(s, i));
}
function setSaveStatus(t, err = false) {
  $('state').classList.remove('draft');
  $('state').textContent = t;
  $('state').classList.toggle('failed', err);
  $('state').title = t;
}
function undoFor(fn) {
  const last = data;
  return () => {
    if (last !== data) {
      fail('记录已更新，无法撤销这一步');
      return;
    }
    if (commit(fn)) note('已撤销');
  };
}
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let lastFlash;
reducedMotion.addEventListener('change', () => lastFlash?.cancel());
function flash(e) {
  if (reducedMotion.matches || !e) return;
  // A new interaction supersedes an earlier pulse, even during rapid clicks.
  lastFlash?.cancel();
  lastFlash = e.animate(
    [{ opacity: 0.62, translate: '0 2px' }, { opacity: 1, translate: '0 0' }],
    { duration: 145, easing: 'ease-out' },
  );
  lastFlash.onfinish = lastFlash.oncancel = (event) => {
    if (lastFlash === event.target) lastFlash = null;
  };
}
window.addEventListener('error', () => fail('操作没有完成，请重试。若仍失败，请先备份记录。'));
window.addEventListener('unhandledrejection', () => fail('操作没有完成，请重试。'));
const { go, side, setSidebar, searchRecords } = createCalendarView();
$('pin').hidden = !window.desktop;
$('pin').onclick = async () => {
  const b = $('pin');
  b.disabled = true;
  try {
    const active = await window.desktop.pin(!b.classList.contains('active'));
    if (typeof active !== 'boolean') throw Error();
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', active);
    b.title = active ? '取消置顶' : '窗口置顶';
    b.querySelector('span').textContent = active ? '已置顶' : '置顶';
    note(active ? '窗口已置顶' : '已取消置顶');
  } catch {
    fail('未能设置置顶，请重新打开应用后重试');
  } finally {
    b.disabled = false;
  }
};
function deadlineContext() {
  const time = new Date();
  const today = fmt(time);
  return { today, tomorrow: shift(today, 1), minute: today + 'T' + time.toTimeString().slice(0, 5) };
}
function isLate(t, context) {
  return !!t.due && t.due < context.minute;
}
function dueLabel(t, context = deadlineContext()) {
  if (!t.due) return ['设期限', 'unset'];
  const date = t.due.slice(0, 10),
    time = t.due.slice(11),
    late = isLate(t, context);
  const label =
    date === context.today
      ? '今天'
      : date === context.tomorrow
        ? '明天'
        : date.slice(0, 4) === context.today.slice(0, 4)
          ? date.slice(5)
          : date;
  return [
    (late ? '逾期 · ' : '') + label + ' ' + time,
    late ? 'late' : date === context.today ? 'soon' : '',
  ];
}
let mode = 'all',
  openDone = true,
  filter = 0,
  quickDue = '';
// “Today” in the due filter is the real local date, independent of the selected calendar day.
const filters = ['全部期限', '已逾期', '今天截止', '未设期限'];
function included(t, i, context) {
  return (
    !i ||
    (i === 1 && isLate(t, context || deadlineContext())) ||
    (i === 2 && t.due.startsWith(context?.today || now())) ||
    (i === 3 && !t.due)
  );
}
function onDay(t) {
  return t.s === day || t.due.slice(0, 10) === day;
}
function inScope(t) {
  return sameMode(t) && categoryMatches(t);
}
function choose(m) {
  mode = m;
  filter = 0;
  render();
  $('all').scrollTop = 0;
  flash($(m === 'all' ? 'n3' : m === 'follow' ? 'nFollow' : 'n1'));
}
$('every').onclick = () => choose('all');
$('following').onclick = () => choose('follow');
$('focusDay').onclick = () => choose('day');
$('expand').onclick = () => {
  openDone = !openDone;
  toggleDone();
};
function toggleDone() {
  $('expand').setAttribute('aria-expanded', openDone);
  $('finished').hidden = !openDone;
  $('expand').title = openDone ? '收起已完成任务' : '展开已完成任务';
}
function resetFilters() {
  categoryScope = tagScope = null;
  filter = 0;
  render();
  $('all').scrollTop = $('finished').scrollTop = 0;
  $('summary').focus({ preventScroll: true });
  note('已清除筛选');
}
$('resetFilters').onclick = resetFilters;
$('summary').onclick = filterPanel;
// Text inputs match :focus-visible even after a mouse click.
document.addEventListener(
  'keydown',
  (e) => {
    if (
      ['Tab', 'F10', 'ContextMenu'].includes(e.key) ||
      (e.key.startsWith('Arrow') && e.target.closest('#taskMenu, .more, .label, #query, #results'))
    )
      document.body.classList.add('keyFocus');
  },
  true,
);
document.addEventListener('pointerdown', () => document.body.classList.remove('keyFocus'), true);
const taskActions = createTaskMenu();
const { closeTaskMenu, openTaskMenu, removeTask } = taskActions;
// Keep storage addresses (record date and array index) unchanged. Only the
// visible members trade positions, even when a day filter hides other tasks.
function movementFor(t) {
  const context = deadlineContext();
  return TaskOrder.movement(tasks, t, (x) => inScope(x) && included(x, filter, context));
}
function moveTask(t, movement, to) {
  const change = movement.plan(to);
  if (!change || !commit(change.apply)) return;
  locate(t.s, t.i);
  const moved = $('all').querySelector('[data-s="' + t.s + '"][data-i="' + t.i + '"]');
  moved?.querySelector('.label')?.focus({ preventScroll: true });
  note(
    '已移至' + (t.due ? '相同截止时间' : '无期限') + '组第 ' + (to + 1) + ' 位',
    undoFor(change.undo),
  );
}
function stepTask(t, step) {
  const movement = movementFor(t);
  const { from, count } = movement;
  if (from < 0) return;
  if (from + step < 0 || from + step >= count) {
    note(
      count === 1
        ? '没有置顶状态和期限相同的其他待办'
        : step < 0
          ? '已是本组第一项'
          : '已是本组最后一项',
    );
    return;
  }
  moveTask(t, movement, from + step);
}
let moving = null,
  targetRow = null;
function clearTarget() {
  targetRow?.classList.remove('drop-before', 'drop-after');
  targetRow = null;
}
function endMove() {
  clearTarget();
  moving?.row.classList.remove('moving');
  moving = null;
}
function wireMove(r, t, canMove) {
  const handle = add(r, 'button', '');
  handle.className = 'grip';
  handle.append(svg('grip'));
  handle.title = '拖动调整顺序，或点击选择上移、下移';
  handle.setAttribute('aria-label', '调整顺序 · ' + t.text);
  handle.setAttribute('aria-haspopup', 'menu');
  handle.disabled = !canMove;
  if (!canMove) handle.title = '只可调整截止时间相同的待办';
  handle.onclick = () => {
    const rect = handle.getBoundingClientRect();
    openTaskMenu(r, t, rect.right + 3, rect.top);
  };
  if (canMove) {
    handle.draggable = true;
    handle.ondragstart = (e) => {
      closeTaskMenu();
      moving = { task: t, row: r, movement: movementFor(t) };
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('application/x-work-notebook-move', 'move');
      e.dataTransfer.setDragImage(r, 12, Math.round(r.offsetHeight / 2));
      r.classList.add('moving');
    };
    handle.ondragend = endMove;
  }
  r.ondragover = (e) => {
    if (!moving) return;
    clearTarget();
    const target = moving.movement.position(t);
    if (target < 0 || target === moving.movement.from) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    targetRow = r;
    r.classList.add(target < moving.movement.from ? 'drop-before' : 'drop-after');
  };
  r.ondragleave = (e) => {
    if (targetRow === r && !r.contains(e.relatedTarget)) clearTarget();
  };
  r.ondrop = (e) => {
    if (!moving) return;
    e.preventDefault();
    const { task } = moving;
    endMove();
    const movement = movementFor(task);
    moveTask(task, movement, movement.position(t));
  };
}
window.addEventListener('dragend', endMove);
window.addEventListener('blur', endMove);

const taskList = createTaskList();
function render() {
  endMove();
  closeTaskMenu();
  const context = deadlineContext();
  const pending = tasks.filter((t) => !t.done && categoryMatches(t)),
    following = pending.filter((t) => t.following),
    daily = pending.filter(onDay),
    done = tasks.filter((t) => t.done === day && categoryMatches(t));
  const scope = mode === 'all' ? pending : mode === 'follow' ? following : daily,
    shown = scope.filter((t) => included(t, filter, context));
  const alarmCount = alarmTasks().length;
  $('alerts').title = '任务提醒 · ' + alarmCount + ' 项';
  $('alerts').classList.toggle('hasAlerts', alarmCount > 0);
  $('nFollow').textContent = following.length;
  $('following').setAttribute('aria-pressed', mode === 'follow');
  $('n3').textContent = pending.length;
  $('n1').textContent = daily.length;
  $('n2').textContent = done.length;
  $('scope').textContent = day === now() ? '今日安排' : '当日安排';
  $('focusDay').title = '只看 ' + day + ' 记录或截止的待办';
  $('every').title = '查看所有日期的未完成任务';
  $('focusDay').setAttribute('aria-pressed', mode === 'day');
  $('every').setAttribute('aria-pressed', mode === 'all');
  $('doneTitle').textContent = (day === now() ? '今日' : short(day)) + '已完成';
  toggleDone();
  for (const [list, arr] of [
    [$('all'), shown],
    [$('finished'), done],
  ]) {
    const pos = list.scrollTop;
    taskList.update(list, arr, context);
    if (!arr.length) {
      const narrowed = filter || categoryScope !== null || tagScope !== null;
      const message = list.id === 'finished'
        ? '暂无完成记录，点「补记」添加'
        : narrowed ? '没有符合条件的任务'
          : mode === 'follow' ? '暂时没有跟进中的任务'
            : mode === 'day' ? '当天暂无安排'
              : done.length ? '待办已清空' : '暂无待办任务';
      const empty = add(list, 'div', message);
      empty.className = 'emptyHint';
      if (narrowed && list.id === 'all') add(empty, 'button', '清除筛选', resetFilters);
    }
    list.scrollTop = pos;
  }
  $('memoText').textContent = data[day]?.work ? '日备注 •' : '日备注';
  const late = scope.filter((t) => isLate(t, context)).length;
  const activeFilter = [
    tagScope === null ? '' : tagScope ? '#' + tagScope : '无标签',
    categoryScope === null ? '' : categoryScope || '未分类',
    filter ? filters[filter] : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const title = activeFilter || (late ? late + ' 项逾期 · 筛选' : '分类与筛选');
  $('summary').replaceChildren(svg('funnel'));
  add($('summary'), 'span', title);
  $('summary').title = activeFilter
    ? title + ' · ' + shown.length + ' 项'
    : (late ? late + ' 项逾期，' : '') + '按标签、分类和期限筛选';
  $('summary').setAttribute('aria-label', $('summary').title);
  $('summary').classList.toggle('active', !!activeFilter);
  $('summary').classList.toggle('overdue', !!late && !activeFilter);
  $('resetFilters').hidden = !activeFilter;
  $('text').placeholder =
    mode === 'follow'
      ? '添加跟进任务'
      : day === now()
        ? '输入任务，回车添加'
        : '添加到 ' + short(day);
}
// The explicit add row is outside the reconciled task list, so it never
// participates in ordering, counts, drag targets or task keyboard navigation.
function openQuick() {
  $('addLine').hidden = true;
  $('quick').hidden = false;
  $('text').focus();
}
function foldQuick(restoreFocus = false) {
  if (draftFailed && !saveDraft()) return;
  const draft = Boolean($('text').value || quickDue || quickTags.length);
  $('resumeDraft').hidden = !draft;
  $('addLine').setAttribute('aria-label', draft ? '继续编辑草稿' : '添加任务');
  $('quick').classList.remove('invalid');
  $('quick').hidden = true;
  $('addLine').hidden = false;
  if (restoreFocus) $('addLine').focus({ preventScroll: true });
}
$('addLine').onclick = openQuick;
$('foldQuick').onclick = () => foldQuick(true);
document.addEventListener('click', (event) => {
  if ($('quick').hidden) return;
  const path = event.composedPath();
  if (![modal, $('quick'), $('addLine'), $('taskMenu'), $('toast')].some(el => path.includes(el)))
    foldQuick();
});
$('quick').onclick = (e) => {
  if (e.target === $('quick')) $('text').focus();
};
const { edit, deadline, drawQuick, guardChanges, field, added } = createTaskEditor();
$('create').onclick = () => edit(null, false, true);
$('memo').title = '查看或编辑当日备注';
$('summary').title = '按期限筛选，逾期优先';
$('add2').onclick = () => edit(null, true);
$('deadline').onclick = () => deadline();
$('quick').onsubmit = (e) => {
  e.preventDefault();
  const a = $('text');
  if (!a.value.trim()) {
    a.focus();
    $('quick').classList.add('invalid');
    fail('请先输入任务内容，再点击添加。');
    return;
  }
  const i = data[day]?.items.length || 0;
  if (
    commit((d) =>
      (d[day] ??= blank()).items.push(
        Trail.record(null, {
          text: a.value.trim(),
          due: quickDue,
          done: '',
          tags: quickTags.slice(),
          category: categoryScope || '',
          following: mode === 'follow',
        }),
      ),
    )
  ) {
    const keepTyping = document.activeElement === a;
    clearDraft();
    if (!keepTyping) foldQuick(true);
    added(day, i, '');
  }
};
$('text').oninput = () => {
  $('quick').classList.remove('invalid');
  clearToast();
  saveDraft();
};
$('memo').onclick = () => {
  show(short(day) + ' · 工作备注');
  add(body, 'small', '输入后自动保存到本机。');
  const a = field('textarea', data[day]?.work || '', '补充工作细节…');
  a.style.height = '34vh';
  a.oninput = () => {
    if (commit((d) => ((d[day] ??= blank()).work = a.value), false))
      feedback('已保存到本机 · ' + clock());
  };
  action('完成', () => dismiss(), true);
  action('插入时间', () => {
    a.focus();
    a.setRangeText(clock() + '  ', a.selectionStart, a.selectionStart, 'end');
    a.oninput();
  });
  modal.addEventListener(
    'close',
    () => {
      side();
      $('memoText').textContent = data[day]?.work ? '日备注 •' : '日备注';
    },
    { once: true },
  );
  closeGuard = () => {
    if ((data[day]?.work || '') === a.value) return true;
    fail('备注未保存，请先复制文字或重试。');
    return false;
  };
  a.focus();
};
document.onkeydown = (e) => {
  if (modal.open || e.isComposing) return;
  if (taskActions.current && !taskActions.contains(e.target)) closeTaskMenu();
  if (e.key === 'Escape' && document.body.classList.contains('open')) {
    e.preventDefault();
    setSidebar(false);
  }
  if (e.key === '/' && !e.ctrlKey && !e.altKey && !e.metaKey &&
      !e.target.closest('input,textarea,select,[contenteditable],#taskMenu') &&
      !document.body.classList.contains('open')) {
    e.preventDefault();
    openQuick();
  }
  if (e.key === 'Escape' && !$('quick').hidden && !e.defaultPrevented) {
    e.preventDefault();
    foldQuick(true);
  }
  if (e.ctrlKey && e.key === 'f') {
    e.preventDefault();
    searchRecords();
  }
  if (e.ctrlKey && e.key === 'Enter') {
    e.preventDefault();
    edit(null, false, true);
  }
};
$('week').onclick = () => {
  const start = shift(day, -((dt(day).getDay() + 6) % 7)),
    end = shift(start, 6),
    out = ['工作周报  ' + start + ' 至 ' + end];
  for (let i = 0; i < 7; i++) {
    const s = shift(start, i),
      v = [short(s) + ' ' + wd(s)];
    for (const stage of ['已完成', '跟进中', '待处理']) {
      const arr = tasks
        .filter((t) => (t.done || t.s) === s && Trail.stage(t) === stage)
        .map(
          (t) =>
            '• ' +
            (t.category ? '【' + t.category + '】' : '') +
            t.text +
            (!t.done && t.due ? '（截止 ' + t.due.replace('T', ' ') + '）' : ''),
        );
      if (arr.length) v.push(stage + '任务' + '\n' + arr.join('\n'));
    }
    const progress = tasks.flatMap((t) =>
      (t.history || [])
        .filter((e) => e.type === 'progress' && fmt(new Date(e.at)) === s)
        .map((e) => '• ' + t.text + '　' + e.text),
    );
    if (progress.length) v.push('跟进记录\n' + progress.join('\n'));
    if (data[s]?.work.trim()) v.push(data[s].work);
    if (v.length > 1) out.push(v.join('\n'));
  }
  show('本周工作汇总');
  add(body, 'small', '可以修改预览文字，修改不影响原记录。');
  const a = add(body, 'textarea', out.join('\n\n'));
  a.className = 'field report';
  a.setAttribute('aria-label', '周报预览');
  const initialReport = a.value;
  guardChanges(() => a.value !== initialReport);
  action(
    '复制周报',
    () => {
      a.select();
      navigator.clipboard
        .writeText(a.value)
        .then(() => feedback('周报已复制，可直接粘贴。'))
        .catch(() => fail('请按 Ctrl + C 复制选中的周报。'));
    },
    true,
  );
  action('导出文本', () => download(start + '周报.txt', '\ufeff' + a.value));
};
async function download(name, data) {
  if (window.desktop?.save) {
    const id = stamp;
    feedback('请选择保存位置…');
    try {
      const result = await window.desktop.save(name, data);
      if (id === stamp && modal.open)
        feedback(result.cancel ? '已取消保存' : '文件已保存到 ' + result.path);
    } catch {
      if (id === stamp) fail('文件保存失败，请重试并选择可写目录。');
    }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type: 'application/octet-stream' }));
  a.download = name;
  a.click();
  feedback('已请求下载 ' + name + '，请查看下载列表。');
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
$('backup').onclick = () => {
  show('备份与恢复');
  add(
    body,
    'p',
    '备份包含全部任务、截止时间、完成日期与备注。恢复时跳过已有记录的日期。未提交的快捷输入草稿不会备份。请妥善保管明文文件。',
  );
  action(
    '导出全部备份',
    () => download('工作笔记本-' + now() + '.json', JSON.stringify({ version: 2, data }, null, 2)),
    true,
  );
  action('从备份恢复', () => $('file').click());
  if (window.desktop?.snapshots) {
    add(body, 'p', '自动备份保存在本机，保留最近 30 天，包含草稿。');
    action('自动备份', historyView);
    if (backupError)
      action('重试备份', async () => {
        await backupNow();
        feedback(backupError ? '备份仍未成功' : '已完成自动备份', backupError);
      });
  }
};
$('file').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  const token = stamp;
  try {
    if (f.size > 24 * 1024 * 1024) throw Error('oversized');
    const raw = await f.text();
    if (token !== stamp || !modal.open) return;
    previewRestore(raw);
  } catch {
    if (token !== stamp || !modal.open) return;
    show('无法恢复');
    add(body, 'p', '请使用本程序导出的完整 JSON 文件。');
  }
};
$('alerts').onclick = showAlerts;
window.desktop?.onAlerts?.(showAlerts);
try {
  init();
  runSchedule();
} catch {
  ready = false;
  document.querySelector('main').inert = true;
  show('读取失败');
  add(body, 'p', '原始记录未更改，请检查数据格式与本机存储权限。');
  $('state').textContent = '读取异常';
}
let lastDay = now(),
  lastMinute = clock();
function tick() {
  runSchedule();
  if (!ready || modal.open || taskActions.current || moving) return;
  if (now() !== lastDay) {
    const old = lastDay;
    lastDay = now();
    if (day === old && !$('text').value && !quickDue && !quickTags.length) go(now(), mode);
    else {
      side();
      render();
    }
  }
  if (lastMinute !== clock()) {
    lastMinute = clock();
    // Refresh only when a relative deadline can change. Keep keyboard focus intact.
    if (dueDates.size) {
      if (!document.activeElement?.closest('.entry')) render();
      else lastMinute = '';
    }
    drawQuick();
  }
}
$('file').oncancel = () => feedback('已取消选择文件');
setInterval(tick, 10000);
window.onfocus = tick;
window.addEventListener('beforeunload', () => {
  if (ready && !restoreBusy) backupNow();
});
