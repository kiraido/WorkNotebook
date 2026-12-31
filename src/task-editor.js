'use strict';

function createTaskEditor() {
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
    const presets = add(rel, 'div', '');
    presets.className = 'presets';
    for (const [label, offset, at] of [['今天 18:00', 0, '18:00'], ['明天 09:00', 1, '09:00']]) {
      const shortcut = add(presets, 'button', label, () => {
        set(shift(now(), offset) + 'T' + at);
        fixed();
        flash(shortcut);
      });
      shortcut.className = 'datePreset';
      shortcut.title = shift(now(), offset) + ' ' + at;
    }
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
              d[t.s].items[t.i] = TaskEdit.reschedule(old, due);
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
        const saved = TaskEdit.finish(t, entry, profile.progress.value);
        const i = t ? t.i : data[s]?.items.length || 0;
        if (
          commit((d) => {
            const v = (d[s] ??= blank());
            if (t) v.items[t.i] = saved;
            else v.items.push(saved);
          })
        ) {
          modal.close();
          if (quick) clearDraft();
          added(s, i, saved.done, !!t);
          if (profile.isFlow()) {
            const result = Flow.hint(saved.steps || []);
            note(saved.done ? '流程完成，主任务已完成' : result ? result.slice(0, 60) : '流程已保存');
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
  return { edit, dates, deadline, drawQuick, guardChanges, field, added };
}
