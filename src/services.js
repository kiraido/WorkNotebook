'use strict';
let backupDay = '',
  backupTimer = 0,
  backupError = false,
  restoreBusy = false;
function snapshot() {
  const drafts = {};
  for (const name of Object.keys(localStorage)) {
    if (!name.startsWith('workNotebook_draft_')) continue;
    const s = name.slice('workNotebook_draft_'.length);
    if (!valid(s)) continue;
    try {
      const value = JSON.parse(localStorage.getItem(name));
      if (typeof value?.text === 'string' && validDue(value.due))
        drafts[s] = {
          text: value.text,
          due: value.due,
          tags: Trail.validTags(value.tags) ? value.tags : undefined,
        };
    } catch {
      /* An unreadable draft must not block task backups. */
    }
  }
  return JSON.stringify({ version: 2, data, drafts });
}
async function backupNow() {
  if (!ready || !window.desktop?.backup || restoreBusy) return;
  clearTimeout(backupTimer);
  try {
    await window.desktop.backup(snapshot());
    backupDay = now();
    if (backupError) $('backup').replaceChildren(svg('box'), '备份与恢复');
    backupError = false;
  } catch {
    if (!backupError) fail('自动备份失败，请检查磁盘空间或先手动导出。');
    backupError = true;
    $('backup').textContent = '备份失败 · 重试';
  }
}
function queueBackup() {
  if (!window.desktop?.backup || restoreBusy) return;
  clearTimeout(backupTimer);
  backupTimer = setTimeout(backupNow, 500);
}
async function historyView() {
  show('本机自动备份');
  const token = stamp;
  add(body, 'small', '保留最近 30 天。选择一份备份可预览并恢复。');
  action('打开备份文件夹', async () => {
    if (await window.desktop.openSnapshots()) fail('无法打开备份目录。');
  });
  action('返回', () => $('backup').click());
  try {
    const files = await window.desktop.snapshots();
    if (stamp !== token || !modal.open) return;
    if (!files.length) add(body, 'p', '暂时没有自动备份。');
    for (const file of files) {
      const b = add(
        body,
        'button',
        (file.name.startsWith('daily-') ? '每日备份' : '恢复前存档') +
          ' · ' +
          new Date(file.modified).toLocaleString('zh-CN', { hour12: false }),
        async () => {
          try {
            const raw = await window.desktop.readSnapshot(file.name);
            if (stamp === token && modal.open) previewRestore(raw, true);
          } catch {
            fail('无法读取这份备份。');
          }
        },
      );
      b.className = 'choice';
      add(b, 'span', Math.max(1, Math.round(file.size / 1024)) + ' KB');
    }
  } catch {
    fail('无法读取自动备份目录。');
  }
}
function previewRestore(raw, local = false) {
  const { entries, skipped, source } = readBackup(raw);
  show(local ? '恢复本机备份' : '确认恢复');
  const days = Object.values(source);
  add(
    body,
    'p',
    '备份共 ' +
      days.length +
      ' 天、' +
      days.reduce((n, v) => n + v.items.length, 0) +
      ' 项任务。可补入 ' +
      entries.length +
      ' 天，跳过已有或空白记录 ' +
      skipped +
      ' 天。',
  );
  const drafts = local
    ? Object.entries(JSON.parse(raw).drafts || {}).filter(
        ([s, v]) =>
          valid(s) &&
          typeof v?.text === 'string' &&
          validDue(v.due) &&
          !localStorage.getItem(draftKey(s)),
      )
    : [];
  function restoreDrafts() {
    let missed = 0;
    for (const [s, v] of drafts) {
      try {
        if (!localStorage.getItem(draftKey(s)))
          localStorage.setItem(
            draftKey(s),
            JSON.stringify({
              text: v.text,
              due: v.due,
              tags: Trail.validTags(v.tags) ? v.tags : undefined,
            }),
          );
      } catch {
        missed++;
      }
    }
    loadDraft();
    return missed;
  }
  if (drafts.length) {
    add(body, 'small', '另有 ' + drafts.length + ' 天的草稿可补入，不会覆盖当前草稿。');
    action('仅补入草稿', () => {
      const missed = restoreDrafts();
      modal.close();
      queueBackup();
      note(missed ? '部分草稿未补入，请检查本地空间' : '已补入缺失的草稿');
    });
  }
  if (entries.length)
    action(
      '确认补入',
      () => {
        if (commit((d) => Object.assign(d, Object.fromEntries(entries)))) {
          modal.close();
          note('已补入 ' + entries.length + ' 天');
          runSchedule();
        }
      },
      true,
    );
  if (local && days.length)
    action('恢复整份备份', () => {
      show('将当前记录恢复为备份内容？');
      add(
        body,
        'p',
        '当前全部任务和备注将被替换。恢复前会另存一份本机备份，现有草稿保留，仅补入缺失的草稿。',
      );
      action('取消', () => modal.close());
      const button = action(
        '确认恢复全部',
        async () => {
          const token = stamp;
          restoreBusy = true;
          button.disabled = true;
          try {
            await window.desktop.backup(snapshot(), true);
            if (!modal.open || token !== stamp) return;
            if (
              !commit((d) => {
                for (const k of Object.keys(d)) delete d[k];
                Object.assign(d, source);
              })
            )
              return;
            const missed = restoreDrafts();
            modal.close();
            note(missed ? '任务已恢复，部分草稿因空间不足未补入' : '备份已恢复');
          } catch {
            fail('未能完成恢复前的存档，请检查磁盘空间。');
          } finally {
            restoreBusy = false;
            button.disabled = false;
            queueBackup();
          }
        },
        true,
      );
      button.classList.add('removeConfirm');
    });
  action('取消', () => modal.close());
}
const alarmKey = 'workNotebook_alerted_v1';
let delivering = false;
const reminderTime = (t) => Schedule.alarmTime(t);
const alertKey = (t) => [t.id, t.due, t.remind].join(':');
function alarmTasks() {
  return tasks
    .filter((t) => !t.done && t.due && Schedule.validReminder(t.remind))
    .sort((a, b) => reminderTime(a) - reminderTime(b));
}
function showAlerts() {
  if (modal.open) {
    feedback('请先保存或关闭当前窗口，再查看提醒。');
    return;
  }
  show('任务提醒');
  const list = alarmTasks();
  add(body, 'small', '程序运行时会弹出桌面提醒，最小化后仍有效。退出后暂停，下次打开会补发。');
  if (!list.length) add(body, 'p', '暂无提醒。在「详细添加」或任务右键菜单中设置提醒。');
  for (const t of list) {
    const b = add(body, 'button', '', () => {
      modal.close();
      choose('all');
      locate(t.s, t.i);
    });
    b.className = 'choice alertItem';
    add(b, 'b', t.text);
    add(
      b,
      'span',
      (reminderTime(t) <= Date.now() ? '已到时间 · ' : '') +
        Schedule.minute(new Date(reminderTime(t))).replace('T', ' '),
    );
  }
  action('关闭', () => modal.close(), true);
}
async function deliverAlerts() {
  if (delivering || !window.desktop?.alertTask) return;
  const list = alarmTasks();
  if (!list.length) return;
  let seen = {};
  try {
    seen = JSON.parse(localStorage.getItem(alarmKey) || '{}') || {};
  } catch {
    seen = {};
  }
  const due = list.filter((t) => !seen[alertKey(t)] && reminderTime(t) <= Date.now());
  if (!due.length) return;
  delivering = true;
  const t = due[0];
  try {
    const title = due.length > 1 ? due.length + ' 项待办需要关注' : t.text.slice(0, 145);
    const detail =
      due.length > 1 ? '包括 ' + t.text.slice(0, 70) : '截止 ' + t.due.replace('T', ' ');
    await window.desktop.alertTask(title, detail);
    const keep = {};
    for (const item of list) if (seen[alertKey(item)]) keep[alertKey(item)] = true;
    for (const item of due) keep[alertKey(item)] = true;
    localStorage.setItem(alarmKey, JSON.stringify(keep));
  } catch {
    if (!modal.open) note('任务提醒 · ' + t.text.slice(0, 40));
  } finally {
    delivering = false;
  }
}
function runSchedule() {
  if (!ready || restoreBusy) return;
  const current = new Date();
  if (
    !modal.open &&
    !moving &&
    !menuRow &&
    tasks.some((t) => Schedule.shouldGenerate(t, current))
  ) {
    commit((d) => Schedule.generate(d, current, () => crypto.randomUUID()));
  }
  if (backupDay !== now() && !backupError) backupNow();
  deliverAlerts();
}

