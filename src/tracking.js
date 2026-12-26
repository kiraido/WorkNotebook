'use strict';
let categoryScope = null;
const categories = () =>
  [...new Set(tasks.map((t) => t.category).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'zh-CN'),
  );
const categoryMatches = (t) =>
  (categoryScope === null || (t.category || '') === categoryScope) &&
  (tagScope === null || (tagScope ? t.tags?.includes(tagScope) : !t.tags?.length));
const sameMode = (t) =>
  !t.done && (mode === 'all' || (mode === 'follow' ? !!t.following : onDay(t)));
function setCategory(name) {
  categoryScope = name;
  render();
  $('all').scrollTop = 0;
  $('finished').scrollTop = 0;
}
function filterPanel() {
  show('筛选任务');
  tagFilters();
  add(body, 'small', '分类').className = 'filterLabel';
  const chips = add(body, 'div', '');
  chips.className = 'categoryChips';
  for (const cat of [null, '', ...categories()]) {
    const button = add(chips, 'button', cat === null ? '全部分类' : cat || '未分类', () => {
      modal.close();
      setCategory(cat);
      note(cat === null ? '已显示全部分类' : '当前分类 · ' + (cat || '未分类'));
    });
    button.setAttribute('aria-pressed', cat === categoryScope);
    button.dataset.category = cat ?? '*';
  }
  if (chips.children.length === 2)
    add(body, 'p', '在“详细添加”或“修改任务”里输入分类名，保存后即可在这里筛选。');
  add(body, 'small', '截止时间').className = 'filterLabel';
  filters.forEach((name, i) => {
    const n = tasks.filter((t) => inScope(t) && included(t, i)).length;
    const b = add(body, 'button', name, () => {
      filter = i;
      render();
      $('all').scrollTop = 0;
      modal.close();
      note(name + ' · ' + n + ' 项');
    });
    b.className = 'choice' + (filter === i ? ' active' : '');
    b.setAttribute('aria-pressed', filter === i);
    add(b, 'span', n + ' 项' + (filter === i ? '  ✓' : ''));
  });
  action('清除筛选', () => {
    modal.close();
    filter = 0;
    tagScope = null;
    setCategory(null);
    note('已清除全部筛选');
  });
}
function categoryTag(name) {
  const tag = document.createElement('span');
  tag.className = 'categoryTag';
  tag.textContent = name;
  let hash = 0;
  for (const c of name) hash = (hash * 31 + c.codePointAt(0)) % 5;
  tag.dataset.color = hash;
  tag.title = name;
  return tag;
}
function readableTime(at) {
  const d = new Date(at);
  return fmt(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}
function toggleFollow(t) {
  const old = data[t.s].items[t.i];
  if (
    commit((d) => {
      const item = d[t.s].items[t.i];
      item.following = !t.following;
      Trail.record(old, item);
    })
  ) {
    if (mode !== 'follow' || !t.following) locate(t.s, t.i);
    note(
      t.following ? '已转回待处理' : '已转入跟进中',
      undoFor((d) => {
        d[t.s].items[t.i] = old;
      }),
    );
  }
}
// Keep old records intact. Only classify application-generated text, never user notes.
function milestone(event) {
  if (event.type === 'origin') return ['原记录日期', 'book', 'start'];
  if (event.type === 'created') return ['创建任务', 'flag', 'start'];
  if (event.type === 'repeat') return ['重复任务', 'loop', 'start'];
  if (event.type === 'progress') return ['记录进展', 'memo', 'progress'];
  const text = event.text;
  if (/^(待处理|跟进中) → 已完成/.test(text)) return ['任务完成', 'check', 'done'];
  if (/^(待处理|已完成) → 跟进中/.test(text)) return ['进入跟进', 'follow', 'waiting'];
  if (/^(跟进中|已完成) → 待处理/.test(text)) return ['恢复处理', 'loop', 'start'];
  if (/^已确认 /.test(text)) return ['确认条件', 'check', 'done'];
  if (/^退回第 /.test(text)) return ['退回步骤', 'history', 'change'];
  if (/^建立流程/.test(text)) return ['建立流程', 'panel', 'start'];
  if (/^已完成「/.test(text)) return ['完成步骤', 'check', 'done'];
  if (/^截止时间/.test(text)) return ['调整期限', 'clock', 'change'];
  if (/^标签/.test(text)) return ['修改标签', 'tag', 'change'];
  return ['任务变更', 'history', 'change'];
}
function renderTimeline(parent, t, progress) {
  const events = [...(t.history || [])].sort((a, b) => a.at - b.at);
  if (!events.some((e) => e.type === 'created' || e.type === 'repeat')) {
    events.unshift({ type: 'origin', text: '这一天已有任务记录，未记录更早的处理过程。' });
  }
  const head = add(parent, 'div', '');
  head.className = 'trailHead';
  const subject = add(head, 'strong', t.text);
  subject.className = 'trailSubject';
  subject.title = t.text;
  add(head, 'small', events.length + ' 个节点');
  const controls = add(head, 'div', '');
  controls.className = 'trailControls';
  const first = add(controls, 'button', '最早', () => go(0));
  const left = add(controls, 'button', '', () => move(-1));
  left.title = '向前查看';
  left.append(svg('left'));
  const right = add(controls, 'button', '', () => move(1));
  right.title = '向后查看';
  right.append(svg('right'));
  const last = add(controls, 'button', '最新', () => go(events.length));
  const list = add(parent, 'ol', '');
  list.className = 'trailList';
  list.setAttribute('aria-label', '处理时间线，从左到右按发生时间排列');
  list.tabIndex = 0;
  function point(kind, stamp, label, icon) {
    const li = add(list, 'li', '');
    li.dataset.kind = kind;
    add(li, 'time', stamp);
    const rail = add(li, 'div', '');
    rail.className = 'trailRail';
    const dot = add(rail, 'span', '');
    dot.append(svg(icon));
    const card = add(li, 'div', '');
    card.className = 'trailCard';
    add(card, 'strong', label);
    return card;
  }
  const bodies = [];
  for (const e of events) {
    const [label, icon, kind] = milestone(e);
    const card = point(kind, e.at ? readableTime(e.at) : t.s, label, icon);
    const text = add(card, 'div', e.text);
    text.className = 'trailContent';
    const more = add(card, 'button', '展开全文', () => {
      const expanded = text.classList.toggle('expanded');
      more.textContent = expanded ? '收起' : '展开全文';
      more.setAttribute('aria-expanded', expanded);
      if (!expanded) card.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    more.hidden = true;
    more.setAttribute('aria-expanded', 'false');
    bodies.push({ text, more });
  }
  const write = point('new', '现在', '新增进展', 'pen');
  write.append(progress);
  write.onclick = () => progress.focus();
  progress.placeholder = '在这里写下进展…';
  let atEnd = true;
  function update() {
    first.disabled = left.disabled = list.scrollLeft < 2;
    atEnd = list.scrollLeft + list.clientWidth >= list.scrollWidth - 2;
    last.disabled = right.disabled = atEnd;
  }
  function go(index) {
    const node = list.children[index];
    list.scrollLeft = node.offsetLeft;
    update();
  }
  function move(direction) {
    list.scrollBy({ left: direction * list.firstElementChild.offsetWidth, behavior: 'smooth' });
  }
  list.onscroll = update;
  list.onwheel = (e) => {
    if (!e.deltaY || e.shiftKey || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (e.target === progress && progress.scrollHeight > progress.clientHeight) return;
    const prev = list.scrollLeft;
    list.scrollLeft += e.deltaY;
    if (prev !== list.scrollLeft) e.preventDefault();
  };
  const observer = new ResizeObserver(() => {
    if (!list.clientWidth) return;
    if (atEnd) list.scrollLeft = list.scrollWidth;
    for (const { text, more } of bodies) {
      if (!text.classList.contains('expanded'))
        more.hidden = text.scrollHeight <= text.clientHeight + 1;
    }
    update();
  });
  observer.observe(list);
  modal.addEventListener('close', () => observer.disconnect(), { once: true });
  return () => {
    progress.focus({ preventScroll: true });
    go(events.length);
  };
}
function trackingEditor(t, finished, startTimeline, subject) {
  const initialStage = t
    ? Trail.stage(t)
    : finished
      ? '已完成'
      : mode === 'follow'
        ? '跟进中'
        : '待处理';
  const initialCategory = t?.category ?? categoryScope ?? '';
  const tabs = add(body, 'div', '');
  tabs.className = 'editorTabs';
  const editButton = add(tabs, 'button', '任务详情', () => activate(false));
  const flowButton = add(tabs, 'button', '子任务流程', () => activate('flow'));
  flowButton.id = 'flowTab';
  const historyButton = add(tabs, 'button', '处理时间线', () => activate(true));
  historyButton.id = 'historyTab';
  historyButton.hidden = !t;
  const fields = add(body, 'div', '');
  fields.className = 'trackingFields';
  const categoryLabel = add(fields, 'label', '任务分类');
  const category = add(categoryLabel, 'input', '');
  category.id = 'category';
  category.maxLength = 32;
  category.placeholder = '输入或选择分类';
  category.value = initialCategory;
  category.autocomplete = 'off';
  const choices = add(categoryLabel, 'datalist', '');
  choices.id = 'categoryNames';
  category.setAttribute('list', choices.id);
  for (const name of new Set([...categories(), '工作', '会议', '项目', '个人']))
    add(choices, 'option', '').value = name;
  const stage = optionList(
    fields,
    '状态',
    'taskStage',
    [
      ['待处理', '待处理'],
      ['跟进中', '跟进中'],
      ['已完成', '已完成'],
    ],
    initialStage,
  );
  const memoGroup = add(body, 'label', '任务备注');
  memoGroup.className = 'memoField';
  const memo = add(memoGroup, 'textarea', '');
  memo.id = 'taskMemo';
  memo.className = 'field';
  memo.placeholder = '联系人、处理要求或需要保留的细节';
  memo.value = t?.memo || '';
  const eventPanel = add(body, 'div', '');
  eventPanel.id = 'trailPanel';
  eventPanel.hidden = true;
  const progress = add(eventPanel, 'textarea', '');
  progress.id = 'progress';
  progress.className = 'field';
  progress.placeholder = '写下最新进展，保存时自动记录时间';
  progress.setAttribute('aria-label', '新增进展');
  const openTimeline = t ? renderTimeline(eventPanel, t, progress) : null;
  const workflow = createFlowPanel(t, stage, subject, initialStage);
  workflow.hint.onclick = () => activate('flow');
  fields.after(workflow.hint);
  function syncHint() {
    workflow.hint.hidden = showingFlow || timeline || (!stage.disabled && stage.value !== '跟进中');
    if (!stage.disabled) workflow.hint.textContent = '设置等待的人、事件和下一步 ›';
  }
  stage.addEventListener('change', syncHint);
  let timeline = false,
    showingFlow = false;
  function activate(view) {
    timeline = view === true;
    showingFlow = view === 'flow';
    const details = !timeline && !showingFlow;
    for (const el of body.children) {
      if (el === tabs || el === eventPanel || el === workflow.panel) continue;
      if (el === fields) {
        el.hidden = showingFlow;
        continue;
      }
      if (!details) {
        if (!el.hidden) {
          el.dataset.detailHidden = '1';
          el.hidden = true;
        }
      } else if (el.dataset.detailHidden) {
        el.hidden = false;
        delete el.dataset.detailHidden;
      }
    }
    syncHint();
    eventPanel.hidden = !timeline;
    workflow.panel.hidden = !showingFlow;
    modal.classList.toggle('flowDialog', showingFlow);
    editButton.setAttribute('aria-pressed', details);
    historyButton.setAttribute('aria-pressed', timeline);
    flowButton.setAttribute('aria-pressed', showingFlow);
    $('actions').querySelector('button.primary').textContent = showingFlow
      ? '保存流程'
      : timeline
        ? '保存进展'
        : t
          ? '保存修改'
          : '添加任务';
    $('title').textContent = showingFlow
      ? '子任务流程'
      : timeline
        ? '处理时间线'
        : t
          ? '编辑任务'
          : finished
            ? '补记已完成任务'
            : '新增任务';
    if (timeline) openTimeline();
    if (showingFlow) workflow.open();
    body.scrollTop = 0;
  }
  function finish() {
    body.insertBefore(tabs, body.firstChild);
    activate(startTimeline);
  }
  function apply(item) {
    item.category = category.value.trim();
    item.memo = memo.value;
    item.following = stage.value === '跟进中' || (stage.value === '已完成' && !!t?.following);
    const completionDay = finished || mode === 'day' ? day : now();
    item.done = stage.value === '已完成' ? t?.done || completionDay : '';
    workflow.apply(item, completionDay);
    Trail.record(t, item, progress.value);
  }
  function changed() {
    return (
      workflow.changed() ||
      stage.value !== initialStage ||
      category.value !== initialCategory ||
      memo.value !== (t?.memo || '') ||
      !!progress.value.trim()
    );
  }
  return {
    apply,
    changed,
    finish,
    progress,
    memo,
    stage,
    activate,
    isHistory: () => timeline,
    isFlow: () => showingFlow,
    prepare: workflow.applyForm,
  };
}
