'use strict';

// Render the same left-to-right path at export resolution. Only personal
// actions have a card. People and the events they owe label the connectors.
async function exportFlow(title, steps) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const font = (size, bold = false) => {
    ctx.font = (bold ? '600 ' : '') + size + 'px "Microsoft YaHei UI", sans-serif';
  };
  function wrap(text, width) {
    const lines = [];
    let line = '';
    for (const c of text) {
      if (c === '\n' || ctx.measureText(line + c).width > width) {
        lines.push(line);
        line = c === '\n' ? '' : c;
      } else line += c;
    }
    if (line) lines.push(line);
    return lines;
  }
  const state = Flow.inspect(steps);
  const width = steps.reduce((sum, s, i) => sum + 320 + (i ? (s.before ? 280 : 100) : 0), 100);
  let above = 120,
    below = 120;
  const cards = steps.map((step) => {
    font(24, true);
    const names = wrap(step.text, 268);
    const h = Math.max(178, 118 + names.length * 34);
    font(21, true);
    const people = step.before
      ? wrap(step.before.person ? '等待 ' + step.before.person : '等待事件', 244)
      : [];
    font(19);
    const events = step.before ? wrap(step.before.event, 244) : [];
    above = Math.max(above, h / 2, people.length * 30 + 50);
    below = Math.max(below, h / 2, events.length * 28 + 86);
    return { names, h, people, events };
  });
  font(30, true);
  const heading = wrap(title, width - 100);
  const y = 115 + 42 * heading.length + above;
  const height = y + below + 88;
  const scale = Math.min(1, 30000 / width, 24000 / height, Math.sqrt(46000000 / (width * height)));
  if (scale < 0.28) {
    fail('流程图太大，请精简文字或步骤再导出。');
    return;
  }
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  ctx.scale(scale, scale);
  function box(x, y, w, h, r, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }
  function label(s, x, top, color) {
    ctx.fillStyle = color;
    ctx.fillText(s, x, top);
  }
  box(0, 0, width, height, 0, '#f2f6f3');
  font(18, true);
  label('工作笔记本  /  子任务流程', 50, 48, '#186654');
  ctx.textAlign = 'right';
  label('已完成 ' + state.finished + ' / ' + steps.length, width - 50, 48, '#186654');
  ctx.textAlign = 'left';
  font(30, true);
  heading.forEach((s, i) => label(s, 50, 98 + i * 42, '#173c32'));
  let x = 50;
  cards.forEach((card, i) => {
    const step = steps[i];
    if (i) {
      const link = step.before;
      const gap = link ? 280 : 100,
        center = x + gap / 2;
      const ink = link?.at ? '#26765e' : link ? '#9b5c13' : '#76938b';
      ctx.textAlign = 'center';
      font(21, true);
      card.people.forEach((line, n) =>
        label(
          link?.at ? line.replace(/^等待 /, '已确认 ') : line,
          center,
          y - 26 - (card.people.length - n - 1) * 30,
          ink,
        ),
      );
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + gap - 6, y);
      ctx.moveTo(x + gap - 18, y - 10);
      ctx.lineTo(x + gap - 6, y);
      ctx.lineTo(x + gap - 18, y + 10);
      ctx.stroke();
      font(19);
      card.events.forEach((line, n) => label(line, center, y + 34 + n * 28, ink));
      if (link?.at || (state.index === i && state.wait)) {
        font(17, true);
        label(
          link.at ? '已确认 · ' + readableTime(link.at) : '正在等待',
          center,
          y + 62 + card.events.length * 28,
          ink,
        );
      }
      x += gap;
    }
    ctx.textAlign = 'left';
    const top = y - card.h / 2,
      active = state.index === i && !state.wait;
    const ink = step.at ? '#21725c' : active ? '#235da0' : '#637770';
    box(x, top, 320, card.h, 18, active ? ink : step.at ? '#80b3a1' : '#ccdad2');
    box(x + 2, top + 2, 316, card.h - 4, 16, step.at ? '#e7f4ec' : '#fff');
    font(18, true);
    label(
      String(i + 1).padStart(2, '0') +
        '   /   ' +
        (step.at ? '已完成' : active ? '轮到我' : '未开始'),
      x + 24,
      top + 40,
      ink,
    );
    font(24, true);
    card.names.forEach((line, n) => label(line, x + 24, top + 84 + n * 34, '#1c3c34'));
    font(17);
    label(step.at ? readableTime(step.at) : '我来处理', x + 24, top + card.h - 26, ink);
    x += 320;
  });
  font(17);
  label('从左往右依次进行', 50, height - 32, '#54746a');
  ctx.textAlign = 'right';
  label(now(), width - 50, height - 32, '#54746a');
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) {
    fail('图片生成失败，请重试。');
    return;
  }
  const name = '任务流程-' + now() + '.png';
  if (window.desktop?.saveFlow) {
    const result = await window.desktop.saveFlow(name, new Uint8Array(await blob.arrayBuffer()));
    feedback(result.cancel ? '已取消保存' : '流程长图已保存到 ' + result.path);
  } else {
    const link = document.createElement('a');
    link.download = name;
    link.href = URL.createObjectURL(blob);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }
}

