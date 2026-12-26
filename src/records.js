'use strict';
const pad = (n) => String(n).padStart(2, '0'),
  fmt = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()),
  now = () => fmt(new Date()),
  dt = (s) => new Date(s + 'T12:00:00'),
  shift = (s, n) => {
    const d = dt(s);
    d.setDate(d.getDate() + n);
    return fmt(d);
  },
  wd = (s) => '星期' + '日一二三四五六'[dt(s).getDay()],
  short = (s) => +s.slice(5, 7) + '月' + +s.slice(8) + '日',
  valid = (s) =>
    /^\d{4}-\d\d-\d\d$/.test(s) && s >= '1000-01-02' && s <= '9999-12-30' && fmt(dt(s)) === s,
  lines = (t) =>
    t
      .split('\n')
      .map((x) => x.trim())
      .filter(Boolean),
  clock = () => new Date().toTimeString().slice(0, 5);
const cache = new Map();
let day = now(),
  month = day.slice(0, 7),
  data = {},
  ready = false;
const storage = 'workNotebook_v2',
  get = (s) => cache.get(s) || { work: '', plan: '' },
  has = (s) => !!(get(s).work.trim() || get(s).plan.trim()),
  blank = () => ({ work: '', items: [] });
function legacy(source, reviews = {}) {
  if (!source || typeof source !== 'object' || Array.isArray(source))
    throw Error('Invalid archive');
  const out = {};
  for (const [s, d] of Object.entries(source)) {
    if (!valid(s) || typeof d?.work !== 'string' || typeof d.plan !== 'string') throw Error();
    const vals = lines(d.plan);
    let r;
    try {
      r = JSON.parse(reviews[s]);
    } catch {
      /* Older reviews may contain a simple marker. */
    }
    const states = JSON.stringify(r?.items) === JSON.stringify(vals) ? r.states : [];
    out[s] = {
      work: d.work,
      items: vals.map((text, i) => ({ text, due: '', done: states?.[i] === 1 ? shift(s, 1) : '' })),
    };
  }
  return out;
}
// Keep the v2 on-disk format. Only import known fields from an untrusted backup.
function validDue(value) {
  return (
    typeof value === 'string' &&
    (value === '' ||
      (valid(value.slice(0, 10)) && /^\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d$/.test(value)))
  );
}
function setOrder(item, order) {
  if (Number.isSafeInteger(order) && order >= 0) item.order = order;
  else delete item.order;
}
function verify(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw Error('Expected a date map');
  for (const [date, entry] of Object.entries(d)) {
    if (!valid(date) || typeof entry?.work !== 'string' || !Array.isArray(entry.items))
      throw Error('Invalid day');
    for (const item of entry.items) {
      if (
        typeof item?.text !== 'string' ||
        !item.text.trim() ||
        typeof item.done !== 'string' ||
        (item.done && !valid(item.done)) ||
        (item.order !== undefined && (!Number.isSafeInteger(item.order) || item.order < 0)) ||
        !Trail.valid(item) ||
        !Schedule.check(item) ||
        !validDue(item.due)
      )
        throw Error('Invalid task');
    }
  }
  return d;
}
function readBackup(text) {
  const obj = JSON.parse(text.replace(/^\uFEFF/, ''));
  const source = verify(
    obj.version === 1 ? legacy(obj.data, obj.reviews || {}) : obj.version === 2 ? obj.data : null,
  );
  for (const v of Object.values(source))
    v.items = v.items.map((t) => ({
      text: t.text,
      due: t.due,
      done: t.done,
      order: t.order,
      ...Schedule.options(t),
      ...Trail.fields(t),
    }));
  const entries = Object.entries(source).filter(
    ([s, v]) => !data[s]?.items.length && !data[s]?.work && (v.items.length || v.work),
  );
  return { source, entries, skipped: Object.keys(source).length - entries.length };
}
function init() {
  const raw = localStorage.getItem(storage);
  if (raw !== null) data = verify(JSON.parse(raw));
  else {
    const source = {},
      reviews = {};
    for (const k of Object.keys(localStorage)) {
      const s = k.slice(9);
      if (k.startsWith('notebook_') && valid(s)) {
        source[s] = JSON.parse(localStorage[k]);
        reviews[s] = localStorage.getItem('notebook_review_' + s);
      }
    }
    data = verify(legacy(source, reviews));
  }
  ready = true;
  index();
  go(day, 'all');
}
let tasks = [];
const dueDates = new Set();
function index() {
  dueDates.clear();
  cache.clear();
  tasks = [];
  function record(s) {
    if (!cache.has(s)) cache.set(s, { work: '', plan: '', pending: 0, done: 0 });
    return get(s);
  }
  for (const [s, v] of Object.entries(data)) {
    record(s).work = v.work;
    v.items.forEach((t, i) => {
      tasks.push({ ...t, s, i });
      if (!t.done && t.due) dueDates.add(t.due.slice(0, 10));
      const r = record(t.done || s);
      r[t.done ? 'done' : 'pending']++;
      r.plan += Trail.searchText(t) + '\n';
    });
  }
  tasks.sort(
    (a, b) =>
      Number(!!b.pinned) - Number(!!a.pinned) ||
      (a.due || 'z').localeCompare(b.due || 'z') ||
      (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) ||
      a.s.localeCompare(b.s) ||
      a.i - b.i,
  );
}
function commit(fn, refresh = true) {
  if (!ready) {
    fail('记录读取异常，暂时无法写入。');
    return false;
  }
  try {
    const copy = structuredClone(data);
    fn(copy);
    verify(copy);
    localStorage.setItem(storage, JSON.stringify(copy));
    data = copy;
    queueBackup();
  } catch {
    setSaveStatus('未保存', true);
    fail('保存失败，请检查日期、时间或存储空间。');
    return false;
  }
  index();
  if (refresh) {
    render();
    side();
  }
  setSaveStatus('已保存 ' + clock());
  return true;
}

