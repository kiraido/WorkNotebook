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
  const edgeWidth = (step) => (Array.isArray(step.before) ? 480 : step.before ? 280 : 100);
  const width = steps.reduce((sum, s, i) => sum + 320 + (i ? edgeWidth(s) : 0), 100);
  let above = 120,
    below = 120;
  const cards = steps.map((step) => {
    font(24, true);
    const names = wrap(step.text, 268);
    const h = Math.max(178, 118 + names.length * 34);
    if (Array.isArray(step.before)) {
      const lanes = step.before.map((w) => {
        font(21, true);
        const people = wrap(w.person || '等待事件', 310);
        font(19);
        const events = wrap(w.event, 310);
        return { people, events, at: w.at, height: 74 + people.length * 30 + events.length * 27 };
      });
      const span = lanes.reduce((sum, lane) => sum + lane.height + 16, 0) - 16;
      above = Math.max(above, h / 2, span / 2 + 56);
      below = Math.max(below, h / 2, span / 2);
      return { names, h, lanes, span };
    }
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
  function connector(points, ink, arrow = false) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    if (arrow) {
      const [end, mid] = points.at(-1);
      ctx.moveTo(end - 10, mid - 7);
      ctx.lineTo(end, mid);
      ctx.lineTo(end - 10, mid + 7);
    }
    ctx.stroke();
  }
  function drawFork(card, x, gap, active) {
    let top = y - card.span / 2;
    const done = card.lanes.filter((l) => l.at).length;
    const complete = done === card.lanes.length;
    const ink = complete ? '#23765c' : active ? '#94500d' : '#526c71';
    ctx.textAlign = 'center';
    font(19, true);
    label('全部确认后继续 · ' + done + '/' + card.lanes.length, x + gap / 2, top - 18, ink);
    const rail = '#8daaa2',
      left = x + 32,
      right = x + gap - 32;
    connector(
      [
        [x, y],
        [left, y],
      ],
      rail,
    );
    connector(
      [
        [right, y],
        [x + gap - 3, y],
      ],
      ink,
      true,
    );
    const first = top + card.lanes[0].height / 2;
    const last = top + card.span - card.lanes.at(-1).height / 2;
    for (const at of [left, right])
      connector(
        [
          [at, first],
          [at, last],
        ],
        rail,
      );
    for (const lane of card.lanes) {
      const mid = top + lane.height / 2;
      const color = lane.at ? '#23765c' : ink;
      connector(
        [
          [left, mid],
          [x + 61, mid],
        ],
        color,
        true,
      );
      connector(
        [
          [x + gap - 64, mid],
          [right, mid],
        ],
        color,
      );
      box(
        x + 64,
        top,
        gap - 128,
        lane.height,
        13,
        lane.at ? '#8bc3aa' : active ? '#efc487' : '#cddad7',
      );
      box(
        x + 66,
        top + 2,
        gap - 132,
        lane.height - 4,
        11,
        lane.at ? '#e6f6ec' : active ? '#fffbf3' : '#fff',
      );
      font(21, true);
      let baseline = top + 34;
      for (const line of lane.people) {
        label(line, x + gap / 2, baseline, '#1d423b');
        baseline += 30;
      }
      font(19);
      for (const line of lane.events) {
        label(line, x + gap / 2, baseline, '#45625b');
        baseline += 27;
      }
      font(17, true);
      label(
        lane.at ? '已确认 · ' + readableTime(lane.at) : active ? '等待确认' : '等待上一步',
        x + gap / 2,
        top + lane.height - 18,
        color,
      );
      top += lane.height + 16;
    }
  }
  let x = 50;
  cards.forEach((card, i) => {
    const step = steps[i];
    if (card.lanes) {
      const gap = edgeWidth(step);
      drawFork(card, x, gap, state.index === i);
      x += gap;
    } else if (i) {
      const link = step.before;
      const gap = edgeWidth(step),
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
  const stepLabel = add(tools, 'span', '点方框写步骤，等多人时点「＋ 并行等待」');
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
  add(paste, 'small', '每行写一步。两步之间连续写多行“等待｜姓名｜事件”，全部确认后再继续。');
  const bulk = add(paste, 'textarea', '');
  bulk.id = 'stepsBulk';
  bulk.placeholder = '整理资料\n等待｜设计组｜确认图稿\n等待｜文案组｜核对文字\n提交最终版本';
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
    list.scrollBy({
      left: dir * Math.max(175, list.clientWidth * 0.65),
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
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
    if (
      list.querySelector('.parallelEdge') &&
      body.scrollHeight > body.clientHeight &&
      (e.deltaY > 0
        ? body.scrollTop + body.clientHeight < body.scrollHeight - 1
        : body.scrollTop > 0)
    )
      return;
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
    const current =
      list.querySelector('.currentStep') || views[Math.max(0, content().length - 1)]?.card;
    center(current);
    const target = current?.querySelector('.waitLane:not(.confirmed)') || current;
    target?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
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
    for (const [i, step] of data.entries()) {
      if (!Array.isArray(step.before)) continue;
      const empty = step.before.findIndex((w) => !w.person && !w.event);
      if (empty >= 0) {
        fail('请填写第 ' + i + ' 步后第 ' + (empty + 1) + ' 条等待条件，或移除空白分支。');
        if (!panel.hidden) views[i].parts[empty].person.focus();
        return false;
      }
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
  function addWaitButton(edge, step, i) {
    const plus = add(edge, 'button', '＋ 并行等待', () => {
      const waits = Flow.conditions(step.before);
      const empty = waits.findIndex((w) => !w.person && !w.event);
      if (empty >= 0) {
        views[i].parts[empty].person.focus();
        feedback('请先填写空白的等待条件。');
        return;
      }
      const blankWait = () => ({ person: '', event: '', at: 0 });
      step.before = waits.length ? [...waits, blankWait()] : [blankWait(), blankWait()];
      renderFlow();
      center(views[i].edge);
      views[i].parts[waits.length].person.focus();
      feedback('每条分支可单独确认，全部确认后开放下一步。');
    });
    plus.className = 'addWait';
    plus.title = '添加一个需要同时满足的条件';
  }
  function removeWait(step, i, j, btn) {
    const waits = step.before;
    if ((waits[j].person || waits[j].event) && btn.textContent !== '确认移除') {
      btn.textContent = '确认移除';
      feedback('再次点击将移除这条等待条件，并按剩余条件判断能否继续。', true);
      btn.onblur = () => {
        btn.textContent = '移除';
        feedback('');
      };
      return;
    }
    const keep = waits.filter((_, k) => k !== j);
    if (keep.length > 1) step.before = keep;
    else if (keep[0].person || keep[0].event) step.before = keep[0];
    else delete step.before;
    renderFlow();
    center(views[i].edge);
    feedback('已移除等待条件，保存流程后生效。');
  }
  function drawParallel(step, i, view) {
    const edge = view.edge;
    view.total = add(edge, 'strong', '');
    view.total.className = 'parallelTitle';
    const lanes = add(edge, 'div', '');
    lanes.className = 'waitLanes';
    view.parts = step.before.map((w, j) => {
      const lane = add(lanes, 'div', '');
      lane.className = 'waitLane' + (w.at ? ' confirmed' : '');
      const card = add(lane, 'div', '');
      card.className = 'waitCard';
      const footer = document.createElement('div');
      footer.className = 'waitControls';
      if (w.at) {
        add(card, 'strong', w.person || '等待事件');
        if (w.event) add(card, 'span', w.event);
        card.append(footer);
        const stamp = add(footer, 'small', '✓ 已确认 · ' + readableTime(w.at));
        stamp.title = '确认时间 ' + readableTime(w.at);
        if (!step.at) {
          const undo = add(footer, 'button', '撤回', () =>
            modify(() => Flow.unconfirm(steps, i, j)),
          );
          undo.className = 'undoWait';
          undo.setAttribute('aria-label', '撤回确认 ' + Flow.waitText(w));
        }
        return {};
      }
      const prefix = '第 ' + i + ' 步之后，分支 ' + (j + 1) + '，';
      const person = field(
        card,
        'edgePerson',
        prefix + '等谁',
        w.person,
        '等谁',
        60,
        (value) => {
          w.person = value;
        },
        () => event.focus(),
      );
      const event = field(
        card,
        'edgeEvent',
        prefix + '等什么',
        w.event,
        '等什么',
        200,
        (value) => {
          w.event = value;
        },
        () => {
          const next = view.parts[j + 1];
          if (next?.person) next.person.focus();
          else editBox(i);
        },
      );
      card.append(footer);
      const del = add(footer, 'button', '移除', () => removeWait(step, i, j, del));
      del.className = 'removeWait';
      del.setAttribute('aria-label', '移除分支 ' + (j + 1));
      const pending = add(footer, 'small', '等待上一步');
      const ok = add(footer, 'button', '确认完成', () => modify(() => Flow.confirm(steps, i, j)));
      ok.className = 'edgeConfirm';
      return { person, event, ok, pending };
    });
    add(lanes, 'span', '').className = 'joinArrow';
    if (!step.at) addWaitButton(edge, step, i);
    else add(edge, 'small', '全部已确认');
  }
  function drawEdge(step, i, view) {
    const edge = (view.edge = add(list, 'div', ''));
    const link = step.before;
    if (Array.isArray(link)) return drawParallel(step, i, view);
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
    addWaitButton(edge, step, i);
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
        if (view.parts) {
          const total = step.before.length;
          const done = step.before.filter((w) => w.at).length;
          view.edge.classList.add('parallelEdge');
          view.edge.classList.toggle('linkDone', done === total);
          view.total.textContent = '全部确认后继续 · ' + done + '/' + total;
          view.parts.forEach(({ ok, pending }, j) => {
            if (!ok) return;
            ok.hidden = !waiting;
            pending.hidden = waiting;
            ok.setAttribute('aria-label', '确认完成 ' + Flow.waitText(step.before[j]));
          });
          view.badge.title = waiting ? '需要全部确认后才能开始' : '';
        }
        if (view.confirm) {
          view.confirm.hidden = !waiting;
          view.status.hidden = waiting;
          view.status.textContent = step.before ? '上一步完成后开始等待' : '无需等待';
        }
      }
      view.card.className =
        'flowNode ' +
        (step.at ? 'doneStep' : active ? 'currentStep' : step.text ? 'lockedStep' : 'emptyNode');
      view.badge.textContent = step.at
        ? '✓ 已完成'
        : active
          ? '轮到我'
          : waiting && view.parts
            ? '等待确认'
            : step.text
              ? '未开始'
              : '';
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