function optionList(parent, label, id, choices, current) {
  const field = add(parent, 'label', label);
  const select = add(field, 'select', '');
  select.id = id;
  for (const [value, title] of choices) {
    const option = add(select, 'option', title);
    option.value = String(value);
  }
  select.value = String(current);
  return select;
}
function taskOptions(t, s, picker) {
  const strip = add(body, 'div', '');
  strip.className = 'taskOptions';
  const period = t?.repeat?.period || '';
  const repeat = optionList(
    strip,
    '重复',
    'repeat',
    [['', '不重复'], ...Object.entries(Schedule.periods)],
    period,
  );
  const options = [
    ['', '不提醒'],
    [0, '截止时'],
    [30, '提前 30 分钟'],
    [60, '提前 1 小时'],
    ['custom', '自定义'],
  ];
  const initial = t?.remind ?? '';
  const alert = optionList(
    strip,
    '提醒',
    'alertLead',
    options,
    options.some(([v]) => v === initial) ? initial : 'custom',
  );
  const pin = add(strip, 'button', '任务置顶', () => {
    pin.setAttribute('aria-pressed', pin.getAttribute('aria-pressed') !== 'true');
  });
  pin.id = 'taskPin';
  pin.prepend(svg('pin'));
  pin.setAttribute('aria-pressed', !!t?.pinned);
  const custom = add(body, 'div', '');
  custom.className = 'leadInput';
  const label = add(custom, 'label', '提前');
  label.htmlFor = 'customLead';
  const minutes = add(custom, 'input', '');
  minutes.id = 'customLead';
  minutes.type = 'number';
  minutes.min = '1';
  minutes.max = '43200';
  minutes.step = '1';
  minutes.value = String(initial || 15);
  add(custom, 'span', '分钟提醒（最多 30 天）');
  const hint = add(body, 'small', '');
  hint.className = 'nextHint';
  function lead() {
    return alert.value === 'custom'
      ? minutes.valueAsNumber
      : alert.value === ''
        ? undefined
        : Number(alert.value);
  }
  function rule() {
    if (repeat.value === period && picker.value() === (t?.due || '')) return t?.repeat;
    return Schedule.makeRule(repeat.value, picker.value(), s, now());
  }
  function refresh() {
    custom.hidden = alert.value !== 'custom';
    const next = rule();
    hint.textContent = next ? '下次生成 · ' + next.next + (next.time ? ' ' + next.time : '') : '';
    if (alert.value && !picker.value()) hint.textContent = '请先设置截止时间，再保存提醒。';
    hint.hidden = !hint.textContent;
  }
  strip.onchange = refresh;
  body.querySelector('.relative').addEventListener('click', refresh);
  body.querySelector('.relative').addEventListener('input', refresh);
  body.querySelector('.times').addEventListener('input', refresh);
  refresh();
  return {
    changed: () =>
      period !== repeat.value ||
      lead() !== t?.remind ||
      (pin.getAttribute('aria-pressed') === 'true') !== !!t?.pinned,
    apply(entry) {
      const n = lead();
      if (n !== undefined) {
        if (!entry.due) {
          fail('提醒需要截止时间，请设置日期和时间，或选择“不提醒”。');
          return false;
        }
        if (!Schedule.validReminder(n) || (alert.value === 'custom' && !minutes.checkValidity())) {
          fail('自定义提醒请填写 1 到 43200 之间的整数分钟。');
          minutes.focus();
          return false;
        }
        entry.remind = n;
      }
      if (repeat.value) {
        entry.repeat = rule();
        if (!entry.repeat) {
          fail('无法生成下次日期，请调整截止日期。');
          return false;
        }
      }
      entry.id = t?.id || crypto.randomUUID();
      entry.pinned = pin.getAttribute('aria-pressed') === 'true';
      return true;
    },
  };
}
function changePin(t) {
  const old = data[t.s].items[t.i];
  if (
    commit((d) => {
      d[t.s].items[t.i].pinned = !t.pinned;
      Trail.record(old, d[t.s].items[t.i]);
    })
  ) {
    locate(t.s, t.i);
    note(
      t.pinned ? '已取消任务置顶' : '已置顶任务',
      undoFor((d) => {
        d[t.s].items[t.i] = old;
      }),
    );
  }
}
function delayTask(t, count, unit) {
  const due = Schedule.postpone(t.due, count, unit);
  if (!validDue(due)) {
    fail('日期超出范围');
    return;
  }
  const old = data[t.s].items[t.i];
  if (
    commit((d) => {
      const item = d[t.s].items[t.i];
      item.due = due;
      delete item.order;
      Trail.record(old, item);
    })
  ) {
    if (modal.open) modal.close();
    locate(t.s, t.i);
    note(
      '已延期至 ' + due.replace('T', ' '),
      undoFor((d) => {
        d[t.s].items[t.i] = old;
      }),
    );
  }
}
function delayChoices(parent, t, compact = false) {
  const group = add(parent, 'div', '');
  group.className = 'delays';
  const button = (label, amount, unit) => {
    const b = add(group, 'button', compact ? label.replace('+', '延期 ') : label, () => {
      closeTaskMenu(true);
      delayTask(t, amount, unit);
    });
    if (compact) {
      b.tabIndex = -1;
      b.setAttribute('role', 'menuitem');
    }
    b.title = '延期到 ' + Schedule.postpone(t.due, amount, unit).replace('T', ' ');
    return b;
  };
  button('+1 小时', 1, 'hours');
  button('+3 小时', 3, 'hours');
  button('+1 天', 1, 'days');
  return group;
}
function delayDialog(t) {
  show('延期任务');
  add(body, 'p', t.text.slice(0, 100));
  add(
    body,
    'small',
    (t.due && t.due > Schedule.minute(new Date()) ? '从原截止时间' : '从现在') +
      '起算。只调整本次截止时间。',
  );
  delayChoices(body, t);
  const entry = add(body, 'div', '');
  entry.className = 'leadInput';
  const duration = add(entry, 'input', '');
  duration.type = 'number';
  duration.value = '2';
  duration.min = '1';
  duration.max = '9999';
  duration.required = true;
  duration.id = 'delayCount';
  duration.setAttribute('aria-label', '延期数值');
  const unit = optionList(
    entry,
    '',
    'delayUnit',
    [
      ['hours', '小时'],
      ['days', '天'],
    ],
    'hours',
  );
  const preview = add(body, 'p', '');
  const refresh = () => {
    preview.textContent = duration.checkValidity()
      ? '新截止时间 · ' +
        Schedule.postpone(t.due, duration.valueAsNumber, unit.value).replace('T', ' ')
      : '请输入 1 到 9999 之间的整数';
  };
  entry.oninput = refresh;
  refresh();
  action('取消', () => modal.close());
  action(
    '确认延期',
    () => {
      if (duration.reportValidity()) delayTask(t, duration.valueAsNumber, unit.value);
    },
    true,
  );
}
