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
  const stepLabel = add(tools, 'span', '方框是我的步骤，箭头上填写等待条件。');
  stepLabel.className = 'grow';
  const undo = add(tools, 'button', '退回上一步', () => modify(() => Flow.reopen(steps)));
  undo.id = 'rewindFlow';
  const output = add(tools, 'button', '导出长图', async () => {
    if (!applyForm()) return;
    if (!steps.length) return;
    output.disabled = true;
    try {
      await exportFlow(subject.value.trim() || '任务流程', steps);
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
  list.setAttribute('aria-label', '从左至右的子任务流程');
  const controls = add(panel, 'div', '');
  controls.className = 'flowControls';
  const plus = add(controls, 'button', '＋ 下一步', () => composer('append'));
  plus.id = 'newStep';
  add(controls, 'button', '逐行添加', () => composer('bulk')).id = 'batchSteps';
  const editor = add(panel, 'div', '');
  editor.className = 'stepForm';
  editor.hidden = true;
  const hint = add(body, 'button', '');
  hint.className = 'flowLink';
  hint.hidden = true;
  hint.type = 'button';
  let pending = null,
    manual = initialStage;
  function scroll(dir) {
    list.scrollBy({ left: dir * Math.max(175, list.clientWidth * 0.65), behavior: 'smooth' });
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
    center(list.querySelector('.currentStep') || list.lastElementChild);
  }
  function open() {
    name.textContent = subject.value.trim() || '新任务';
    if (!steps.length && !subject.value.trim()) focus.textContent = '请先在任务详情中填写任务名。';
    if (!steps.length && !pending) composer('start', -1, false);
    requestAnimationFrame(jumpActive);
  }
  function formDirty() {
    return !!pending && pending.changed();
  }
  function applyForm() {
    if (!pending) return true;
    if (!pending.changed()) {
      closeForm();
      return true;
    }
    return pending.submit();
  }
  function closeForm() {
    pending = null;
    editor.hidden = true;
    editor.replaceChildren();
    controls.hidden = false;
  }
  function modify(fn) {
    if (formDirty()) {
      fail('请先确认或取消正在编辑的步骤。');
      return;
    }
    closeForm();
    fn();
    renderFlow();
    feedback('流程已更新，点击“保存流程”后生效。');
    requestAnimationFrame(jumpActive);
  }
  function composer(kind, i = -1, focusInput = true) {
    if (formDirty()) {
      fail('请先确认或取消正在编辑的步骤。');
      return;
    }
    if (kind === 'append' && !steps.length) kind = 'start';
    closeForm();
    editor.hidden = false;
    controls.hidden = true;
    const old = steps[i];
    const top = add(editor, 'div', '');
    top.className = 'stepFormTop';
    add(
      top,
      'b',
      {
        start: '设置前后两步',
        append: '追加下一步',
        edge: '编辑等待条件',
        node: '编辑我的步骤',
        bulk: '逐行添加子任务',
      }[kind],
    );
    if (!old)
      add(top, 'button', kind === 'bulk' ? '切换单步' : '逐行添加', () =>
        composer(kind === 'bulk' ? 'append' : 'bulk'),
      );
    const initialValues = [];
    function entry(label, id, placeholder, value = '', limit = 300) {
      const wrap = add(editor, 'label', label);
      const el = add(wrap, 'input', '');
      el.id = id;
      el.placeholder = placeholder;
      el.value = value;
      el.maxLength = limit;
      el.autocomplete = 'off';
      initialValues.push({ el, value });
      return el;
    }
    let first, person, event, after, already, bulk;
    if (kind === 'start' || kind === 'node')
      first = entry(kind === 'node' ? '我来做' : '我先做', 'stepText', '例如：提交申请', old?.text);
    if (kind === 'start' || kind === 'append' || kind === 'edge') {
      const pair = add(editor, 'div', '');
      pair.className = 'edgeInputs';
      person = entry('等谁', 'waitPerson', '姓名或团队（选填）', old?.before?.person, 60);
      event = entry('等什么', 'waitEvent', '例如：审批通过（选填）', old?.before?.event, 200);
      pair.append(person.parentElement, event.parentElement);
      if (kind === 'edge') add(editor, 'small', '两项都留空时，前一步完成后可直接继续。');
      else after = entry('我接着做', 'nextStep', '例如：领取材料');
    }
    if (kind === 'start') {
      const wrap = add(editor, 'label', '第一步已经完成');
      wrap.className = 'alreadyDone';
      already = add(wrap, 'input', '');
      already.type = 'checkbox';
      already.id = 'firstDone';
      wrap.prepend(already);
      already.checked = stage.value === '跟进中';
    }
    if (kind === 'bulk') {
      add(
        editor,
        'small',
        '每行写一个自己的步骤。需要等待时，在两步之间另写一行“等待｜姓名｜事件”。',
      );
      bulk = add(editor, 'textarea', '');
      bulk.id = 'stepsBulk';
      bulk.placeholder = '整理资料\n等待｜项目组｜确认方案\n提交最终版本';
      bulk.setAttribute('aria-label', '批量输入子任务');
      initialValues.push({ el: bulk, value: '' });
    }
    const checked = already?.checked;
    const actions = add(editor, 'div', '');
    actions.className = 'stepActions';
    if (kind === 'node' && !old.at) {
      const del = add(actions, 'button', '移除步骤', () => {
        if (del.textContent === '移除步骤') {
          del.textContent = '确认移除';
          feedback(
            '此步骤及其前方的等待条件将移除。移除第一步也会移除它与第二步之间的等待条件。',
            true,
          );
          return;
        }
        closeForm();
        steps.splice(i, 1);
        if (!i && steps[0]) delete steps[0].before;
        renderFlow();
        feedback('已移除步骤，保存流程后生效。');
      });
      del.className = 'stepDelete';
    }
    add(actions, 'button', '取消编辑', () => {
      closeForm();
      feedback('');
    });
    function submit() {
      const candidate = Flow.copy(steps);
      const wait =
        person && (person.value.trim() || event.value.trim())
          ? { person: person.value.trim(), event: event.value.trim(), at: 0 }
          : undefined;
      try {
        if (kind === 'bulk') candidate.push(...Flow.parse(bulk.value));
        if (first && !first.value.trim()) {
          first.focus();
          throw Error('请填写自己要做的步骤。');
        }
        if (kind === 'node') candidate[i].text = first.value.trim();
        if (kind === 'edge') {
          if (wait) candidate[i].before = wait;
          else delete candidate[i].before;
        }
        if (kind === 'start')
          candidate.push({ text: first.value.trim(), at: already.checked ? Date.now() : 0 });
        if (after) {
          if (!after.value.trim() && (wait || kind === 'append' || already?.checked)) {
            after.focus();
            throw Error('请填写你接下来要做的事。');
          }
          if (after.value.trim()) {
            const node = { text: after.value.trim(), at: 0 };
            if (wait) node.before = wait;
            candidate.push(node);
          }
        }
        if (!Flow.valid(candidate)) throw Error('请先退回相关步骤，再更改已经完成的部分。');
      } catch (e) {
        fail(e.message);
        return false;
      }
      steps.splice(0, steps.length, ...candidate);
      closeForm();
      renderFlow();
      feedback('已更新流程。点击“保存流程”写入任务。');
      requestAnimationFrame(() =>
        center(i < 0 ? list.lastElementChild : list.children[2 * i - (kind === 'edge' ? 1 : 0)]),
      );
      return true;
    }
    const confirm = add(actions, 'button', old ? '确认修改' : '加入流程', submit);
    confirm.id = 'appendStep';
    pending = {
      submit,
      changed: () =>
        initialValues.some(({ el, value }) => el.value !== value) || already?.checked !== checked,
    };
    for (const { el } of initialValues) {
      el.onkeydown = (e) => {
        if (e.key === 'Enter' && !e.isComposing && (!bulk || e.ctrlKey)) {
          e.preventDefault();
          confirm.click();
        }
      };
    }
    if (focusInput) {
      (first || person || bulk).focus();
      editor.scrollIntoView({ block: 'nearest' });
    }
  }
  function renderFlow() {
    const state = Flow.inspect(steps);
    if (!stage.disabled) manual = stage.value;
    stage.disabled = !!steps.length;
    stage.value = steps.length ? Flow.status(steps) : manual;
    hint.hidden = !panel.hidden || !steps.length;
    hint.textContent = Flow.hint(steps) + '　›';
    count.textContent = state.finished + ' / ' + steps.length + ' 完成';
    meter.max = Math.max(1, steps.length);
    meter.value = state.finished;
    header.dataset.state = state.wait ? 'waiting' : state.complete ? 'done' : 'self';
    focus.textContent = Flow.hint(steps) || '先填写自己要做的事，需要等待时再填写中间条件。';
    focus.disabled = !steps.length;
    list.replaceChildren();
    output.disabled = !steps.length;
    undo.disabled = !state.last;
    plus.textContent = steps.length ? '＋ 下一步' : '＋ 创建流程';
    if (!steps.length) {
      add(list, 'div', '我先做什么').className = 'emptyNode';
      const bridge = add(list, 'div', '等谁 · 等什么');
      bridge.className = 'flowEdge ghost';
      add(bridge, 'span', '').className = 'arrowLine';
      add(list, 'div', '我接着做什么').className = 'emptyNode';
    }
    steps.forEach((step, i) => {
      const current = state.index === i;
      const link = step.before;
      if (i) {
        const active = current && state.wait;
        const edge = add(list, 'div', '');
        edge.className =
          'flowEdge' +
          (active ? ' currentStep waitStep' : link?.at ? ' linkDone' : !link ? ' directEdge' : '');
        const label = add(edge, 'button', '', () => composer('edge', i));
        label.disabled = !!(step.at || link?.at);
        label.className = 'edgeEdit';
        label.title = label.disabled ? '如需修改，请先退回' : '编辑等待条件';
        add(label, 'strong', link ? link.person || '等待事件' : '＋ 等待条件');
        add(label, 'span', '').className = 'arrowLine';
        if (link) add(label, 'span', link.event || '等待对方完成');
        if (active) {
          const ok = add(edge, 'button', '确认条件已满足', () =>
            modify(() => Flow.advance(steps, i, true)),
          );
          ok.className = 'edgeConfirm';
          ok.title = '我已确认等待条件满足，开放下一步';
        } else if (link)
          add(
            edge,
            'small',
            link.at ? '已确认 · ' + readableTime(link.at) : '上一步完成后开始等待',
          );
      }
      const active = current && !state.wait;
      const card = add(list, 'div', '');
      card.className = 'flowNode ' + (step.at ? 'doneStep' : active ? 'currentStep' : 'lockedStep');
      const line = add(card, 'div', '');
      line.className = 'nodeHead';
      add(line, 'small', '第 ' + (i + 1) + ' 步');
      add(line, 'span', step.at ? '✓ 已完成' : active ? '轮到我' : '未开始');
      add(card, 'strong', step.text);
      const actions = add(card, 'div', '');
      actions.className = 'nodeActions';
      if (step.at) add(actions, 'small', readableTime(step.at));
      else {
        add(actions, 'button', '编辑', () => composer('node', i)).className = 'nodeEdit';
        if (active)
          add(actions, 'button', '完成这一步', () =>
            modify(() => Flow.advance(steps, i, false)),
          ).className = 'stepAdvance';
      }
    });
    requestAnimationFrame(updateArrows);
  }
  renderFlow();
  return {
    panel,
    hint,
    open,
    applyForm,
    changed: () => formDirty() || JSON.stringify(steps) !== initial,
    apply: (item, date) => Flow.apply(item, steps, date),
  };
}
