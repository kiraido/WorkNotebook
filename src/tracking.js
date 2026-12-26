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
function renderTimeline(parent, t) {
  const list = add(parent, 'ol', '');
  list.className = 'trailList';
  const events = [...(t.history || [])].reverse();
  for (const e of events) {
    const li = add(list, 'li', '');
    li.dataset.kind = e.type;
    add(li, 'small', readableTime(e.at) + (e.type === 'progress' ? '　跟进记录' : ''));
    add(li, 'div', e.text);
  }
  if (!events.some((e) => e.type === 'created' || e.type === 'repeat')) {
    const li = add(list, 'li', '');
    add(li, 'small', t.s + '　原记录日期');
    add(li, 'div', '旧版任务，未记录更早的处理过程。');
  }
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
  if (t) renderTimeline(eventPanel, t);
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
    if (timeline) {
      if (!eventPanel.querySelector('.trailSubject')) {
        const title = add(eventPanel, 'b', t.text);
        title.className = 'trailSubject';
        eventPanel.prepend(title);
      }
      progress.focus();
    }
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
