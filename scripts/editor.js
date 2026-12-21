/* ============================================================
   编辑器：高亮 / 行号 / 撤销 / 分屏 / 查找
   ============================================================ */

/* ---------------- 撤销栈 ---------------- */
let UNDO = { stack: [], idx: -1, timer: null, key: null };
let UNDO_APPLYING = false;

function UNDO_RESET() {
  clearTimeout(UNDO.timer);
  UNDO = { stack: [], idx: -1, timer: null, key: E ? (E.uri || E._sig) : null };
  if (E) undoPush(true);
}

function selNow() {
  const ta = document.getElementById('ta');
  if (!ta) return { s: 0, e: 0 };
  return { s: ta.selectionStart, e: ta.selectionEnd };
}

function undoPush(force) {
  if (!E || UNDO_APPLYING) return;
  clearTimeout(UNDO.timer);
  const sel = selNow();
  const top = UNDO.stack[UNDO.idx];
  if (top && top.text === E.text) {
    top.s = sel.s; top.e = sel.e;
    return;
  }
  if (!force) {
    UNDO.timer = setTimeout(() => undoPush(true), 400);
    return;
  }
  UNDO.stack = UNDO.stack.slice(0, UNDO.idx + 1);
  UNDO.stack.push({ text: E.text, s: sel.s, e: sel.e, at: Date.now() });
  // 只留最近 80 步，总字数不超过 400 万
  let total = 0;
  for (let i = UNDO.stack.length - 1; i >= 0; i--) {
    total += UNDO.stack[i].text.length;
    if (UNDO.stack.length - i > 80 || total > 4000000) {
      UNDO.stack = UNDO.stack.slice(i + 1);
      break;
    }
  }
  UNDO.idx = UNDO.stack.length - 1;
  updateUndoButtons();
}

function undoCommit() {
  if (!E) return;
  undoPush(true);
}

function undoApply(st) {
  if (!E || !st) return;
  UNDO_APPLYING = true;
  E.text = st.text;
  const ta = document.getElementById('ta');
  if (ta) {
    ta.value = st.text;
    ta.setSelectionRange(Math.min(st.s, st.text.length), Math.min(st.e, st.text.length));
    ta.focus();
  }
  UNDO_APPLYING = false;
  markDirty();
  refreshEditor();
  updateUndoButtons();
}

function doUndo() {
  if (!E) return;
  undoPush(true);
  if (UNDO.idx <= 0) { toast('没有更早的了'); return; }
  UNDO.idx--;
  undoApply(UNDO.stack[UNDO.idx]);
}

function doRedo() {
  if (!E) return;
  if (UNDO.idx >= UNDO.stack.length - 1) { toast('没有更新的了'); return; }
  UNDO.idx++;
  undoApply(UNDO.stack[UNDO.idx]);
}

function updateUndoButtons() {
  const u = document.getElementById('btnUndo');
  const r = document.getElementById('btnRedo');
  if (u) u.disabled = UNDO.idx <= 0;
  if (r) r.disabled = UNDO.idx >= UNDO.stack.length - 1;
  updateStatusBar();
}

/* ---------------- 语法高亮 ---------------- */

const TK_INLINE = /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(__[^_\n]+__)|(~~[^~\n]+~~)|(!\[[^\]\n]*\]\([^)\n]*\))|(\[[^\]\n]*\]\([^)\n]*\))|(\*[^*\n]+\*)|(_[^_\n]+_)|(https?:\/\/[^\s<）)]+)/g;

function tkInline(str) {
  let out = '', last = 0, m;
  TK_INLINE.lastIndex = 0;
  while ((m = TK_INLINE.exec(str))) {
    if (m.index > last) out += MD.esc(str.slice(last, m.index));
    const t = m[0];
    let cls = 'tk-txt';
    if (m[1]) cls = 'tk-code-inline';
    else if (m[2] || m[3]) cls = 'tk-b';
    else if (m[4]) cls = 'tk-strike';
    else if (m[5]) cls = 'tk-img';
    else if (m[6]) cls = 'tk-link';
    else if (m[7] || m[8]) cls = 'tk-i';
    else if (m[9]) cls = 'tk-url';
    out += '<span class="' + cls + '">' + MD.esc(t) + '</span>';
    last = m.index + t.length;
  }
  if (last < str.length) out += MD.esc(str.slice(last));
  return out;
}

