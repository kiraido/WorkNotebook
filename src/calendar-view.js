'use strict';

function createCalendarView() {
  function grid() {
    $('month').textContent = month.slice(0, 4) + ' 年 ' + +month.slice(5) + ' 月';
    drawMonth($('grid'), month, switchDay);
  }
  function drawMonth(g, month, chooseDate) {
    g.replaceChildren();
    for (const c of '一二三四五六日') add(g, 'span', c);
    const start = month + '-01';
    for (let i = 0; i < (dt(start).getDay() + 6) % 7; i++) add(g, 'i', '');
    for (let i = 0; i < 31; i++) {
      const s = shift(start, i);
      if (!s.startsWith(month)) break;
      const b = add(g, 'button', i + 1, () => chooseDate(s));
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
  function matches(s, q) {
    if (!has(s)) return false;
    if (!q || s.includes(q)) return true;
    const record = get(s);
    // The daily cache is replaced by index() after edits.
    record.search ??= (record.work + '\n' + record.plan).toLowerCase();
    return record.search.includes(q);
  }
  function side() {
    if (!document.body.classList.contains('open')) return;
    const q = $('query').value.trim().toLowerCase();
    $('calendar').hidden = !!q;
    paintRecent();
    if (!q) grid();
    const r = $('results');
    r.replaceChildren();
    const arr = [...cache.keys()]
      .filter((s) => matches(s, q))
      .sort()
      .reverse();
    $('caption').textContent = q ? '搜索结果 · ' + arr.length : '最近记录';
    if (!arr.length) add(r, 'p', q ? '未找到相关记录' : '写下第一条记录后，可在这里回看。');
    for (const s of arr) {
      const d = get(s),
        v = q ? (d.work + ' ' + d.plan).trim().replace(/\s+/g, ' ') : '',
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
    if (open && !was) side();
    if (!open && was) {
      $('query').value = '';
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
  function searchRecords() {
    setSidebar(true);
    searchOpen = true;
    paintRecent();
    $('query').focus();
    $('query').select();
  }
  $('query').onkeydown = (e) => {
    if (e.isComposing || e.ctrlKey || e.altKey || !['Enter', 'ArrowDown'].includes(e.key)) return;
    const first = $('results').querySelector('button');
    if (!first || $('results').hidden) return;
    e.preventDefault();
    if (e.key === 'Enter') first.click();
    else first.focus();
  };
  $('results').onkeydown = (e) => {
    if (!['ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    if (e.key === 'ArrowUp') (e.target.previousElementSibling || $('query')).focus();
    else e.target.nextElementSibling?.focus();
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
      prev.disabled = m === '1000-01';
      next.disabled = m === '9999-12';
      drawMonth(panel, m, (s) => {
        modal.close();
        switchDay(s);
      });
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
  return { go, side, setSidebar, searchRecords };
}
