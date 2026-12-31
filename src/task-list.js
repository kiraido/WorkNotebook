'use strict';

function createTaskList() {
  function row(t, all, canMove, due, duration) {
    const r = document.createElement('div');
    r.className = 'entry';
    r.dataset.s = t.s;
    r.dataset.i = t.i;
    if (all && !batch.active) wireMove(r, t, canMove);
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
    c.title = t.steps?.length
      ? (t.done ? '查看已完成的流程' : '打开子任务流程')
      : t.done ? '恢复为待完成' : '标记完成，记入 ' + (mode === 'day' ? day : now());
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
    if (t.steps?.length) {
      const { finished, waits } = Flow.inspect(t.steps);
      const fraction = finished + '/' + t.steps.length;
      const progress = add(titleRow, 'button', fraction, () => edit(t, false, false, 'flow'));
      progress.className = 'flowCount';
      progress.title = '流程已完成 ' + fraction + ' 步' +
        (waits.length > 1 ? ' · 已确认 ' + waits.filter((w) => w.at).length + '/' + waits.length : '');
      progress.setAttribute('aria-label', progress.title + '，打开流程');
      titleRow.insertBefore(progress, titleRow.querySelector('.noTags'));
    }
    if (!t.done && t.following) {
      const label = duration ? '已等 ' + duration : '跟进中';
      const badge = add(titleRow, 'button', label, () => edit(t, false, false, 'flow'));
      badge.className = 'followTag';
      badge.title = (duration ? '开始等待于 ' + Schedule.minute(new Date(Trail.waitStart(t))).replace('T', ' ') : '暂无等待起始时间') +
        ' · 打开子任务流程';
      const placeholder = titleRow.querySelector('.noTags');
      if (placeholder) titleRow.insertBefore(badge, placeholder);
    }
    b.title = '点击编辑' + (t.due ? ' · 截止 ' + t.due.replace('T', ' ') : '');
    if (all && t.pinned) {
      r.classList.add('pinnedTask');
      const mark = add(r, 'button', '', () => changePin(t));
      mark.className = 'pinMark';
      mark.title = '取消任务置顶';
      mark.setAttribute('aria-label', mark.title);
      mark.append(svg('pin'));
      const placeholder = titleRow.querySelector('.noTags');
      if (placeholder) titleRow.insertBefore(mark, placeholder);
    }
    if (
      t.category ||
      t.memo ||
      t.repeat ||
      (!t.done && t.remind !== undefined)
    ) {
      const details = add(info, 'span', '');
      details.className = 'taskMeta';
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
      const [text, style] = due,
        e = add(r, 'button', text, () => deadline(t));
      e.className = 'due ' + style;
      e.title = t.due ? '修改截止时间' : '无截止时间，点击设置';
      e.setAttribute('aria-label', (t.due ? text : '设置截止时间') + ' · ' + t.text);
      e.prepend(svg('clock'));
    }
    const trail = add(r, 'button', '', () => edit(t, false, false, true));
    trail.className = 'trailJump';
    trail.title = '记录进展 / 处理时间线';
    trail.setAttribute('aria-label', '处理时间线 · ' + t.text);
    trail.append(svg('history'));
    if (t.history?.some((e) => e.type === 'progress')) trail.classList.add('hasProgress');
    const more = add(r, 'button', '•••', () => {
      if (r === taskActions.current) {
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
      if (e.target === b && !e.altKey && !e.ctrlKey && !e.shiftKey &&
          ['ArrowDown', 'ArrowUp'].includes(e.key)) {
        e.preventDefault();
        const next = e.key === 'ArrowDown' ? r.nextElementSibling : r.previousElementSibling;
        next?.querySelector('.label')?.focus();
        return;
      }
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
        if (e.key === 'ArrowUp') taskActions.focusLast();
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
    if (batch.active) batch.bind(r, t, c);
    return r;
  }

  const lists = new WeakMap();
  function update(list, items, deadlines) {
    const old = lists.get(list) || new Map();
    const next = new Map();
    const all = list.id === 'all';
    if (!items.length || !old.size) list.replaceChildren();
    // Event handlers capture task snapshots. Invalidate on any field or context change.
    const context = [day, mode, deadlines.today, batch.active, batch.active && !all && openDone];
    items.forEach((task, i) => {
      const key = task.s + ':' + task.i;
      const movable = all && (TaskOrder.sameGroup(items[i - 1], task) ||
        TaskOrder.sameGroup(items[i + 1], task));
      const due = all ? dueLabel(task, deadlines) : null;
      const duration = !task.done && task.following ? Trail.elapsed(task) : '';
      const signature = JSON.stringify([context, task, movable, due, duration]);
      const cached = old.get(key);
      if (cached?.signature === signature) {
        next.set(key, cached);
        old.delete(key);
      } else {
        next.set(key, { signature, node: row(task, all, movable, due, duration) });
      }
    });
    for (const { node } of old.values()) node.remove();
    let cursor = list.firstElementChild;
    for (const { node } of next.values()) {
      if (node !== cursor) list.insertBefore(node, cursor);
      else cursor = cursor.nextElementSibling;
    }
    lists.set(list, next);
  }
  function find(s, i) {
    const key = s + ':' + i;
    return lists.get($('all'))?.get(key)?.node || lists.get($('finished'))?.get(key)?.node;
  }
  return { update, find };
}