function createFlowPanel(task, stage, subject, initialStage) {
  const steps = Flow.copy(task?.steps);
  const initial = JSON.stringify(steps);
  const panel = add(body, 'div', '');
  panel.id = 'flowPanel';
  panel.hidden = true;
  const header = add(panel, 'div', '');
  header.className = 'flowHeader';
  const summary = add(header, 'div', '');
  summary.className = 'flowSummary';
  const name = add(summary, 'strong', '');
  const count = add(summary, 'span', '');
  const meter = add(header, 'progress', '');
  meter.setAttribute('aria-label', '子任务进度');
  const focus = add(header, 'button', '', () => jumpActive());
  focus.className = 'flowFocus';
  const tools = add(panel, 'div', '');
  tools.className = 'flowTools';
  const left = add(tools, 'button', '‹', () => scroll(-1)),
    right = add(tools, 'button', '›', () => scroll(1));
  left.title = '向左查看';
  right.title = '向右查看';
  const stepLabel = add(tools, 'span', '点方框写步骤，点箭头填写等待条件（选填）');
  stepLabel.className = 'grow';
  const undo = add(tools, 'button', '退回上一步', () => modify(() => Flow.reopen(steps)));
  undo.id = 'rewindFlow';
  const output = add(tools, 'button', '导出长图', async () => {
    if (!applyForm()) return;
    if (!content().length) return;
    output.disabled = true;
    try {
      await exportFlow(subject.value.trim() || '任务流程', content());
    } catch {
      fail('未能保存流程图，请检查保存位置。');
    } finally {
      output.disabled = false;
    }
  });
  output.id = 'exportFlow';
  const list = add(panel, 'div', '');
  list.className = 'flowTrack';
  list.tabIndex = 0;
  list.setAttribute('aria-label', '子任务流程，左右方向键滚动，Home 和 End 跳至两端');
  list.onkeydown = (event) => {
    if (event.target !== list || event.isComposing) return;
    if (event.key === 'ArrowLeft') scroll(-1);
    else if (event.key === 'ArrowRight') scroll(1);
    else if (event.key === 'Home') list.scrollLeft = 0;
    else if (event.key === 'End') list.scrollLeft = list.scrollWidth;
    else return;
    event.preventDefault();
  };
  const batch = add(tools, 'button', '逐行添加', () => {
    if (!validate()) return;
    setBatch(true);
    bulk.focus();
  });
  batch.id = 'batchSteps';
  tools.insertBefore(batch, undo);
  const paste = add(panel, 'div', '');
  paste.className = 'flowPaste';
  paste.hidden = true;
  add(paste, 'small', '每行写一步。需要等待时，在两步之间另写一行“等待｜姓名｜事件”。');
  const bulk = add(paste, 'textarea', '');
  bulk.id = 'stepsBulk';
  bulk.placeholder = '整理资料\n等待｜项目组｜确认方案\n提交最终版本';
  bulk.setAttribute('aria-label', '批量输入子任务');
  const actions = add(paste, 'div', '');
  actions.className = 'stepActions';
  add(actions, 'button', '取消', () => setBatch(false));
  add(actions, 'button', '加入流程', appendBatch).id = 'appendStep';
  bulk.onkeydown = (e) => {
    if (e.ctrlKey && e.key === 'Enter' && !e.isComposing) appendBatch();
  };
  const hint = add(body, 'button', '');
  hint.className = 'flowLink';
  hint.hidden = true;
  hint.type = 'button';
  let manual = initialStage;
  const views = [];
  // Only unused new boxes at the end may be omitted. Erasing an existing
  // action must never silently remove a saved step or its condition.
  const blank = () => ({ text: '', at: 0, placeholder: true });
  function content() {
    let n = steps.length;
    while (n && steps[n - 1].placeholder && !steps[n - 1].text && !steps[n - 1].before) n--;
    return steps.slice(0, n);
  }
  function setBatch(active) {
    paste.hidden = !active;
    list.hidden = active;
    tools.hidden = active;
    focus.disabled = active || !content().length;
    if (!active) bulk.value = '';
    feedback('');
    requestAnimationFrame(updateArrows);
  }
  function appendBatch() {
    try {
      const additions = Flow.parse(bulk.value);
      const start = content().length;
      steps.splice(start, steps.length - start, ...additions);
      setBatch(false);
      renderFlow();
      center(views[start].card);
      feedback('已加入 ' + additions.length + ' 个步骤，点击“保存流程”后生效。');
      return true;
    } catch (err) {
      fail(err.message);
      bulk.focus();
      return false;
    }
  }
  function scroll(dir) {
    list.scrollBy({ left: dir * Math.max(175, list.clientWidth * 0.65), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  function updateArrows() {
    left.disabled = list.scrollLeft < 2;
    right.disabled = list.scrollLeft + list.clientWidth >= list.scrollWidth - 2;
  }
  list.onscroll = updateArrows;
  const observer = new ResizeObserver(updateArrows);
  observer.observe(list);
  modal.addEventListener('close', () => observer.disconnect(), { once: true });
  list.onwheel = (e) => {
    if (e.target.matches('textarea') && e.target.scrollHeight > e.target.clientHeight) return;
    if (!e.deltaY || e.shiftKey || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const before = list.scrollLeft;
    list.scrollLeft += e.deltaY;
    if (list.scrollLeft !== before) e.preventDefault();
  };
  function center(node) {
    if (!node) return;
    list.scrollLeft = node.offsetLeft - list.clientWidth / 2 + node.offsetWidth / 2;
    updateArrows();
  }
  function jumpActive() {
    center(list.querySelector('.currentStep') || views[Math.max(0, content().length - 1)]?.card);
  }
  function open() {
    name.textContent = subject.value.trim() || '新任务';
    if (!views.length) renderFlow();
    if (!content().length && !subject.value.trim())
      focus.textContent = '请先在任务详情中填写任务名';
    requestAnimationFrame(() => {
      if (panel.hidden || !paste.hidden) return;
      const invalid = steps.slice(0, content().length).findIndex((s) => !s.text);
      if (invalid >= 0) editBox(invalid);
      else jumpActive();
    });
  }
  function validate() {
    const data = content();
    const missing = data.findIndex((s) => !s.text);
    if (missing >= 0) {
      fail('请填写第 ' + (missing + 1) + ' 步，或移除空白步骤。');
      if (!panel.hidden) editBox(missing);
      return false;
    }
    if (!Flow.valid(data)) {
      fail('请先退回相关步骤，再修改已完成的部分。');
      return false;
    }
    return true;
  }
  function applyForm() {
    if (!paste.hidden) {
      if (bulk.value.trim()) return appendBatch();
      setBatch(false);
    }
    return validate();
  }
  function modify(fn) {
    if (!validate()) return;
    if (!fn()) return;
    renderFlow();
    feedback('流程已更新，点击“保存流程”后生效。');
    jumpActive();
  }
  function editBox(i) {
    const view = views[i];
    center(view.card);
    view.text.focus();
  }
  function append() {
    const firstEmpty = steps.findIndex((s) => !s.text);
    if (firstEmpty >= 0) {
      editBox(firstEmpty);
      feedback('请先填写第 ' + (firstEmpty + 1) + ' 步。');
      return;
    }
    steps.push(blank());
    renderFlow();
    editBox(steps.length - 1);
    feedback('');
  }
  function remove(i, button) {
    if (button.textContent !== '确认移除') {
      button.textContent = '确认移除';
      feedback(
        '再次点击会移除这一步和相连的前置等待条件。移除第一步也会清除第一条箭头上的条件。',
        true,
      );
      button.onblur = () => {
        button.textContent = '移除';
        feedback('');
      };
      return;
    }
    steps.splice(i, 1);
    if (!i && steps[0]) delete steps[0].before;
    renderFlow();
    center(views[Math.min(i, views.length - 1)].card);
    feedback('已移除步骤，点击“保存流程”后生效。');
  }
  function field(parent, cls, label, value, placeholder, limit, update, next) {
    const el = add(parent, 'textarea', '');
    el.rows = 1;
    el.className = 'chartText ' + cls;
    el.setAttribute('aria-label', label);
    el.placeholder = placeholder;
    el.title = label;
    el.maxLength = limit;
    el.value = value;
    el.oninput = () => {
      update(el.value.trim());
      feedback('');
      sync();
    };
    el.onfocus = () => el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    el.onkeydown = (e) => {
      if (e.isComposing || e.key !== 'Enter' || e.shiftKey) return;
      e.preventDefault();
      if (e.ctrlKey) $('actions').querySelector('button.primary').click();
      else next();
    };
    return el;
  }
  function drawEdge(step, i, view) {
    const edge = (view.edge = add(list, 'div', ''));
    const link = step.before;
    const locked = step.at || link?.at;
    function update() {
      const person = view.person.value.trim(),
        event = view.event.value.trim();
      if (person || event) step.before = { person, event, at: 0 };
      else delete step.before;
    }
    const prefix = '第 ' + i + ' 步之后';
    if (locked) {
      add(edge, 'strong', link?.person || (link ? '等待事件' : '直接继续'));
      add(edge, 'span', '').className = 'arrowLine';
      add(edge, 'span', link?.event || '');
      add(edge, 'small', link ? '已确认 · ' + readableTime(link.at) : '');
      edge.title = '如需修改，先退回这一步';
      return;
    }
    view.person = field(
      edge,
      'edgePerson',
      prefix + '等谁',
      link?.person || '',
      '等谁',
      60,
      update,
      () => view.event.focus(),
    );
    const line = add(edge, 'span', '');
    line.className = 'arrowLine';
    view.event = field(
      edge,
      'edgeEvent',
      prefix + '等什么',
      link?.event || '',
      '等什么',
      200,
      update,
      () => editBox(i),
    );
    edge.onclick = (e) => {
      if (!e.target.closest('textarea,button'))
        (view.person.value ? view.event : view.person).focus();
    };
    const foot = add(edge, 'div', '');
    foot.className = 'edgeFoot';
    view.status = add(foot, 'small', '');
    view.confirm = add(foot, 'button', '确认条件已满足', () =>
      modify(() => Flow.advance(steps, i, true)),
    );
    view.confirm.className = 'edgeConfirm';
  }
  function drawCard(step, i, view) {
    const card = (view.card = add(list, 'div', ''));
    const head = add(card, 'div', '');
    head.className = 'nodeHead';
    add(head, 'small', '第 ' + (i + 1) + ' 步');
    view.badge = add(head, 'span', '');
    if (step.at) {
      add(card, 'strong', step.text);
      add(card, 'small', readableTime(step.at));
      card.title = '如需修改，先退回这一步';
      return;
    }
    view.text = field(
      card,
      'nodeText',
      '第 ' + (i + 1) + ' 步内容',
      step.text,
      i ? '我接着做什么' : '我先做什么',
      300,
      (value) => {
        step.text = value;
      },
      () => {
        if (!step.text) return feedback('请填写当前步骤。', true);
        if (i + 1 < steps.length) editBox(i + 1);
        else append();
      },
    );
    card.onclick = (e) => {
      if (!e.target.closest('textarea,button')) view.text.focus();
    };
    const buttons = add(card, 'div', '');
    buttons.className = 'nodeActions';
    const del = add(buttons, 'button', '移除', () => remove(i, del));
    del.className = 'stepDelete';
    del.setAttribute('aria-label', '移除第 ' + (i + 1) + ' 步');
    view.advance = add(buttons, 'button', '完成这一步', () =>
      modify(() => Flow.advance(steps, i, false)),
    );
    view.advance.className = 'stepAdvance';
  }
  function sync() {
    const data = content();
    const state = Flow.inspect(data);
    if (!stage.disabled) manual = stage.value;
    stage.disabled = !!data.length;
    stage.value = data.length ? Flow.status(data) : manual;
    hint.hidden = !panel.hidden || !data.length;
    hint.textContent = Flow.hint(data) + '　›';
    count.textContent = state.finished + ' / ' + data.length + ' 完成';
    meter.max = Math.max(1, data.length);
    meter.value = state.finished;
    header.dataset.state = state.wait ? 'waiting' : state.complete ? 'done' : 'self';
    focus.textContent = Flow.hint(data) || '从左到右填写，箭头可留空';
    focus.title = data.length ? '定位当前步骤' : '';
    focus.disabled = !data.length;
    output.disabled = !data.length;
    undo.disabled = !state.last;
    views.forEach((view, i) => {
      const step = steps[i];
      const active = state.index === i && !state.wait;
      const waiting = state.index === i && !!state.wait;
      if (i) {
        view.edge.className =
          'flowEdge' +
          (waiting
            ? ' currentStep waitStep'
            : step.before?.at
              ? ' linkDone'
              : !step.before
                ? ' directEdge'
                : '');
        if (view.confirm) {
          view.confirm.hidden = !waiting;
          view.status.hidden = waiting;
          view.status.textContent = step.before ? '上一步完成后开始等待' : '无需等待';
        }
      }
      view.card.className =
        'flowNode ' +
        (step.at ? 'doneStep' : active ? 'currentStep' : step.text ? 'lockedStep' : 'emptyNode');
      view.badge.textContent = step.at ? '✓ 已完成' : active ? '轮到我' : step.text ? '未开始' : '';
      if (view.advance) view.advance.hidden = !active || !step.text;
    });
    updateArrows();
  }
  function renderFlow() {
    list.replaceChildren();
    views.length = 0;
    if (!steps.length) steps.push(blank(), blank());
    steps.forEach((step, i) => {
      const view = {};
      views.push(view);
      if (i) drawEdge(step, i, view);
      drawCard(step, i, view);
    });
    const plus = add(list, 'button', '', append);
    plus.id = 'newStep';
    add(plus, 'span', '＋');
    add(plus, 'small', '下一步');
    sync();
  }
  sync();
  return {
    panel,
    hint,
    open,
    applyForm,
    changed: () => !!bulk.value.trim() || JSON.stringify(Flow.copy(content())) !== initial,
    apply: (item, date) => Flow.apply(item, content(), date),
  };
}
