'use strict';
const $ = (id) => document.getElementById(id),
  modal = $('modal'),
  body = $('body');
const paths = {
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

  document.querySelectorAll('.entry').forEach((e) => {
    if (e.dataset.s === s && +e.dataset.i === i) spot(e);
  });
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
function flash(e) {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    e.animate(
      [{ boxShadow: 'inset 0 0 0 2px #3a907c' }, { boxShadow: 'inset 0 0 0 2px transparent' }],
      { duration: 520 },
    );
}
window.addEventListener('error', () => fail('操作没有完成，请重试。若仍失败，请先备份记录。'));
window.addEventListener('unhandledrejection', () => fail('操作没有完成，请重试。'));
function grid() {
  $('month').textContent = month.slice(0, 4) + ' 年 ' + +month.slice(5) + ' 月';
  const g = $('grid');
  g.replaceChildren();
  for (const c of '一二三四五六日') add(g, 'span', c);
  const start = month + '-01';
  for (let i = 0; i < (dt(start).getDay() + 6) % 7; i++) add(g, 'i', '');
  for (let i = 0; i < 31; i++) {
    const s = shift(start, i);
    if (!s.startsWith(month)) break;
    const b = add(g, 'button', i + 1, () => switchDay(s));
    b.title = s;
    b.setAttribute('aria-label', s);
    if (s === now()) b.setAttribute('aria-current', 'date');
    b.disabled = !valid(s);
    b.className = [
      s === day ? 'active' : '',
      has(s) || dueDates.has(s) ? 'dot' : '',
      s === now() ? 'today' : '',
    ].join(' ');
  }
}
function side() {
  const q = $('query').value.trim().toLowerCase();
  $('calendar').hidden = !!q;
  paintRecent();
  if (!q) grid();
  const r = $('results');
  r.replaceChildren();
  const arr = [...cache.keys()]
    .filter((s) => has(s) && [s, get(s).work, get(s).plan].some((v) => v.toLowerCase().includes(q)))
    .sort()
    .reverse();
  $('caption').textContent = q ? '搜索结果 · ' + arr.length : '最近记录';
  if (!arr.length) add(r, 'p', q ? '未找到相关记录' : '写下第一条记录后，可在这里回看。');
  for (const s of arr) {
    const d = get(s),
      v = (d.work + ' ' + d.plan).trim().replace(/\s+/g, ' '),
      i = v.toLowerCase().indexOf(q);
    const b = add(r, 'button', s + '  ' + wd(s), () => selectResult(s, q));
    b.classList.toggle('selected', s === day);
    const summary = [
      d.pending ? '待办 ' + d.pending + ' 项' : '',
      d.done ? '已完成 ' + d.done + ' 项' : '',
      d.work.trim() ? '有备注' : '',
    ]
      .filter(Boolean)
      .join('  ·  ');
    add(
      b,
      'div',
      q ? (i > 8 ? '…' : '') + v.slice(Math.max(0, i - 8), Math.max(i, 0) + 70) : summary,
    );
  }
}
function go(s, scope = 'day') {
  if (!valid(s)) {
    fail('日期超出范围');
    return;
  }
  if (draftFailed && !saveDraft()) return;
  setSidebar(false);
  day = s;
  month = s.slice(0, 7);

  $('year').textContent = s.slice(0, 4) + '年';
  $('pickDay').title = s + ' ' + wd(s) + ' · 点击选择日期';
  $('pickDay').setAttribute('aria-label', $('pickDay').title);
  $('pickDay').classList.toggle('otherYear', s.slice(0, 4) !== now().slice(0, 4));
  $('day').textContent = short(s);
  add($('day'), 'span', wd(s));
  const icon = svg('right');
  icon.style.transform = 'rotate(90deg)';
  $('day').append(icon);
  $('prev').disabled = !valid(shift(day, -1));
  $('next').disabled = !valid(shift(day, 1));
  clearToast();
  mode = scope;
  categoryScope = null;
  tagScope = null;
  filter = 0;
  $('all').scrollTop = 0;
  $('finished').scrollTop = 0;
  setSaveStatus('本地自动保存');
  loadDraft();
  render();
  side();
}
$('prev').onclick = () => go(shift(day, -1));
$('next').onclick = () => go(shift(day, 1));
function move(n) {
  const d = dt(month + '-01');
  d.setMonth(d.getMonth() + n);
  if (d.getFullYear() >= 1000 && d.getFullYear() <= 9999) {
    month = fmt(d).slice(0, 7);
    grid();
  }
}
$('back').onclick = () => move(-1);
$('forward').onclick = () => move(1);
let recentOpen = true,
  searchOpen = true;
function setSidebar(open) {
  const was = document.body.classList.contains('open');
  document.body.classList.toggle('open', open);
  $('menu').setAttribute('aria-expanded', open);
  $('menu').title = open ? '收起侧栏 (Esc)' : '展开日历和最近记录';
  if (!open && was) {
    if ($('query').value) {
      $('query').value = '';
      side();
    }
    $('menu').focus({ preventScroll: true });
  }
}
$('menu').onclick = () => setSidebar(!document.body.classList.contains('open'));
$('veil').onclick = $('hideSide').onclick = () => setSidebar(false);
$('foldCal').onclick = () => {
  const e = $('foldCal'),
    collapsed = ($('grid').hidden = !$('grid').hidden);
  e.setAttribute('aria-expanded', !collapsed);
  e.title = collapsed ? '展开日历' : '折叠日历';
  e.setAttribute('aria-label', e.title);
};
function paintRecent() {
  const searching = $('query').value.trim(),
    expanded = searching ? searchOpen : recentOpen;
  $('results').hidden = !expanded;
  $('foldRecent').setAttribute('aria-expanded', expanded);
  $('foldRecent').title = (expanded ? '折叠' : '展开') + (searching ? '搜索结果' : '最近记录');
}
$('foldRecent').onclick = () => {
  if ($('query').value.trim()) searchOpen = !searchOpen;
  else recentOpen = !recentOpen;
  paintRecent();
};
$('query').oninput = () => {
  searchOpen = true;
  side();
};
function switchDay(s) {
  const same = s === day;
  go(s);
  if (same) {
    flash($('pickDay'));
    note(s === now() ? '已切换到今日安排' : '正在查看 ' + s);
  }
}
function selectResult(s, q) {
  go(s);
  if (!q && (get(s).pending || get(s).done)) {
    openDone = true;
    toggleDone();
    flash($('focusDay'));
    return;
  }
  if (q && get(s).work.toLowerCase().includes(q)) {
    $('memo').click();
    const a = body.querySelector('textarea'),
      i = a.value.toLowerCase().indexOf(q);
    a.focus();
    a.setSelectionRange(i, i + q.length);
    feedback('已定位到备注中的关键词');
    return;
  }
  const t = tasks.find(
    (t) => (t.done || t.s) === s && (!q || Trail.searchText(t).toLowerCase().includes(q)),
  );
  if (t) {
    locate(t.s, t.i);
    if (
      q &&
      t.history?.some((e) => e.text.toLowerCase().includes(q)) &&
      !t.text.toLowerCase().includes(q) &&
      !t.memo?.toLowerCase().includes(q)
    )
      edit(t, false, false, true);
    else if (q && t.memo?.toLowerCase().includes(q)) {
      edit(t);
      const i = t.memo.toLowerCase().indexOf(q);
      $('taskMemo').focus();
      $('taskMemo').setSelectionRange(i, i + q.length);
    } else note('已定位到 ' + short(s) + ' 的任务');
  } else if (get(s).work) $('memo').click();
  else note('正在查看 ' + s);
}
function calendar() {
  show('选择日期');
  let m = month;
  const nav = add(body, 'div', '');
  nav.className = 'row';
  const prev = add(nav, 'button', '‹ 上月', () => change(-1)),
    input = add(nav, 'input', ''),
    next = add(nav, 'button', '下月 ›', () => change(1));
  input.className = 'field';
  input.type = 'month';
  input.min = '1000-01';
  input.max = '9999-12';
  input.setAttribute('aria-label', '选择年月');
  const panel = add(body, 'div', '');
  panel.id = 'picker';
  function change(n) {
    const d = dt(m + '-01');
    d.setMonth(d.getMonth() + n);
    if (d.getFullYear() >= 1000 && d.getFullYear() <= 9999) {
      m = fmt(d).slice(0, 7);
      draw();
    }
  }
  function draw() {
    input.value = m;
    panel.replaceChildren();
    prev.disabled = m === '1000-01';
    next.disabled = m === '9999-12';
    for (const v of '一二三四五六日') add(panel, 'span', v);
    for (let i = 0; i < (dt(m + '-01').getDay() + 6) % 7; i++) add(panel, 'i', '');
    for (let i = 0; i < 31; i++) {
      const s = shift(m + '-01', i);
      if (!s.startsWith(m)) break;
      const btn = add(panel, 'button', i + 1, () => {
        modal.close();
        switchDay(s);
      });
      btn.disabled = !valid(s);
      btn.title = s;
      btn.setAttribute('aria-label', s);
      if (s === now()) btn.setAttribute('aria-current', 'date');
      btn.className = [
        day === s ? 'active' : '',
        has(s) || dueDates.has(s) ? 'dot' : '',
        s === now() ? 'today' : '',
      ].join(' ');
    }
  }
  input.oninput = () => {
    if (input.value && input.validity.valid) {
      m = input.value;
      draw();
    }
  };
  draw();
  action(
    '回到今天',
    () => {
      modal.close();
      switchDay(now());
    },
    true,
  );
  action('取消', () => modal.close());
}
$('today').onclick = () => switchDay(now());
$('month').onclick = calendar;
$('pickDay').onclick = calendar;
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
function dueLabel(t) {
  if (!t.due) return ['无截止时间', 'unset'];
  const date = t.due.slice(0, 10),
    time = t.due.slice(11),
    late = t.due.slice(0, 16) < now() + 'T' + clock();
  const label =
    date === now()
      ? '今天'
      : date === shift(now(), 1)
        ? '明天'
        : date.slice(0, 4) === now().slice(0, 4)
          ? date.slice(5)
          : date;
  return [
    (late ? '逾期 · ' : '') + label + ' ' + time,
    late ? 'late' : date === now() ? 'soon' : '',
  ];
}
let mode = 'all',
  openDone = true,
  filter = 0,
  quickDue = '';
// “Today” in the due filter is the real local date, independent of the selected calendar day.
const filters = ['全部期限', '已逾期', '今天截止', '未设期限'];
function included(t, i) {
  return (
    !i ||
    (i === 1 && dueLabel(t)[1] === 'late') ||
    (i === 2 && t.due.startsWith(now())) ||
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
  flash($(m === 'all' ? 'every' : m === 'follow' ? 'following' : 'focusDay'));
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
$('summary').onclick = filterPanel;
// Text inputs match :focus-visible even after a mouse click.
document.addEventListener(
  'keydown',
  (e) => {
    if (
      ['Tab', 'F10', 'ContextMenu'].includes(e.key) ||
      (e.key.startsWith('Arrow') && e.target.closest('#taskMenu, .more'))
    )
      document.body.classList.add('keyFocus');
  },
  true,
);
document.addEventListener('pointerdown', () => document.body.classList.remove('keyFocus'), true);
const taskMenu = $('taskMenu');
let menuRow = null;
function closeTaskMenu(restore = false) {
  if (!menuRow) return;
  collapsePanel();
  const trigger = menuRow.querySelector('.more');
  menuRow.classList.remove('menuOpen');
  menuRow = null;
  trigger.setAttribute('aria-expanded', 'false');
  taskMenu.hidden = true;
  taskMenu.replaceChildren();
  if (restore && trigger.isConnected) trigger.focus({ preventScroll: true });
}
function removeTask(t) {
  const removed = data[t.s].items[t.i];
  if (commit((d) => d[t.s].items.splice(t.i, 1))) {
    modal.close();
    note(
      '任务已删除',
      undoFor((d) => d[t.s].items.splice(t.i, 0, removed)),
    );
  }
}
function confirmRemove(t) {
  show('确定删除这项任务？');
  add(body, 'div', t.text).className = 'removeText';
  add(body, 'p', (t.repeat ? '删除后同时停止后续重复。' : '') + '6 秒内可点击提示中的「撤销」。');
  const cancel = action('取消', () => modal.close());
  action('确认删除', () => removeTask(t), true).classList.add('removeConfirm');
  cancel.focus();
}
// Keep the flyout inside the menu for pointer, scroll and keyboard events.
let activePanel = null,
  menuTimer;
const menuButtons = (panel) =>
  [...panel.querySelectorAll('button:enabled')].filter(
    (b) => b.closest('[role="menu"]') === panel && !b.hidden,
  );
function collapsePanel(restore = false) {
  clearTimeout(menuTimer);
  if (!activePanel) return;
  const { panel, trigger } = activePanel;
  activePanel = null;
  panel.hidden = true;
  trigger.setAttribute('aria-expanded', 'false');
  taskMenu.classList.remove('nested');
  if (restore) trigger.focus({ preventScroll: true });
}
function placeMenu(x, y) {
  const gap = 8;
  const w = taskMenu.offsetWidth,
    h = taskMenu.offsetHeight;
  const reserve = parseFloat(getComputedStyle(taskMenu).getPropertyValue('--fly-width')) + 6;
  const last = innerWidth - gap - w;
  const compact = last - gap < reserve;
  taskMenu.classList.toggle('compact', compact);
  // Reserve space for the second level before the user moves the pointer.
  let left = Math.max(gap, Math.min(x, last));
  if (!compact && left < gap + reserve && left > last - reserve)
    left = left < last / 2 ? last - reserve : gap + reserve;
  taskMenu.style.left = left + 'px';
  taskMenu.style.top =
    Math.max(
      gap,
      Math.min(innerHeight - h - gap, y + h + gap > innerHeight && y >= h + gap ? y - h : y),
    ) + 'px';
}
function subMenu(id, icon, label) {
  const trigger = add(taskMenu, 'button', label);
  trigger.tabIndex = -1;
  trigger.dataset.group = id;
  trigger.setAttribute('role', 'menuitem');
  trigger.setAttribute('aria-haspopup', 'menu');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.prepend(svg(icon));
  const arrow = svg('right');
  arrow.classList.add('arrow');
  trigger.append(arrow);
  const panel = add(taskMenu, 'div', '');
  panel.className = 'fly';
  panel.id = 'task-' + id;
  panel.setAttribute('role', 'menu');
  panel.setAttribute('aria-label', label);
  trigger.setAttribute('aria-controls', panel.id);
  panel.hidden = true;
  const back = add(panel, 'button', '返回', () => collapsePanel(true));
  back.prepend(svg('left'));
  back.className = 'back';
  back.tabIndex = -1;
  back.setAttribute('role', 'menuitem');
  panel.onpointerenter = () => clearTimeout(menuTimer);
  function expand(keyboard) {
    clearTimeout(menuTimer);
    if (!trigger.isConnected) return;
    if (activePanel?.panel !== panel) {
      collapsePanel();
      const compact = taskMenu.classList.contains('compact');
      const root = taskMenu.getBoundingClientRect();
      const rect = trigger.getBoundingClientRect();
      activePanel = { trigger, panel };
      trigger.setAttribute('aria-expanded', 'true');
      back.hidden = !compact;
      panel.hidden = false;
      panel.scrollTop = 0;
      if (compact) {
        taskMenu.classList.add('nested');
        taskMenu.scrollTop = 0;
      } else {
        const x =
          root.right + 6 + panel.offsetWidth <= innerWidth - 8
            ? root.right + 6
            : root.left - 6 - panel.offsetWidth;
        panel.style.left = x + 'px';
        panel.style.top =
          Math.max(8, Math.min(rect.top - 7, innerHeight - panel.offsetHeight - 8)) + 'px';
      }
    }
    if (keyboard || taskMenu.classList.contains('compact'))
      panel.querySelector('button:enabled:not(.back)').focus({ preventScroll: true });
    else trigger.focus({ preventScroll: true });
  }
  trigger.onclick = (e) => expand(e.detail === 0);
  trigger.onpointerenter = (e) => {
    clearTimeout(menuTimer);
    if (e.pointerType === 'mouse' && !taskMenu.classList.contains('compact'))
      menuTimer = setTimeout(() => expand(false), 140);
  };
  trigger.onpointerleave = () => clearTimeout(menuTimer);
  return panel;
}

function openTaskMenu(r, t, x, y) {
  closeTaskMenu();
  menuRow = r;
  r.classList.add('menuOpen');
  r.querySelector('.more').setAttribute('aria-expanded', 'true');
  function item(parent, id, icon, label, fn) {
    const b = add(parent, 'button', label, () => {
      closeTaskMenu(true);
      fn();
    });
    b.setAttribute('role', 'menuitem');
    b.tabIndex = -1;
    b.dataset.op = id;
    b.prepend(svg(icon));
    if (parent === taskMenu) {
      b.onpointerenter = () => {
        clearTimeout(menuTimer);
        if (activePanel) menuTimer = setTimeout(() => collapsePanel(true), 220);
      };
      b.onpointerleave = () => clearTimeout(menuTimer);
    }
    return b;
  }
  item(taskMenu, 'edit', 'pen', '修改任务', () => edit(t));
  item(taskMenu, 'flow', 'branch', '子任务流程', () => edit(t, false, false, 'flow'));
  item(taskMenu, 'history', 'history', '记录进展', () => edit(t, false, false, true)).title =
    '记录进展 / 处理时间线';
  add(taskMenu, 'hr', '');
  item(
    taskMenu,
    'toggle',
    t.done ? 'loop' : 'check',
    t.steps?.length
      ? t.done
        ? '查看完成步骤'
        : '推进当前步骤'
      : t.done
        ? '恢复为待办'
        : '标记完成',
    () => r.querySelector('.check').click(),
  );
  if (!t.done && !t.steps?.length)
    item(taskMenu, 'follow', 'follow', t.following ? '转回待处理' : '转为跟进中', () =>
      toggleFollow(t),
    );
  const dates = t.done ? taskMenu : subMenu('date', 'clock', '截止与延期');
  item(dates, 'due', 'clock', t.due ? '修改截止时间' : '设置截止时间', () => deadline(t));
  if (!t.done) {
    add(dates, 'hr', '');
    delayChoices(dates, t, true);
    item(dates, 'delay', 'delay', '自定义延期', () => delayDialog(t));
  }
  add(taskMenu, 'hr', '');
  const extra = subMenu('extra', 'dots', '更多操作');
  item(extra, 'tags', 'tag', '编辑标签', () => editTags(t));
  if (!t.done) {
    item(extra, 'pin', 'pin', t.pinned ? '取消任务置顶' : '置顶任务', () => changePin(t));
    const peers = tiedTasks(t),
      pos = positionOf(peers, t);
    for (const [id, label, step, key] of [
      ['up', '上移', -1, '↑'],
      ['down', '下移', 1, '↓'],
    ]) {
      const button = item(extra, id, id, label, () => stepTask(t, step));
      add(button, 'small', 'Alt + ' + key);
      button.disabled = !peers[pos + step];
      button.title = button.disabled
        ? peers.length === 1
          ? '仅可移动置顶状态和期限相同的待办'
          : step < 0
            ? '已是本组第一项'
            : '已是本组最后一项'
        : '同一优先级内调整顺序';
    }
  }
  item(extra, 'copy', 'copy', '复制任务内容', async () => {
    try {
      await navigator.clipboard.writeText(t.text);
      note('任务内容已复制');
    } catch {
      fail('无法复制，请打开任务后手动复制。');
    }
  });
  add(extra, 'hr', '');
  item(extra, 'delete', 'trash', '删除任务', () => confirmRemove(t)).className = 'remove';

  taskMenu.hidden = false;
  taskMenu.scrollTop = 0;
  placeMenu(x, y);
  taskMenu.firstElementChild.focus({ preventScroll: true });
}
document.addEventListener(
  'pointerdown',
  (e) => {
    if (
      menuRow &&
      !taskMenu.contains(e.target) &&
      !(e.button === 0 && menuRow.querySelector('.more').contains(e.target))
    )
      closeTaskMenu();
  },
  true,
);
document.addEventListener(
  'scroll',
  (e) => {
    if (!menuRow) return;
    if (!taskMenu.contains(e.target)) closeTaskMenu();
    else if (e.target === taskMenu && activePanel && !taskMenu.classList.contains('compact'))
      collapsePanel(true);
  },
  true,
);
window.addEventListener('resize', () => closeTaskMenu());
window.addEventListener('blur', () => closeTaskMenu());
taskMenu.oncontextmenu = (e) => e.preventDefault();
taskMenu.onkeydown = (e) => {
  if (
    !['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Escape', 'Tab'].includes(
      e.key,
    )
  )
    return;
  e.preventDefault();
  e.stopPropagation();
  clearTimeout(menuTimer);
  const focused = document.activeElement;
  const panel = focused.closest('[role="menu"]') || taskMenu;
  if (e.key === 'Tab') return closeTaskMenu(true);
  if (e.key === 'Escape' || e.key === 'ArrowLeft') {
    if (activePanel) collapsePanel(true);
    else if (e.key === 'Escape') closeTaskMenu(true);
    return;
  }
  if (e.key === 'ArrowRight') {
    if (focused.dataset.group) focused.click();
    return;
  }
  if (panel === taskMenu) collapsePanel();
  const buttons = menuButtons(panel),
    n = buttons.length,
    i = buttons.indexOf(focused);
  buttons[
    e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + n) % n
  ].focus();
};
// Keep storage addresses (record date and array index) unchanged. Only the
// visible members trade positions, even when a day filter hides other tasks.
function positionOf(list, t) {
  return list.findIndex((x) => x.s === t.s && x.i === t.i);
}
function samePriority(a, b) {
  return !!a && !!b && !!a.pinned === !!b.pinned && a.due === b.due;
}
function tiedTasks(t) {
  return tasks.filter((x) => samePriority(x, t) && inScope(x) && included(x, filter));
}
function moveTask(t, to) {
  const group = tasks.filter((x) => samePriority(x, t));
  const visible = tiedTasks(t);
  const from = positionOf(visible, t);
  if (from < 0 || from === to || !visible[to]) return;
  const slots = [];
  group.forEach((x, i) => {
    if (inScope(x) && included(x, filter)) slots.push(i);
  });
  visible.splice(from, 1);
  visible.splice(to, 0, t);
  const reordered = group.slice();
  slots.forEach((slot, i) => {
    reordered[slot] = visible[i];
  });
  if (
    !commit((d) => {
      reordered.forEach((x, position) => {
        d[x.s].items[x.i].order = position;
      });
    })
  )
    return;
  locate(t.s, t.i);
  const moved = $('all').querySelector('[data-s="' + t.s + '"][data-i="' + t.i + '"]');
  moved?.querySelector('.label')?.focus({ preventScroll: true });
  note(
    '已移至' + (t.due ? '相同截止时间' : '无期限') + '组第 ' + (to + 1) + ' 位',
    undoFor((d) => {
      for (const x of group) setOrder(d[x.s].items[x.i], x.order);
    }),
  );
}
function stepTask(t, step) {
  const visible = tiedTasks(t);
  const pos = positionOf(visible, t);
  if (pos < 0) return;
  if (!visible[pos + step]) {
    note(
      visible.length === 1
        ? '没有置顶状态和期限相同的其他待办'
        : step < 0
          ? '已是本组第一项'
          : '已是本组最后一项',
    );
    return;
  }
  moveTask(t, pos + step);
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
      const peers = tiedTasks(t);
      moving = { task: t, row: r, peers, from: positionOf(peers, t) };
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
    if (!samePriority(t, moving.task) || moving.task === t) return;
    const target = positionOf(moving.peers, t);
    if (target < 0) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    targetRow = r;
    r.classList.add(target < moving.from ? 'drop-before' : 'drop-after');
  };
  r.ondragleave = (e) => {
    if (targetRow === r && !r.contains(e.relatedTarget)) clearTarget();
  };
  r.ondrop = (e) => {
    if (!moving) return;
    e.preventDefault();
    const { task, peers } = moving;
    endMove();
    const to = positionOf(peers, t);
    if (to >= 0) moveTask(task, to);
  };
}
window.addEventListener('dragend', endMove);
window.addEventListener('blur', endMove);

function row(parent, t, all, canMove) {
  const r = add(parent, 'div', '');
  r.className = 'entry';
  r.dataset.s = t.s;
  r.dataset.i = t.i;
  if (all) wireMove(r, t, canMove);
  const c = add(r, 'button', '', () => {
    if (t.steps?.length) {
      edit(t, false, false, 'flow');
      feedback(
        t.done
          ? '如需重新处理，可退回最后一步。'
          : '请先完成当前步骤，全部完成后主任务会自动完成。',
      );
      return;
    }
    const dest = mode === 'day' ? day : now();
    const old = data[t.s].items[t.i];
    if (
      commit((d) => {
        const item = d[t.s].items[t.i];
        item.done = t.done ? '' : dest;
        Trail.record(old, item);
      })
    ) {
      locate(t.s, t.i);
      note(
        t.done
          ? '已恢复到 ' + short(t.s) + ' 的待完成任务'
          : '已记入 ' + short(dest) + ' 的已完成任务',
        undoFor((d) => (d[t.s].items[t.i] = old)),
      );
    }
  });
  c.title = t.done ? '恢复为待完成' : '标记完成，记入 ' + (mode === 'day' ? day : now());
  c.setAttribute('aria-label', c.title + ' · ' + t.text);
  c.className = 'check' + (t.done ? ' done' : '');
  c.setAttribute('role', 'checkbox');
  c.setAttribute('aria-checked', !!t.done);
  const info = add(r, 'div', '');
  info.className = 'taskInfo grow';
  const titleRow = add(info, 'div', '');
  titleRow.className = 'taskTitle';
  const b = add(titleRow, 'button', t.text, () =>
    edit(t, false, false, mode === 'follow' && t.steps?.length ? 'flow' : false),
  );
  b.className = 'label';
  inlineTags(titleRow, t);
  b.title = '点击编辑' + (t.due ? ' · 截止 ' + t.due.replace('T', ' ') : '');
  if (all && t.pinned) {
    r.classList.add('pinnedTask');
    const mark = add(r, 'button', '', () => changePin(t));
    mark.className = 'pinMark';
    mark.title = '取消任务置顶';
    mark.setAttribute('aria-label', mark.title);
    mark.append(svg('pin'));
    r.insertBefore(mark, info);
  }
  if (
    t.category ||
    t.memo ||
    (!t.done && t.following) ||
    t.repeat ||
    (!t.done && t.remind !== undefined)
  ) {
    const details = add(info, 'span', '');
    details.className = 'taskMeta';
    if (!t.done && t.following) {
      const badge = add(details, 'button', '跟进中', () => edit(t, false, false, 'flow'));
      badge.className = 'followTag';
      badge.title = '打开子任务流程，确认对方进度';
    }
    if (t.category) details.append(categoryTag(t.category));
    if (t.memo) {
      const badge = add(details, 'span', '');
      badge.className = 'memoBadge';
      badge.title = '有任务备注';
      badge.append(svg('memo'));
      badge.setAttribute('aria-label', '有任务备注');
    }
    if (t.repeat) {
      details.append(svg('loop'));
      add(details, 'span', Schedule.periods[t.repeat.period] + ' · 下次 ' + short(t.repeat.next));
    }
    if (!t.done && t.remind !== undefined) {
      details.append(svg('bell'));
      add(details, 'span', t.remind ? '提前 ' + t.remind + ' 分钟' : '截止时提醒');
    }
  }
  if (all) {
    if (t.s !== day) {
      const tag = add(r, 'button', short(t.s) + ' 记录', () => {
        go(t.s);
        locate(t.s, t.i);
      });
      tag.className = 'source';
      tag.dataset.weekday = dt(t.s).getDay();
      tag.title = '查看记录日 ' + t.s + ' · ' + wd(t.s);
    }
    const [text, style] = dueLabel(t),
      e = add(r, 'button', text, () => deadline(t));
    e.className = 'due ' + style;
    e.title = '设置截止时间';
    e.prepend(svg('clock'));
  }
  const trail = add(r, 'button', '', () => edit(t, false, false, true));
  trail.className = 'trailJump';
  trail.title = '记录进展 / 处理时间线';
  trail.setAttribute('aria-label', '处理时间线 · ' + t.text);
  trail.append(svg('history'));
  if (t.history?.some((e) => e.type === 'progress')) trail.classList.add('hasProgress');
  const more = add(r, 'button', '•••', () => {
    if (r === menuRow) {
      closeTaskMenu(true);
      return;
    }
    const rect = more.getBoundingClientRect();
    openTaskMenu(r, t, rect.right - 190, rect.bottom + 3);
  });
  more.className = 'more';
  more.title = '更多操作 · 也可右键点击任务';
  more.setAttribute('aria-label', '更多操作 · ' + t.text);
  more.setAttribute('aria-controls', 'taskMenu');
  more.setAttribute('aria-haspopup', 'menu');
  more.setAttribute('aria-expanded', 'false');
  r.oncontextmenu = (e) => {
    e.preventDefault();
    if (e.clientX || e.clientY) openTaskMenu(r, t, e.clientX, e.clientY);
    else more.click();
  };
  r.onkeydown = (e) => {
    if (all && e.altKey && !e.ctrlKey && ['ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      e.stopPropagation();
      stepTask(t, e.key === 'ArrowUp' ? -1 : 1);
      return;
    }
    if (e.target === more && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      e.stopPropagation();
      more.click();
      if (e.key === 'ArrowUp') menuButtons(taskMenu).at(-1).focus({ preventScroll: true });
      return;
    }
    if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
      e.preventDefault();
      e.stopPropagation();
      more.click();
    }
  };
  r.onclick = (e) => {
    if (!e.target.closest('button')) edit(t);
  };
}
function render() {
  endMove();
  closeTaskMenu();
  const pending = tasks.filter((t) => !t.done && categoryMatches(t)),
    following = pending.filter((t) => t.following),
    daily = pending.filter(onDay),
    done = tasks.filter((t) => t.done === day && categoryMatches(t));
  const scope = mode === 'all' ? pending : mode === 'follow' ? following : daily,
    shown = scope.filter((t) => included(t, filter));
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
    list.replaceChildren();
    if (!arr.length) {
      if (list.id === 'finished') {
        add(list, 'button', '还没有完成记录，点击补记', () => edit(null, true)).className = 'empty';
      } else {
        const b = add(list, 'button', '', () => {
          if (filter || categoryScope !== null || tagScope !== null) {
            categoryScope = null;
            tagScope = null;
            filter = 0;
            render();
            note('已清除筛选');
          } else edit(null, false, true);
        });
        b.className = 'empty';
        const narrowed = filter || categoryScope !== null || tagScope !== null;
        b.append(svg(narrowed ? 'search' : 'flag'));
        add(
          b,
          'strong',
          narrowed
            ? '没有符合条件的任务'
            : mode === 'follow'
              ? '暂时没有跟进中的任务'
              : mode === 'day'
                ? '当天暂无安排'
                : done.length
                  ? '待办已清空'
                  : '从第一项任务开始',
        );
        if (!narrowed)
          add(
            b,
            'small',
            mode === 'follow'
              ? '右键待办可转为跟进中，也可在这里直接添加'
              : '在上方输入后按回车，或点这里填写详情',
          );
        add(b, 'span', narrowed ? '清除筛选' : mode === 'day' ? '＋ 添加当天任务' : '＋ 添加任务');
      }
    }
    arr.forEach((t, i) =>
      row(list, t, list.id === 'all', samePriority(arr[i - 1], t) || samePriority(arr[i + 1], t)),
    );
    list.scrollTop = pos;
  }
  $('memo').textContent = data[day]?.work ? '日备注 •' : '日备注';
  const late = scope.filter((t) => dueLabel(t)[1] === 'late').length;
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
    : '按标签、分类和期限筛选';
  $('summary').setAttribute('aria-label', $('summary').title);
  $('summary').classList.toggle('active', !!activeFilter);
  $('text').placeholder =
    mode === 'follow'
      ? '添加跟进任务'
      : day === now()
        ? '输入任务，回车添加'
        : '添加到 ' + short(day);
}
$('finished').onclick = (e) => {
  if (e.target === $('finished')) edit(null, true);
};
$('all').onclick = (e) => {
  if (e.target === $('all')) edit(null, false, true);
};
$('quick').onclick = (e) => {
  if (e.target === $('quick')) $('text').focus();
};
function field(tag, value, placeholder) {
  const e = add(body, tag, '');
  e.className = 'field';
  e.value = value;
  e.placeholder = placeholder;
  return e;
}
function dates(initial = '') {
  const rel = add(body, 'div', '');
  rel.className = 'relative';
  add(rel, 'label', '从现在起').htmlFor = 'amount';
  const amount = add(rel, 'input', '');
  amount.id = 'amount';
  amount.type = 'number';
  amount.min = '1';
  amount.step = '1';
  amount.placeholder = '输入数值';
  amount.setAttribute('aria-label', '相对时间数值');
  const hours = add(rel, 'button', '小时后', () => apply('h')),
    days = add(rel, 'button', '天后', () => apply('d'));
  hours.id = 'hours';
  days.id = 'days';
  const none = add(rel, 'button', '不设期限', () => {
    set('');
    fixed();
    flash(none);
  });
  none.id = 'noDue';
  const preview = add(body, 'div', '');
  preview.className = 'relStatus';
  preview.hidden = true;
  preview.setAttribute('aria-live', 'polite');
  const group = add(body, 'div', '');
  group.className = 'row times';
  const l = add(group, 'label', '截止日期'),
    date = add(l, 'input', '');
  date.type = 'date';
  date.className = 'field';
  date.min = '1000-01-02';
  date.max = '9999-12-30';
  const l2 = add(group, 'label', '时间'),
    time = add(l2, 'input', '');
  time.type = 'time';
  time.className = 'field';
  let unit = '',
    invalid = false,
    previous = initial;
  function getValue() {
    return date.value && time.value ? date.value + 'T' + time.value : '';
  }
  function set(v) {
    date.value = v.slice(0, 10);
    time.value = v.slice(11, 16);
    paint();
  }
  function paint() {
    none.setAttribute(
      'aria-pressed',
      !unit && !date.value && !time.value && !date.validity.badInput && !time.validity.badInput,
    );
    hours.setAttribute('aria-pressed', unit === 'h');
    days.setAttribute('aria-pressed', unit === 'd');
  }
  function fixed() {
    unit = '';
    amount.value = '';
    amount.classList.remove('invalid');
    invalid = false;
    preview.hidden = true;
    feedback('');
    previous = getValue();
    paint();
  }
  function apply(which) {
    if (!unit) previous = getValue();
    unit = which;
    if (!amount.value && !amount.validity.badInput) {
      amount.value = '1';
      amount.focus();
      amount.select();
    }
    const n = amount.valueAsNumber,
      d = new Date();
    if (unit === 'h') d.setTime(d.getTime() + n * 3600000);
    else d.setDate(d.getDate() + n);
    invalid = !Number.isSafeInteger(n) || n < 1 || !valid(fmt(d));
    amount.classList.toggle('invalid', invalid);
    preview.classList.toggle('warn', invalid);
    preview.hidden = false;
    feedback('');
    if (invalid) {
      preview.textContent = '请填写大于 0 的整数，截止日期不能超过 9999 年。';
      set(previous);
      return;
    }
    const target = fmt(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    set(target);
    preview.textContent =
      n +
      (unit === 'h' ? ' 小时后' : ' 天后') +
      '　→　' +
      target.replace('T', ' ') +
      '　' +
      wd(fmt(d));
  }
  amount.onfocus = () => amount.select();
  amount.oninput = () => {
    if (!amount.value && !amount.validity.badInput) {
      set(previous);
      fixed();
      return;
    }
    apply(unit || 'h');
  };
  date.oninput = () => {
    if (date.value && !time.value) time.value = '18:00';
    if (!date.value && !date.validity.badInput) time.value = '';
    fixed();
  };
  time.oninput = () => {
    if (time.value && !date.value) date.value = now();
    fixed();
  };
  set(initial);
  return {
    value: getValue,
    check() {
      if (invalid) {
        amount.focus();
        return false;
      }
      if (
        date.validity.badInput ||
        !date.validity.valid ||
        time.validity.badInput ||
        !time.validity.valid ||
        !!date.value !== !!time.value
      ) {
        fail('请选择完整的日期和时间，或点击「不设期限」。');
        return false;
      }
      return true;
    },
  };
}
// Relative choices are resolved once when selected, not again at submit time.
function drawQuick() {
  const b = $('deadline'),
    icon = svg('clock');
  b.textContent = quickDue ? dueLabel({ due: quickDue })[0] : '截止时间';
  b.prepend(icon);
  b.classList.toggle('set', !!quickDue);
  b.title = quickDue ? '点击修改或清除截止时间' : '设置截止时间';
}
function deadline(t = null) {
  show('设置截止时间');
  add(
    body,
    'p',
    t ? t.text.slice(0, 90) : $('text').value.slice(0, 90) || '为即将添加的任务设置时间。',
  );
  if (t && !t.done) delayChoices(body, t);
  const initial = t ? t.due : quickDue;
  const picker = dates(initial);
  if (t?.repeat) add(body, 'small', '在此只调整本次期限。修改重复计划请使用“修改任务”。');
  guardChanges(() => picker.value() !== initial || !picker.check());
  action(
    t ? '保存时间' : '确定',
    () => {
      if (!picker.check()) return;
      const due = picker.value();
      if (t) {
        const old = data[t.s].items[t.i];
        if (
          !commit((d) => {
            const item = d[t.s].items[t.i];
            if (item.due !== due) delete item.order;
            item.due = due;
            if (!due) delete item.remind;
            Trail.record(old, item);
          })
        )
          return;
        modal.close();
        if (!included({ ...t, due }, filter)) {
          filter = 0;
          render();
        }
        locate(t.s, t.i);
        note(
          due ? '截止时间已更新，任务已重新排序' : '已清除截止时间',
          undoFor((d) => {
            d[t.s].items[t.i] = old;
          }),
        );
      } else {
        quickDue = due;
        drawQuick();
        modal.close();
        $('text').focus();
        if (saveDraft()) note(due ? '时间已选，点击「添加」保存任务' : '已取消截止时间');
      }
    },
    true,
  );
  action('取消', dismiss);
}
function added(s, i, done, editing = false) {
  const t = data[s].items[i];
  if (!done && !included(t, filter)) {
    filter = 0;
    render();
  }
  locate(s, i);
  note(
    editing
      ? '修改已保存'
      : done
        ? '已补记到 ' + short(done) + ' 的已完成任务'
        : '已添加到 ' + short(s) + ' 的待完成任务',
  );
}
window.addEventListener('beforeunload', (event) => {
  if ((draftFailed && !saveDraft()) || (modal.open && closeGuard && !closeGuard())) {
    event.preventDefault();
    event.returnValue = false;
  }
});
function guardChanges(changed) {
  let discard;
  closeGuard = () => {
    if (!changed()) return true;
    feedback('内容已修改。请确认是否放弃当前修改。', true);
    if (!discard) discard = action('放弃修改', () => modal.close());
    return false;
  };
}
function edit(t = null, finished = false, quick = false, history = false) {
  const s = t?.s || day,
    initial = t?.text || (quick ? $('text').value : ''),
    initialDue = t?.due ?? (quick ? quickDue : '');
  show(t ? '编辑任务' : finished ? '补记已完成任务' : '新增任务');
  add(body, 'small', '记录日期 · ' + s + (t?.done ? '　完成日期 · ' + t.done : ''));
  const a = field('textarea', initial, '写下任务内容…');
  a.setAttribute('aria-label', '任务内容');
  a.oninput = () => {
    a.classList.remove('invalid');
    feedback('');
  };
  const labels = tagPicker(body, t ? t.tags || [] : quick ? quickTags : []);
  const profile = trackingEditor(t, finished, history, a);
  const picker = dates(initialDue);
  const options = taskOptions(t, s, picker);
  const submit = action(
    t ? '保存修改' : '添加任务',
    () => {
      if (!profile.prepare()) {
        profile.activate('flow');
        return;
      }
      if (!a.value.trim()) {
        profile.activate(false);
        a.classList.add('invalid');
        fail('请先填写任务内容。');
        a.focus();
        return;
      }
      if (!picker.check()) {
        profile.activate(false);
        return;
      }
      const entry = {
        text: a.value.trim(),
        due: picker.value(),
        done: t?.done || (finished ? s : ''),
      };
      if (!options.apply(entry)) {
        profile.activate(false);
        return;
      }
      if (
        profile.isHistory() &&
        !labels.changed() &&
        !profile.changed() &&
        !options.changed() &&
        a.value === initial &&
        picker.value() === initialDue
      ) {
        fail('请填写一条进展，或调整任务状态后再保存。');
        profile.progress.focus();
        return;
      }
      entry.tags = labels.value();
      if (!entry.tags) {
        profile.activate(false);
        return;
      }
      profile.apply(entry);
      const i = t ? t.i : data[s]?.items.length || 0;
      if (
        commit((d) => {
          const v = (d[s] ??= blank());
          if (t) {
            if (t.due === entry.due) setOrder(entry, t.order);
            v.items[t.i] = entry;
          } else v.items.push(entry);
        })
      ) {
        modal.close();
        if (quick) clearDraft();
        added(s, i, entry.done, !!t);
        if (profile.isFlow()) {
          const result = Flow.hint(entry.steps || []);
          note(entry.done ? '流程完成，主任务已完成' : result ? result.slice(0, 60) : '流程已保存');
        } else if (profile.progress.value.trim()) note('进展已保存到处理时间线');
      }
    },
    true,
  );
  a.onkeydown = (e) => {
    if (!e.isComposing && e.ctrlKey && e.key === 'Enter') {
      e.preventDefault();
      submit.click();
    }
  };
  const insertButton = action('插入时间', () => {
    if (profile.isFlow()) return;
    if (profile.isHistory()) {
      const p = profile.progress;
      p.focus();
      p.setRangeText(clock() + '  ', p.selectionStart, p.selectionStart, 'end');
      return;
    }
    a.focus();
    a.setRangeText(clock() + '  ', a.selectionStart, a.selectionStart, 'end');
    a.oninput();
  });
  insertButton.className = 'detailOnly';
  action('取消', () => dismiss());
  if (t) {
    let armed = false;
    const del = action('删除', () => {
      if (!armed) {
        armed = true;
        del.textContent = '确认删除';
        del.classList.add('primary');
        feedback(
          t.repeat
            ? '确认删除会停止后续重复任务。'
            : '确定删除这个任务吗？再次点击「确认删除」才会移除。',
          true,
        );
        const back = action('保留任务', () => {
          armed = false;
          del.textContent = '删除';
          del.classList.remove('primary');
          back.remove();
          feedback('已取消删除');
        });
        return;
      }
      removeTask(t);
    });
    del.className = 'danger';
  }
  guardChanges(
    () =>
      labels.changed() ||
      profile.changed() ||
      options.changed() ||
      a.value !== initial ||
      picker.value() !== initialDue ||
      !picker.check(),
  );
  profile.finish();
  profile.progress.onkeydown = profile.memo.onkeydown = a.onkeydown;
  if (!history) {
    a.focus();
    a.setSelectionRange(a.value.length, a.value.length);
  }
}
$('create').onclick = () => edit(null, false, true);
$('wt').parentNode.onclick = (e) => {
  if (!e.target.closest('button')) edit(null, false, true);
};
$('wt').title = '新建任务';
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
    clearDraft();
    a.focus();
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
      $('memo').textContent = data[day]?.work ? '日备注 •' : '日备注';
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
  if (menuRow && !taskMenu.contains(e.target)) closeTaskMenu();
  if (e.key === 'Escape' && document.body.classList.contains('open')) {
    e.preventDefault();
    setSidebar(false);
  }
  if (e.ctrlKey && e.key === 'f') {
    e.preventDefault();
    setSidebar(true);
    searchOpen = true;
    paintRecent();
    $('query').focus();
    $('query').select();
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
  if (!ready || modal.open || menuRow || moving) return;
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
    // Avoid rebuilding the list while a keyboard user is operating a task.
    if (!document.activeElement?.closest('.entry')) render();
    else lastMinute = '';
    drawQuick();
  }
}
$('file').oncancel = () => feedback('已取消选择文件');
setInterval(tick, 10000);
window.onfocus = tick;
window.addEventListener('beforeunload', () => {
  if (ready && !restoreBusy) backupNow();
});