// Quick-entry drafts are local, date-specific and excluded from shared backups.
const draftKey = (s) => 'workNotebook_draft_' + s;
let draftFailed = false;
function saveDraft() {
  const text = $('text').value;
  try {
    if (text || quickDue || quickTags.length)
      localStorage.setItem(draftKey(day), JSON.stringify({ text, due: quickDue, tags: quickTags }));
    else localStorage.removeItem(draftKey(day));
    queueBackup();
    draftFailed = false;
    if (text || quickDue || quickTags.length) {
      setSaveStatus('草稿已保存');
      $('state').classList.add('draft');
    } else {
      setSaveStatus('本地自动保存');
      $('state').classList.remove('draft');
    }
    return true;
  } catch {
    draftFailed = true;
    setSaveStatus('草稿未保存', true);
    fail('无法保存草稿，请先复制内容。');
    return false;
  }
}
function loadDraft() {
  let saved,
    damaged = false;
  try {
    saved = JSON.parse(localStorage.getItem(draftKey(day)) || 'null');
  } catch {
    damaged = true;
  }
  const found = saved && typeof saved.text === 'string' && validDue(saved.due);
  $('text').value = found ? saved.text : '';
  quickDue = found ? saved.due : '';
  quickTags = found && Trail.validTags(saved.tags) ? saved.tags || [] : [];
  drawQuickTags();
  $('quick').classList.remove('invalid');
  if (found) setSaveStatus('草稿已保存');
  $('state').classList.toggle('draft', Boolean(found));
  if (damaged) fail('该日草稿无法读取，任务及备注仍可使用。');
  drawQuick();
}
function clearDraft() {
  $('text').value = '';
  quickDue = '';
  quickTags = [];
  drawQuickTags();
  drawQuick();
  $('state').classList.remove('draft');
  $('quick').classList.remove('invalid');
  try {
    localStorage.removeItem(draftKey(day));
    queueBackup();
    draftFailed = false;
  } catch {
    setSaveStatus('草稿清理失败', true);
  }
}
