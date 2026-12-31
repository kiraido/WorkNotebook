'use strict';

function createTaskMenu() {
  const taskMenu = $('taskMenu');
  let menuRow = null, scrollAtOpen = 0;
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
          // A back button can make the nested list taller than its parent.
          taskMenu.style.top = Math.max(8, Math.min(root.top, innerHeight - taskMenu.offsetHeight - 8)) + 'px';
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
    scrollAtOpen = r.parentElement.scrollTop;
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
      const { from: pos, count } = movementFor(t);
      for (const [id, label, step, key] of [
        ['up', '上移', -1, '↑'],
        ['down', '下移', 1, '↓'],
      ]) {
        const button = item(extra, id, id, label, () => stepTask(t, step));
        add(button, 'small', 'Alt + ' + key);
        button.disabled = pos < 0 || pos + step < 0 || pos + step >= count;
        button.title = button.disabled
          ? count === 1
            ? '仅可移动置顶状态和期限相同的待办'
            : step < 0
              ? '已是本组第一项'
              : '已是本组最后一项'
          : '同一优先级内调整顺序';
      }
    }
    item(extra, 'duplicate', 'copy', '复制为新任务', () => duplicateTask(t));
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
      // A scroll queued before the context click can arrive after the menu opens.
      if (e.target === menuRow.parentElement && e.target.scrollTop === scrollAtOpen) return;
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
  return {
    closeTaskMenu,
    openTaskMenu,
    removeTask,
    get current() { return menuRow; },
    contains: (node) => taskMenu.contains(node),
    focusLast: () => menuButtons(taskMenu).at(-1).focus({ preventScroll: true }),
  };
}