function tkLine(line, st, idx) {
  if (st.fm) {
    if (/^---\s*$/.test(line)) st.fm = false;
    return '<span class="tk-fm">' + MD.esc(line) + '</span>';
  }
  if (idx === 0 && /^---\s*$/.test(line)) {
    st.fm = true;
    return '<span class="tk-fm">' + MD.esc(line) + '</span>';
  }

  const fence = line.match(/^\s*(`{3,}|~{3,})/);
  if (st.fence) {
    if (fence && line.trim().startsWith(st.fence)) st.fence = null;
    return '<span class="tk-code">' + MD.esc(line) + '</span>';
  }
  if (fence) {
    st.fence = fence[1].slice(0, 3);
    return '<span class="tk-code">' + MD.esc(line) + '</span>';
  }

  if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(line)) {
    return '<span class="tk-hr">' + MD.esc(line) + '</span>';
  }

  let m = line.match(/^(\s{0,3})(#{1,6})(\s?)([\s\S]*)$/);
  if (m) {
    return MD.esc(m[1]) + '<span class="tk-hash">' + m[2] + '</span>' + MD.esc(m[3])
      + '<span class="tk-h tk-h' + m[2].length + '">' + tkInline(m[4]) + '</span>';
  }

  m = line.match(/^(\s{0,3})((?:>\s?)+)([\s\S]*)$/);
  if (m) {
    return MD.esc(m[1]) + '<span class="tk-quote">' + MD.esc(m[2]) + '</span>' + tkInline(m[3]);
  }

  m = line.match(/^(\s*)([-*+]|\d{1,9}[.)])(\s+)([\s\S]*)$/);
  if (m) {
    const rest = m[4];
    const task = rest.match(/^\[([ xX])\]\s?([\s\S]*)$/);
    if (task) {
      const on = task[1].toLowerCase() === 'x';
      return MD.esc(m[1]) + '<span class="tk-mark">' + m[2] + '</span>' + MD.esc(m[3])
        + '<span class="tk-task' + (on ? ' on' : '') + '">[' + task[1] + ']</span> '
        + tkInline(task[2]);
    }
    return MD.esc(m[1]) + '<span class="tk-mark">' + m[2] + '</span>' + MD.esc(m[3]) + tkInline(rest);
  }

  if (/^\s*\|/.test(line)) {
    return tkTable(line);
  }

  return tkInline(line);
}

function tkTable(line) {
  const cells = line.split('|');
  let out = '';
  cells.forEach((c, i) => {
    if (i > 0) out += '<span class="tk-pipe">|</span>';
    if (/^\s*:?-{2,}:?\s*$/.test(c)) out += '<span class="tk-sep">' + MD.esc(c) + '</span>';
    else out += tkInline(c);
  });
  return out;
}

let HL_BUSY = false;

function highlightAll() {
  const ta = document.getElementById('ta');
  const inner = document.getElementById('hlInner');
  const wrap = document.getElementById('editWrap');
  if (!ta || !inner || !wrap) return;
  if (!S.rich) {
    wrap.classList.add('no-hl');
    inner.innerHTML = '';
    return;
  }
  const lines = ta.value.split('\n');
  if (lines.length > 3000) {
    wrap.classList.add('no-hl');
    inner.innerHTML = '';
    if (!window.__hlWarned) {
      window.__hlWarned = true;
      toast('这篇超过 3000 行，为保持打字流畅，高亮暂时关掉了', 3400);
    }
    return;
  }
  wrap.classList.remove('no-hl');
  if (isSrtDoc()) {
    inner.innerHTML = srtHighlight(lines);
    renderGutter();
    updateCurrentLine();
    return;
  }
  const st = { fence: null, fm: false };
  let html = '';
  for (let i = 0; i < lines.length; i++) {
    html += '<div class="ln" data-i="' + i + '">' + tkLine(lines[i], st, i) + '</div>';
  }
  inner.innerHTML = html;
  renderGutter();
  updateCurrentLine();
}

function renderGutter() {
  const wrap = document.getElementById('editWrap');
  const g = document.getElementById('gutterInner');
  const inner = document.getElementById('hlInner');
  if (!wrap || !g) return;
  const lines = (E ? E.text : '').split('\n').length;
  if (!S.gutter || !S.rich || lines > 1500 || wrap.classList.contains('no-hl')) {
    wrap.classList.add('no-gutter');
    g.innerHTML = '';
    return;
  }
  wrap.classList.remove('no-gutter');
  let html = '';
  const kids = inner.children;
  if (!kids.length) {
    for (let i = 0; i < lines; i++) html += '<div>·</div>';
  } else {
    for (let i = 0; i < kids.length; i++) {
      const h = kids[i].getBoundingClientRect().height;
      html += '<div style="height:' + h.toFixed(3) + 'px">' + (i + 1) + '</div>';
    }
  }
  g.innerHTML = html;
  const digits = String(lines).length;
  document.documentElement.style.setProperty('--gw', (Math.max(2, digits) * 7.5 + 14) + 'px');
}

/* ---------------- 当前行 ---------------- */
let CUR_LINE = 0;

function lineOf(pos) {
  const ta = document.getElementById('ta');
  if (!ta) return 0;
  return ta.value.slice(0, pos).split('\n').length - 1;
}

function updateCurrentLine() {
  const ta = document.getElementById('ta');
  const inner = document.getElementById('hlInner');
  if (!ta || !inner) return;
  const i = lineOf(ta.selectionStart);
  if (i === CUR_LINE) { markCur(i); return; }
  CUR_LINE = i;
  markCur(i);
}

function markCur(i) {
  const inner = document.getElementById('hlInner');
  const g = document.getElementById('gutterInner');
  if (inner) {
    const prev = inner.querySelector('.ln.cur');
    if (prev) prev.classList.remove('cur');
    const el = inner.children[i];
    if (el) el.classList.add('cur');
  }
  if (g) {
    const pg = g.querySelector('.cur');
    if (pg) pg.classList.remove('cur');
    const el = g.children[i];
    if (el) el.classList.add('cur');
  }
}

function syncScroll() {
  const ta = document.getElementById('ta');
  if (!ta) return;
  const y = ta.scrollTop;
  const hl = document.getElementById('hlInner');
  const g = document.getElementById('gutterInner');
  if (hl) hl.style.transform = 'translateY(' + (-y) + 'px)';
  if (g) g.style.transform = 'translateY(' + (-y) + 'px)';
}

/* ---------------- 编辑器骨架 ---------------- */
function buildEditor() {
  const el = document.getElementById('v-editor');
  el.innerHTML = `
    <div class="top" id="edTop">
      <button class="icon-btn" onclick="backHome()">${ICON.back}</button>
      <div class="tb-mid" onclick="openRename()">
        <div class="tb-title" id="edTitle">${esc(baseName(E.name))}<span class="dot" id="edDot"></span></div>
        <div class="tb-sub" id="edSub">…</div>
      </div>
      <button class="icon-btn" id="btnUndo" onclick="doUndo()" title="撤销">${ICON.undo}</button>
      <button class="icon-btn" id="btnRedo" onclick="doRedo()" title="重做">${ICON.redo}</button>
      <button class="icon-btn" onclick="openFind()" title="查找">${ICON.find}</button>
      <button class="icon-btn" onclick="openEditorMenu()">${ICON.more}</button>
    </div>

    <div class="tabbar" id="tabbar"></div>

    <div class="segwrap">
      <div class="seg">
        <button id="segEdit" onclick="setMode('edit')">${ICON.edit}编辑</button>
        <button id="segSplit" onclick="setMode('split')">${ICON.split}分屏</button>
        <button id="segView" onclick="setMode('view')">${ICON.eye}预览</button>
      </div>
    </div>

    <div class="main" id="edMain">
      <div class="toolwrap"><div class="tools" id="tools">
        <button class="tool" data-t="h1"><b>H1</b></button>
        <button class="tool" data-t="h2"><b>H2</b></button>
        <button class="tool" data-t="h3"><b>H3</b></button>
        <div class="tool sep"></div>
        <button class="tool" data-t="bold"><b>B</b></button>
        <button class="tool" data-t="italic"><i class="it">I</i></button>
        <button class="tool" data-t="strike"><s>S</s></button>
        <button class="tool" data-t="code">&lt;/&gt;</button>
        <button class="tool" data-t="pre">{&nbsp;}</button>
        <div class="tool sep"></div>
        <button class="tool" data-t="quote">&gt;</button>
        <button class="tool" data-t="ul">•</button>
        <button class="tool" data-t="ol">1.</button>
        <button class="tool" data-t="task">☐</button>
        <div class="tool sep"></div>
        <button class="tool" data-t="link">链接</button>
        <button class="tool" data-t="image">图片</button>
        <button class="tool" data-t="table">表格</button>
        <button class="tool" data-t="hr">—</button>
      </div></div>

      <div class="editwrap" id="editWrap">
        <div class="gutter" id="gutter"><div id="gutterInner"></div></div>
        <div class="codebox">
          <div class="hl" id="hl"><div id="hlInner"></div></div>
          <textarea id="ta" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off"
            placeholder="从这里开始写。支持 Markdown，右上角可以切到分屏或预览。"></textarea>
        </div>
      </div>

      <div id="preview" class="md"></div>

      <div class="findbar" id="findbar">
        <div class="findrow">
          <input id="findInput" placeholder="查找" autocapitalize="off" autocomplete="off">
          <div class="findnav">
            <button onclick="findPrev()">${ICON.up}</button>
            <button onclick="findNext()">${ICON.down}</button>
            <button onclick="closeFind()">${ICON.close}</button>
          </div>
        </div>
        <div class="findrow">
          <input id="repInput" placeholder="替换为" autocapitalize="off" autocomplete="off">
          <button class="btn sm" onclick="replaceOne()">替换</button>
          <button class="btn sm" onclick="replaceAll()">全部</button>
        </div>
        <div class="findinfo" id="findInfo">输入关键词开始查找</div>
      </div>
    </div>

    <div class="status">
      <span id="statLeft">—</span>
      <span class="sp"></span>
      <span class="savemark" id="statRight"><i></i><span>已保存</span></span>
    </div>`;

  const ta = document.getElementById('ta');
  ta.value = E.text;
  if (isSrtDoc()) ta.placeholder = '粘贴或输入 SRT 字幕：序号、时间码、文本，空行分隔';
  ta.addEventListener('input', onEditorInput);
  ta.addEventListener('scroll', syncScroll, { passive: true });
  ta.addEventListener('click', updateCurrentLine);
  ta.addEventListener('keyup', updateCurrentLine);
  ta.addEventListener('compositionstart', () => {
    const w = document.getElementById('editWrap');
    if (w) w.classList.add('composing');
  });
  ta.addEventListener('compositionend', () => {
    const w = document.getElementById('editWrap');
    if (w) w.classList.remove('composing');
    refreshEditor();
  });
  ta.addEventListener('paste', onPaste);
  document.getElementById('tools').addEventListener('click', ev => {
    const b = ev.target.closest('[data-t]');
    if (b) applyTool(b.getAttribute('data-t'));
  });
  document.getElementById('tabbar').addEventListener('click', ev => {
    const x = ev.target.closest('[data-close]');
    if (x) { ev.stopPropagation(); closeTab(S.tabs[+x.getAttribute('data-close')].uri); return; }
    const t = ev.target.closest('[data-tab]');
    if (t) switchTab(S.tabs[+t.getAttribute('data-tab')].uri);
  });
  const fIn = document.getElementById('findInput');
  if (fIn) fIn.addEventListener('input', e => findScan(e.target.value.trim()));
  const rIn = document.getElementById('repInput');
  if (rIn) rIn.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); replaceOne(); }
  });

  el.dataset.built = E._sig || '1';
  updateUndoButtons();
}

function renderEditor() {
  const el = document.getElementById('v-editor');
  if (!E) { VIEW = 'home'; renderHome(); return; }
  if (!el.dataset.built || el.dataset.built !== (E._sig || '1')) buildEditor();
  const sv = document.getElementById('segView');
  if (sv) sv.innerHTML = ICON.eye + (isSrtDoc() ? '字幕' : '预览');
  renderEditorHead();
  renderTabs();
  setMode(E.mode || 'edit', true);
  updateStatusBar();
}

function renderTabs() {
  const bar = document.getElementById('tabbar');
  if (!bar) return;
  if (S.tabs.length <= 1) { bar.style.display = 'none'; bar.innerHTML = ''; return; }
  bar.style.display = 'flex';
  bar.innerHTML = S.tabs.map((t, i) =>
    `<button class="tab${t.uri === S.tab ? ' on' : ''}" data-tab="${i}">
       <span>${esc(baseName(t.name) || '未命名')}</span>
       <i data-close="${i}" aria-label="关闭">×</i>
     </button>`).join('');
  const on = bar.querySelector('.tab.on');
  if (on && on.scrollIntoView) on.scrollIntoView({ inline: 'center', block: 'nearest' });
}

function renderEditorHead() {
  const t = document.getElementById('edTitle');
  if (t) t.innerHTML = esc(baseName(E.name)) + '<span class="dot' + (E.dirty ? ' on' : '') + '" id="edDot"></span>';
  updateStatusBar();
}

function updateStatusBar() {
  if (!E) return;
  const c = MD.count(E.text);
  const left = document.getElementById('statLeft');
  const right = document.getElementById('statRight');
  const sub = document.getElementById('edSub');
  const ta = document.getElementById('ta');
  const ln = ta ? lineOf(ta.selectionStart) + 1 : 1;
  const srt = isSrtDoc();
  const cueN = srt ? parseSrt(E.text).length : 0;
  if (sub) sub.textContent = (E.dirty ? '未保存' : (E.savedAt ? '已保存' : '未保存'))
    + ' · ' + (srt ? (cueN + ' 条字幕') : (c.words + ' 字'));
  if (left) left.innerHTML = srt
    ? '<b>' + cueN + '</b> 条字幕 · ' + c.lines + ' 行 · 第 ' + ln + ' 行'
    : '<b>' + c.words + '</b> 字 · ' + c.lines + ' 行 · 第 ' + ln + ' 行';
  if (right) {
    right.className = 'savemark' + (E.err ? ' err' : E.dirty ? ' dirty' : '');
    right.innerHTML = '<i></i><span>' + (E.err ? '保存失败' : E.dirty ? '未保存' : '已保存' + (E.savedAt ? ' ' + fmtClock(E.savedAt) : '')) + '</span>';
  }
  const dot = document.getElementById('edDot');
  if (dot) dot.classList.toggle('on', !!E.dirty);
}

/* ---------------- 输入 ---------------- */
let PREVIEW_TIMER = null;

function onEditorInput() {
  if (!E) return;
  const ta = document.getElementById('ta');
  E.text = ta.value;
  markDirty();
  undoPush(false);
  highlightAll();
  syncScroll();
  updateStatusBar();
  if (E.mode !== 'edit') {
    clearTimeout(PREVIEW_TIMER);
    PREVIEW_TIMER = setTimeout(renderPreview, 260);
  }
}

function refreshEditor() {
  if (!E) return;
  const ta = document.getElementById('ta');
  if (ta && ta.value !== E.text) ta.value = E.text;
  highlightAll();
  syncScroll();
  updateStatusBar();
  if (E.mode !== 'edit') renderPreview();
}

function focusEditor(end) {
  const ta = document.getElementById('ta');
  if (!ta) return;
  ta.focus();
  const n = ta.value.length;
  if (end) ta.setSelectionRange(n, n);
}

async function onPaste(ev) {
  const cd = ev.clipboardData;
  if (!cd || !cd.items) return;
  for (const it of cd.items) {
    if (it.type && it.type.indexOf('image/') === 0) {
      ev.preventDefault();
      const file = it.getAsFile();
      if (!file) continue;
      const dataUrl = await new Promise(res => {
        const fr = new FileReader();
        fr.onload = () => res(String(fr.result || ''));
        fr.onerror = () => res('');
        fr.readAsDataURL(file);
      });
      if (!dataUrl) continue;
      const rel = await savePastedImage(dataUrl);
      if (rel) {
        insertAtCursor('![' + (baseName(rel).replace(/\.[a-z]+$/i, '')) + '](' + rel + ')');
        toast('图片已存到 ' + rel);
      }
      return;
    }
  }
}

/* ---------------- 模式 ---------------- */
function setMode(m, silent) {
  if (!E) return;
  E.mode = m;
  S.split = m;
  save();
  const el = document.getElementById('v-editor');
  if (!el) return;
  el.setAttribute('data-mode', m);
  ['edit', 'split', 'view'].forEach(k => {
    const b = document.getElementById('seg' + k.charAt(0).toUpperCase() + k.slice(1));
    if (b) b.classList.toggle('on', k === m);
  });
  const tools = document.getElementById('tools');
  if (tools) tools.style.display = (m === 'view' || isSrtDoc()) ? 'none' : 'flex';
  if (m === 'view') {
    const ta = document.getElementById('ta');
    if (ta) ta.blur();
    renderPreview();
  } else {
    if (m === 'split') renderPreview();
    if (!silent) setTimeout(() => {
      const ta = document.getElementById('ta');
      if (ta) ta.focus();
    }, 60);
  }
  if (m !== 'view') { highlightAll(); syncScroll(); }
  applyTheme();
}

/* ---------------- SRT 字幕 ---------------- */
function srtTimeToMs(t) {
  const m = String(t || '').match(/(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})/);
  if (!m) return null;
  const f = m[4].length === 1 ? 100 : m[4].length === 2 ? 10 : 1;
  return (+m[1]) * 3600000 + (+m[2]) * 60000 + (+m[3]) * 1000 + (+m[4]) * f;
}

function srtFmt(ms) {
  if (ms == null || ms < 0) return '—';
  const p = n => (n < 10 ? '0' + n : '' + n);
  const s = Math.floor(ms / 1000);
  return p(Math.floor(s / 60)) + ':' + p(s % 60);
}

function parseSrt(raw) {
  const text = String(raw || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const blocks = text.split(/\n{2,}/);
  const cues = [];
  for (const block of blocks) {
    if (!block.trim()) continue;
    const lines = block.split('\n');
    let i = 0, idx = null, time = null, a = null, b = null, bad = '';
    if (/^\s*\d+\s*$/.test(lines[0] || '')) { idx = lines[0].trim(); i = 1; }
    const tl = lines[i] || '';
    if (tl.indexOf('-->') >= 0) {
      time = tl.trim();
      const m = time.match(/(\d{1,2}:\d{2}:\d{2}[,.]\d{1,3})\s*-->\s*(\d{1,2}:\d{2}:\d{2}[,.]\d{1,3})/);
      if (m) { a = srtTimeToMs(m[1]); b = srtTimeToMs(m[2]); } else bad = '时间码格式不对';
      i++;
    } else {
      bad = '缺少时间码';
    }
    cues.push({ idx, time, a, b, text: lines.slice(i).join('\n'), bad, raw: block });
  }
  return cues;
}

/* 编辑区的字幕着色：序号、时间码各一个颜色，其余保持正文色 */
function srtHighlight(lines) {
  let step = 0, html = '';
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = i === 0 ? raw.replace(/^\uFEFF/, '') : raw;
    let cls = '';
    if (!line.trim()) {
      step = 0;
    } else if (step === 0 && /^\s*\d+\s*$/.test(line)) {
      cls = 'tk-sidx'; step = 1;
    } else if ((step === 0 || step === 1) && line.indexOf('-->') >= 0) {
      cls = 'tk-stime'; step = 2;
    } else {
      step = 2;
    }
    html += '<div class="ln" data-i="' + i + '">'
      + (cls ? '<span class="' + cls + '">' + esc(line) + '</span>' : esc(line))
      + '</div>';
  }
  return html;
}

function renderSrtPreview() {
  const pv = document.getElementById('preview');
  if (!pv || !E) return;
  const keep = pv.scrollTop;
  const cues = parseSrt(E.text);
  if (!cues.length) {
    pv.innerHTML = `<div class="empty" style="padding:40px 24px">${ICON.empty}
      <h3>还没有字幕</h3><p>SRT 每四行一组：序号、时间码、字幕文本，组与组之间空一行。</p></div>`;
    pv.scrollTop = keep;
    return;
  }
  let bad = 0, total = 0;
  const cards = cues.map(c => {
    let warn = c.bad;
    if (!warn && c.a != null && c.b != null && c.b < c.a) warn = '结束时间早于开始';
    if (warn) bad++;
    if (c.b != null) total = Math.max(total, c.b);
    const dur = (!warn && c.a != null && c.b != null) ? ((c.b - c.a) / 1000).toFixed(1) + 's' : '';
    const tm = c.time ? c.time.split('-->').map(s => s.trim()).join('  →  ') : '';
    const body = c.text ? esc(c.text).replace(/\n/g, '<br>') : '<em>（这条没有字幕文字）</em>';
    return `<div class="srtcard${warn ? ' bad' : ''}">
      <div class="srtt"><span class="n">${esc(c.idx || '–')}</span><span class="tm">${esc(tm || '没有时间码')}</span>${warn ? `<span class="dur">${esc(warn)}</span>` : `<span class="dur">${dur}</span>`}</div>
      <div class="srtx">${body}</div>
    </div>`;
  }).join('');
  pv.innerHTML = `<div class="srtwrap">
    <div class="srtinfo${bad ? ' warn' : ''}">共 ${cues.length} 条字幕${total ? ' · 总时长 ' + srtFmt(total) : ''}${bad ? ' · ' + bad + ' 条时间码有问题' : ''}</div>
    ${cards}</div>`;
  pv.scrollTop = keep;
}

function renderPreview() {
  const pv = document.getElementById('preview');
  if (!pv || !E) return;
  if (isSrtDoc()) { renderSrtPreview(); return; }
  const r = MD.render(E.text);
  let html = r.html || '<p style="color:var(--ink3)">还没有内容</p>';
  if (typeof FIND !== 'undefined' && FIND && FIND.q) {
    html = html.split(MD.esc(FIND.q)).join('<span class="hlt">' + MD.esc(FIND.q) + '</span>');
  }
  const keep = pv.scrollTop;
  pv.innerHTML = html;
  pv.scrollTop = keep;
}

/* ---------------- 工具条 ---------------- */
function applyTool(t) {
  const ta = document.getElementById('ta');
  if (!ta || !E) return;
  if (E.mode === 'view') { setMode('edit'); setTimeout(() => applyTool(t), 80); return; }
  if (t === 'image') { openImageSheet(); return; }
  ta.focus();
  const s = ta.selectionStart, e2 = ta.selectionEnd;
  const v = ta.value;
  const sel = v.slice(s, e2);
  undoCommit();

  const wrap = (a, b, ph) => {
    const inner = sel || ph || '';
    const nv = v.slice(0, s) + a + inner + b + v.slice(e2);
    const cs = s + a.length;
    setVal(nv, cs, cs + inner.length);
  };

  const linePrefix = (p) => {
    const ls = v.lastIndexOf('\n', s - 1) + 1;
    let le = v.indexOf('\n', e2);
    if (le < 0) le = v.length;
    const seg = v.slice(ls, le);
    const lines = seg.split('\n');
    const has = lines.every(l => l.startsWith(p));
    const strip = /^(\s*)(#{1,6}\s|>\s?|[-*+]\s|\d+[.)]\s|\[[ xX]\]\s)?/;
    const out = lines.map(l => {
      if (has) return l.slice(p.length);
      return l.replace(strip, '$1' + p);
    }).join('\n');
    const nv = v.slice(0, ls) + out + v.slice(le);
    setVal(nv, ls + out.length, ls + out.length);
  };

  switch (t) {
    case 'h1': linePrefix('# '); break;
    case 'h2': linePrefix('## '); break;
    case 'h3': linePrefix('### '); break;
    case 'bold': wrap('**', '**', '粗体'); break;
    case 'italic': wrap('*', '*', '斜体'); break;
    case 'strike': wrap('~~', '~~', '删除线'); break;
    case 'code': wrap('`', '`', '代码'); break;
    case 'pre': wrap('```\n', '\n```', '代码块'); break;
    case 'quote': linePrefix('> '); break;
    case 'ul': linePrefix('- '); break;
    case 'ol': linePrefix('1. '); break;
    case 'task': linePrefix('- [ ] '); break;
    case 'link': wrap('[', '](https://)', '链接文字'); break;
    case 'table': {
      const tpl = '\n| 列一 | 列二 |\n| --- | --- |\n| 内容 | 内容 |\n';
      const nv = v.slice(0, s) + tpl + v.slice(e2);
      setVal(nv, s + tpl.length, s + tpl.length);
      break;
    }
    case 'hr': {
      const nv = v.slice(0, s) + '\n---\n' + v.slice(e2);
      setVal(nv, s + 5, s + 5);
      break;
    }
  }
}

function setVal(nv, cs, ce) {
  const ta = document.getElementById('ta');
  if (!ta) return;
  ta.value = nv;
  ta.setSelectionRange(cs, ce);
  E.text = nv;
  markDirty();
  refreshEditor();
  ta.focus();
  undoPush(true);
}

/* ---------------- 大纲 ---------------- */
function openOutline() {
  if (!E) return;
  const r = MD.render(E.text);
  const hs = r.headings;
  let body;
  if (!hs.length) {
    body = '<div class="toc"><div class="none">还没有标题。用 # 开头写一行，就会出现在这里。</div></div>';
  } else {
    body = '<div class="toc">' + hs.map(h =>
      `<button class="l${Math.min(h.level, 4)}" data-act="jump" data-line="${h.line}">${esc(h.text || '未命名标题')}</button>`
    ).join('') + '</div>';
  }
  openSheet({
    title: '大纲',
    desc: hs.length ? hs.length + ' 个标题 · 点一下跳过去' : '',
    body,
    actions: {
      jump: el => {
        const line = +el.getAttribute('data-line') || 0;
        closeSheet();
        gotoLine(line);
      }
    }
  });
}

function gotoLine(line) {
  const ta = document.getElementById('ta');
  if (!ta || !E) return;
  if (E.mode === 'view') setMode('edit', true);
  const lines = ta.value.split('\n');
  let pos = 0;
  for (let i = 0; i < Math.min(line, lines.length); i++) pos += lines[i].length + 1;
  ta.focus();
  ta.setSelectionRange(pos, pos + (lines[line] || '').length);
  const lh = parseFloat(getComputedStyle(ta).lineHeight) || 26;
  ta.scrollTop = Math.max(0, (line - 3) * lh);
  syncScroll();
  updateCurrentLine();
}

/* ---------------- 查找替换 ---------------- */
let FIND = { q: '', hits: [], idx: -1 };

function openFind() {
  const bar = document.getElementById('findbar');
  if (!bar) return;
  bar.classList.add('on');
  if (E.mode === 'view') setMode('edit', true);
  const i = document.getElementById('findInput');
  setTimeout(() => { if (i) { i.focus(); i.select(); } }, 80);
}

function closeFind() {
  const bar = document.getElementById('findbar');
  if (bar) bar.classList.remove('on');
  FIND = { q: '', hits: [], idx: -1 };
  if (E && E.mode !== 'edit') renderPreview();
}

function findScan(q) {
  const ta = document.getElementById('ta');
  const info = document.getElementById('findInfo');
  if (!ta) return;
  FIND.q = q;
  FIND.hits = [];
  FIND.idx = -1;
  if (!q) {
    info.className = 'findinfo';
    info.textContent = '输入关键词开始查找';
    return;
  }
  const lower = ta.value.toLowerCase();
  const qq = q.toLowerCase();
  let i = 0;
  while (true) {
    const p = lower.indexOf(qq, i);
    if (p < 0) break;
    FIND.hits.push(p);
    i = p + Math.max(1, qq.length);
    if (FIND.hits.length > 2000) break;
  }
  if (!FIND.hits.length) {
    info.className = 'findinfo warn';
    info.textContent = '没有找到「' + q + '」';
  } else {
    info.className = 'findinfo';
    info.textContent = '找到 ' + FIND.hits.length + ' 处';
    findNext();
  }
}

function findStep(dir) {
  const ta = document.getElementById('ta');
  if (!ta || !FIND.hits.length) return;
  FIND.idx = (FIND.idx + dir + FIND.hits.length) % FIND.hits.length;
  const p = FIND.hits[FIND.idx];
  ta.focus();
  ta.setSelectionRange(p, p + FIND.q.length);
  const info = document.getElementById('findInfo');
  if (info) { info.className = 'findinfo'; info.textContent = '第 ' + (FIND.idx + 1) + ' / ' + FIND.hits.length + ' 处'; }
  const lh = parseFloat(getComputedStyle(ta).lineHeight) || 26;
  const before = ta.value.slice(0, p).split('\n').length;
  const target = Math.max(0, (before - 3) * lh);
  if (Math.abs(ta.scrollTop - target) > ta.clientHeight) ta.scrollTop = target;
  syncScroll();
  updateCurrentLine();
}
function findNext() { findStep(1); }
function findPrev() { findStep(-1); }

function replaceOne() {
  const ta = document.getElementById('ta');
  const rep = document.getElementById('repInput').value;
  if (!ta || !FIND.q) return;
  const s = ta.selectionStart;
  if (ta.value.slice(s, s + FIND.q.length) === FIND.q) {
    undoCommit();
    const nv = ta.value.slice(0, s) + rep + ta.value.slice(s + FIND.q.length);
    ta.value = nv;
    E.text = nv;
    markDirty();
    ta.setSelectionRange(s + rep.length, s + rep.length);
    refreshEditor();
    findScan(FIND.q);
    undoPush(true);
  } else {
    findNext();
  }
}

function replaceAll() {
  const ta = document.getElementById('ta');
  const rep = document.getElementById('repInput').value;
  if (!ta || !FIND.q) return;
  const n = ta.value.split(FIND.q).length - 1;
  if (!n) { toast('没有可替换的'); return; }
  undoCommit();
  const nv = ta.value.split(FIND.q).join(rep);
  ta.value = nv;
  E.text = nv;
  markDirty();
  refreshEditor();
  findScan(FIND.q);
  undoPush(true);
  toast('替换了 ' + n + ' 处');
}
