'use strict';
// Names are task data. Build suggestions from the local collection, never from a shared profile.
const presetTags = ['紧急', '重要', '隐患', '家客', '综合'];
let tagScope = null;
let quickTags = [];
function availableTags() {
  return [...new Set([...presetTags, ...tasks.flatMap((t) => t.tags || [])])];
}
function tagColor(name) {
  const i = presetTags.indexOf(name);
  if (i !== -1) return i;
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)) % 4;
  return hash + 5;
}
function paintTag(el, name) {
  el.classList.add('tagChip');
  el.dataset.tone = tagColor(name);
  el.title = name;
}
function drawQuickTags() {
  const trigger = $('quickTags');
  trigger.replaceChildren(svg('tag'));
  const caption = quickTags.length ? '标签 ' + quickTags.length : '标签';
  add(trigger, 'span', caption);
  trigger.classList.toggle('selectedTags', quickTags.length > 0);
  trigger.title = quickTags.length ? '已选：' + quickTags.join('、') : '添加标签';
  trigger.setAttribute('aria-label', trigger.title);
}
function tagPicker(parent, initial = []) {
  const box = add(parent, 'div', '');
  box.className = 'tagEditor';
  const group = add(box, 'div', '');
  group.className = 'tagChoices';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', '任务标签，可多选');
  const selected = new Set(initial);
  const buttons = new Map();
  function option(name) {
    if (buttons.has(name)) return;
    const b = add(group, 'button', name, () => {
      if (!selected.delete(name)) selected.add(name);
      b.setAttribute('aria-pressed', selected.has(name));
      feedback('');
    });
    b.type = 'button';
    b.dataset.tag = name;
    b.setAttribute('aria-pressed', selected.has(name));
    paintTag(b, name);
    buttons.set(name, b);
  }
  for (const name of new Set([...initial, ...availableTags()])) option(name);
  const line = add(box, 'div', '');
  line.className = 'tagInputLine';
  const input = add(line, 'input', '');
  input.id = 'newTag';
  input.autocomplete = 'off';
  input.placeholder = '自定义标签，回车添加';
  input.setAttribute('aria-label', '自定义标签');
  function accept() {
    const name = input.value.trim();
    if (!name) return true;
    if (!Trail.validTags([name])) {
      fail('标签请填写 1 至 20 个字符。');
      input.focus();
      return false;
    }
    selected.add(name);
    option(name);
    const b = buttons.get(name);
    b.setAttribute('aria-pressed', 'true');
    b.scrollIntoView({ block: 'nearest' });
    input.value = '';
    feedback('');
    return true;
  }
  input.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      accept();
    }
  };
  const plus = add(line, 'button', '＋ 添加', () => {
    if (!input.value.trim()) {
      input.focus();
      feedback('请输入自定义标签，或选择上面的常用标签。');
      return;
    }
    if (accept()) input.focus();
  });
  plus.type = 'button';
  const clear = add(line, 'button', '清空', () => {
    selected.clear();
    for (const btn of buttons.values()) btn.setAttribute('aria-pressed', 'false');
    input.value = '';
    feedback('');
  });
  clear.type = 'button';
  return {
    changed: () =>
      !!input.value.trim() || JSON.stringify([...selected]) !== JSON.stringify(initial),
    value() {
      return accept() ? [...selected] : null;
    },
  };
}
function editTags(t) {
  show(t ? '编辑标签' : '添加标签');
  const heading = add(
    body,
    'p',
    t ? t.text : $('text').value || '所选标签会随下一项任务一起保存。',
  );
  heading.className = 'tagSubject';
  const picker = tagPicker(body, t ? t.tags : quickTags);
  guardChanges(picker.changed);
  action('取消', dismiss);
  action(
    t ? '保存标签' : '确定',
    () => {
      const tags = picker.value();
      if (!tags) return;
      if (!t) {
        quickTags = tags;
        drawQuickTags();
        modal.close();
        $('text').focus();
        if (saveDraft())
          note(tags.length ? '已选 ' + tags.length + ' 个标签，添加任务后生效' : '已清空标签');
        return;
      }
      if (!picker.changed()) {
        modal.close();
        return;
      }
      const old = data[t.s].items[t.i];
      if (
        commit((d) => {
          const item = d[t.s].items[t.i];
          item.tags = tags;
          Trail.record(old, item);
        })
      ) {
        modal.close();
        locate(t.s, t.i);
        note(
          tags.length ? '标签已更新' : '标签已清空',
          undoFor((d) => {
            d[t.s].items[t.i] = old;
          }),
        );
      }
    },
    true,
  );
}
function inlineTags(container, t) {
  const tags = t.tags || [];
  const trigger = add(container, 'button', '', () => editTags(t));
  trigger.className = 'inlineTags';
  trigger.setAttribute('aria-haspopup', 'dialog');
  if (tags.length) {
    for (const name of tags.slice(0, 3)) paintTag(add(trigger, 'span', name), name);
    if (tags.length > 3) add(trigger, 'span', '+' + (tags.length - 3)).className = 'tagMore';
    trigger.title = '编辑标签 · ' + tags.join('、');
  } else {
    trigger.textContent = '＋ 标签';
    trigger.classList.add('noTags');
    trigger.title = '添加标签';
  }
  trigger.setAttribute('aria-label', trigger.title + ' · ' + t.text);
}
function tagFilters() {
  add(body, 'small', '标签').className = 'filterLabel';
  const chips = add(body, 'div', '');
  chips.className = 'tagChoices filterTags';
  const used = new Set(tasks.flatMap((t) => t.tags || []));
  for (const name of new Set([null, '', ...used, ...(tagScope ? [tagScope] : [])])) {
    const button = add(chips, 'button', name === null ? '全部标签' : name || '无标签', () => {
      tagScope = name;
      modal.close();
      setCategory(categoryScope);
      note(name === null ? '已取消标签筛选' : '当前筛选 · ' + (name || '无标签'));
    });
    button.dataset.filterTag = name ?? '*';
    button.setAttribute('aria-pressed', tagScope === name);
    if (name) paintTag(button, name);
  }
}
document.getElementById('quickTags').onclick = () => editTags(null);
