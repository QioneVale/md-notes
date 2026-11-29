/* ============================================================
   视图
   ============================================================ */
const ICON = {
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  more: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.6" fill="currentColor" stroke="none"/></svg>',
  folder: '<svg viewBox="0 0 24 24"><path d="M3 7.5A1.5 1.5 0 014.5 6h4l2 2.4h7A1.5 1.5 0 0119 10v7.5a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 013 17.5z"/></svg>',
  file: '<svg viewBox="0 0 24 24"><path d="M14 3H7a1.6 1.6 0 00-1.6 1.6v14.8A1.6 1.6 0 007 21h10a1.6 1.6 0 001.6-1.6V7.6z"/><path d="M14 3v4.6h4.6"/></svg>',
  save: '<svg viewBox="0 0 24 24"><path d="M5 4h11l3 3v13H5z"/><path d="M8 4v6h7V4M8 20v-6h8v6"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4l10-10-4-4L4 16z"/><path d="M14 6l4 4"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  toc: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h11M4 18h7"/></svg>',
  find: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.2"/><path d="M20 20l-4.3-4.3"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M6 14l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M6 10l6 6 6-6"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/></svg>',
  moon: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"/></svg>',
  empty: '<svg viewBox="0 0 24 24"><path d="M4 19.5V6a2 2 0 012-2h9l5 5v10.5a2 2 0 01-2 2H6a2 2 0 01-2-2z"/><path d="M14 4v6h6M8 13h8M8 17h5"/></svg>'
};

/* ================= 首页 ================= */
function renderHome() {
  const el = document.getElementById('v-home');
  const hasFolder = !!S.folder;
  const items = hasFolder
    ? sortFiles(S.files).map(f => ({ uri: f.uri, name: f.name, treeUri: S.folder.uri, docId: f.docId, size: f.size, mtime: f.mtime }))
    : sortFiles(S.recent.map(r => ({ uri: r.uri, name: r.name, treeUri: r.treeUri || null, docId: r.docId || null, size: 0, mtime: r.mtime })));

  let rows = '';
  if (items.length) {
    rows = items.map((f, i) => {
      const meta = [fmtSize(f.size), f.mtime ? fmtRel(f.mtime) : ''].filter(Boolean).join(' · ');
      return `<div class="row" onclick="openAt(${i})">
        <div class="ri">MD</div>
        <div class="rt"><b>${esc(baseName(f.name))}</b><span>${esc(meta || f.name)}</span></div>
        <button class="more" onclick="event.stopPropagation();rowMenu(${i})">${ICON.more}</button>
      </div>`;
    }).join('');
  }

  const folderBar = hasFolder
    ? `<div class="folderbar" onclick="folderMenu()">
         <div class="fi">${ICON.folder}</div>
         <div class="ft"><b>${esc(S.folder.name)}</b><span>${S.files.length} 个文件 · 点这里更换</span></div>
         <div class="ch">更换</div>
       </div>`
    : '';

  let body;
  if (items.length) {
    body = `<div class="sec"><h4>${hasFolder ? '全部笔记' : '最近打开'}</h4><span>${items.length} 篇</span></div>${rows}`;
  } else if (hasFolder) {
    body = `<div class="empty">${ICON.empty}<h3>这个文件夹里还没有 md</h3>
      <p>点右下角 + 新建一篇，或者换一个放着笔记的文件夹。</p>
      <div class="btns">
        <button class="btn pri" onclick="newDocSheet()">新建一篇</button>
        <button class="btn ghost" onclick="chooseFolder()">换个文件夹</button>
      </div></div>`;
  } else {
    body = `<div class="empty">${ICON.empty}<h3>开始写第一篇</h3>
      <p>可连一个专门放笔记的文件夹，也可以从手机任意位置打开现成的 .md。文件始终留在你的手机上。</p>
      <div class="btns">
        <button class="btn pri" onclick="chooseFolder()">选一个文件夹</button>
        <button class="btn ghost" onclick="chooseFile()">打开一个文件</button>
      </div></div>`;
  }

  el.innerHTML = `
    <div class="top">
      <div class="tb-mid">
        <div class="tb-title">Markdown 笔记</div>
        <div class="tb-sub">${hasFolder ? esc(S.folder.name) + ' · ' + S.files.length + ' 篇' : '文件存在手机上，离线可用'}</div>
      </div>
      <button class="icon-btn" onclick="chooseFile()" title="打开文件">${ICON.file}</button>
      <button class="icon-btn" onclick="openHomeMenu()">${ICON.more}</button>
    </div>
    <div class="listwrap">${folderBar}${body}</div>
    <button class="fab" onclick="newDocSheet()">${ICON.plus}</button>`;
}

/* ================= 编辑器 ================= */
function buildEditor() {
  const el = document.getElementById('v-editor');
  el.innerHTML = `
    <div class="top" id="edTop">
      <button class="icon-btn" onclick="backHome()">${ICON.back}</button>
      <div class="tb-mid" onclick="openRename()">
        <div class="tb-title" id="edTitle">${esc(baseName(E.name))}<span class="dot" id="edDot"></span></div>
        <div class="tb-sub" id="edSub">…</div>
      </div>
      <button class="icon-btn" onclick="openOutline()" title="大纲">${ICON.toc}</button>
      <button class="icon-btn" onclick="openFind()" title="查找">${ICON.find}</button>
      <button class="icon-btn" onclick="saveNow()" title="保存">${ICON.save}</button>
      <button class="icon-btn" onclick="openEditorMenu()">${ICON.more}</button>
    </div>

    <div class="segwrap">
      <div class="seg">
        <button id="segEdit" onclick="setMode('edit')">${ICON.edit}编辑</button>
        <button id="segView" onclick="setMode('view')">${ICON.eye}预览</button>
      </div>
    </div>

    <div class="main">
      <div class="editorwrap">
        <div class="toolwrap"><div class="tools" id="tools">
          <button class="tool" data-t="h1"><b>H1</b></button>
          <button class="tool" data-t="h2"><b>H2</b></button>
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
        <textarea id="ta" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off"
          placeholder="从这里开始写。支持 Markdown 语法，右边「预览」看效果。"></textarea>
        <div id="preview" class="md hidden"></div>
      </div>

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
  ta.addEventListener('input', onEditorInput);
  ta.addEventListener('scroll', () => {
    const top = document.getElementById('edTop');
    if (top) top.classList.toggle('scrolled', ta.scrollTop > 4);
  });
  document.getElementById('tools').addEventListener('click', ev => {
    const b = ev.target.closest('[data-t]');
    if (b) applyTool(b.getAttribute('data-t'));
  });
  const fIn = document.getElementById('findInput');
  if (fIn) fIn.addEventListener('input', e => findScan(e.target.value.trim()));
  const rIn = document.getElementById('repInput');
  if (rIn) rIn.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); replaceOne(); }
  });
  el.dataset.built = E._sig || '1';
}

function renderEditor() {
  const el = document.getElementById('v-editor');
  if (!E) { VIEW = 'home'; renderHome(); return; }
  if (!el.dataset.built || el.dataset.built !== (E._sig || '1')) buildEditor();
  renderEditorHead();
  setMode(E.mode || 'edit', true);
  updateStatusBar();
}

function renderEditorHead() {
  const t = document.getElementById('edTitle');
  const d = document.getElementById('edDot');
  if (t) t.innerHTML = esc(baseName(E.name)) + '<span class="dot' + (E.dirty ? ' on' : '') + '" id="edDot"></span>';
  updateStatusBar();
}

function updateStatusBar() {
  if (!E) return;
  const c = MD.count(E.text);
  const left = document.getElementById('statLeft');
  const right = document.getElementById('statRight');
  const sub = document.getElementById('edSub');
  if (sub) sub.textContent = (E.dirty ? '未保存' : (E.savedAt ? '已保存' : '未保存'))
    + ' · ' + c.words + ' 字';
  if (left) left.innerHTML = '<b>' + c.words + '</b> 字 · ' + c.lines + ' 行';
  if (right) {
    right.className = 'savemark' + (E.err ? ' err' : E.dirty ? ' dirty' : '');
    right.innerHTML = '<i></i><span>' + (E.err ? '保存失败' : E.dirty ? '未保存' : '已保存' + (E.savedAt ? ' ' + fmtClock(E.savedAt) : '')) + '</span>';
  }
  const dot = document.getElementById('edDot');
  if (dot) dot.classList.toggle('on', !!E.dirty);
}

function onEditorInput() {
  if (!E) return;
  const ta = document.getElementById('ta');
  E.text = ta.value;
  markDirty();
  if (E.mode === 'view') renderPreview();
}

function focusEditor(end) {
  const ta = document.getElementById('ta');
  if (!ta) return;
  ta.focus();
  const n = ta.value.length;
  if (end) ta.setSelectionRange(n, n);
}

function setMode(m, silent) {
  if (!E) return;
  E.mode = m;
  const ta = document.getElementById('ta');
  const pv = document.getElementById('preview');
  const se = document.getElementById('segEdit');
  const sv = document.getElementById('segView');
  const tools = document.getElementById('tools');
  if (!ta || !pv) return;
  if (m === 'view') {
    renderPreview();
    ta.classList.add('hidden');
    pv.classList.remove('hidden');
    if (se) se.classList.remove('on');
    if (sv) sv.classList.add('on');
    if (tools) tools.style.display = 'none';
    ta.blur();
  } else {
    ta.classList.remove('hidden');
    pv.classList.add('hidden');
    if (se) se.classList.add('on');
    if (sv) sv.classList.remove('on');
    if (tools) tools.style.display = 'flex';
    if (!silent) setTimeout(() => ta.focus(), 60);
  }
  applyTheme();
}

function renderPreview() {
  const pv = document.getElementById('preview');
  if (!pv || !E) return;
  const r = MD.render(E.text);
  let html = r.html || '<p style="color:var(--ink3)">还没有内容</p>';
  if (typeof FIND !== 'undefined' && FIND && FIND.q && FIND.q.length >= 1) {
    html = html.split(MD.esc(FIND.q)).join('<span class="hlt">' + MD.esc(FIND.q) + '</span>');
  }
  pv.innerHTML = html;
  pv.scrollTop = 0;
}

/* ================= 工具条 ================= */
function applyTool(t) {
  const ta = document.getElementById('ta');
  if (!ta || !E) return;
  if (E.mode === 'view') { setMode('edit'); setTimeout(() => applyTool(t), 80); return; }
  ta.focus();
  const s = ta.selectionStart, e2 = ta.selectionEnd;
  const v = ta.value;
  const sel = v.slice(s, e2);

  const wrap = (a, b, ph) => {
    const inner = sel || ph || '';
    const nv = v.slice(0, s) + a + inner + b + v.slice(e2);
    const cs = s + a.length;
    setVal(nv, cs, cs + inner.length);
  };

  const linePrefix = (p, toggle) => {
    const ls = v.lastIndexOf('\n', s - 1) + 1;
    let le = v.indexOf('\n', e2);
    if (le < 0) le = v.length;
    const seg = v.slice(ls, le);
    const lines = seg.split('\n');
    const has = lines.every(l => l.startsWith(p));
    const out = lines.map(l => {
      if (has) return l.slice(p.length);
      return /^(\s*)([-*+]\s|\d+[.)]\s|>\s?|#{1,6}\s)?/.test(l) ? l.replace(/^(\s*)([-*+]\s|\d+[.)]\s|>\s?|#{1,6}\s)?/, '$1' + p) : p + l;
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
    case 'image': wrap('![', '](图片路径)', '图片说明'); break;
    case 'hr': {
      const nv = v.slice(0, s) + '\n---\n' + v.slice(e2);
      setVal(nv, s + 5, s + 5);
      break;
    }
    case 'table': {
      const tpl = '\n| 列一 | 列二 |\n| --- | --- |\n| 内容 | 内容 |\n';
      const nv = v.slice(0, s) + tpl + v.slice(e2);
      setVal(nv, s + tpl.length, s + tpl.length);
      break;
    }
  }
}

function setVal(nv, cs, ce) {
  const ta = document.getElementById('ta');
  ta.value = nv;
  ta.setSelectionRange(cs, ce);
  E.text = nv;
  markDirty();
  ta.focus();
}

/* ================= 大纲 ================= */
function openOutline() {
  if (!E) return;
  const r = MD.render(E.text);
  const hs = r.headings;
  let body;
  if (!hs.length) {
    body = '<div class="toc"><div class="none">还没有标题。用 # 开头写一行，就会出现在这里。</div></div>';
  } else {
    body = '<div class="toc">' + hs.map(h =>
      `<button class="l${Math.min(h.level, 4)}" data-act="jump" data-hid="${h.id}">${esc(h.text || '未命名标题')}</button>`
    ).join('') + '</div>';
  }
  openSheet({
    title: '大纲',
    desc: hs.length ? hs.length + ' 个标题' : '',
    body,
    actions: {
      jump: el => {
        const id = el.getAttribute('data-hid');
        closeSheet();
        setMode('view', true);
        setTimeout(() => {
          const t = document.getElementById(id);
          if (t) t.scrollIntoView({ block: 'start', behavior: 'smooth' });
        }, 80);
      }
    }
  });
}

/* ================= 查找替换 ================= */
let FIND = { q: '', hits: [], idx: -1 };

function openFind() {
  const bar = document.getElementById('findbar');
  if (!bar) return;
  bar.classList.add('on');
  const i = document.getElementById('findInput');
  if (E.mode === 'view') setMode('edit', true);
  setTimeout(() => { i.focus(); i.select(); }, 80);
}

function closeFind() {
  const bar = document.getElementById('findbar');
  if (bar) bar.classList.remove('on');
  FIND = { q: '', hits: [], idx: -1 };
  if (E) renderPreview();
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
    i = p + qq.length;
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
  // 让选区进视口
  const lh = parseFloat(getComputedStyle(ta).lineHeight) || 26;
  const before = ta.value.slice(0, p).split('\n').length;
  const target = Math.max(0, (before - 3) * lh);
  if (Math.abs(ta.scrollTop - target) > ta.clientHeight) ta.scrollTop = target;
}
function findNext() { findStep(1); }
function findPrev() { findStep(-1); }

function replaceOne() {
  const ta = document.getElementById('ta');
  const rep = document.getElementById('repInput').value;
  if (!ta || !FIND.q) return;
  const s = ta.selectionStart;
  if (ta.value.slice(s, s + FIND.q.length) === FIND.q) {
    const nv = ta.value.slice(0, s) + rep + ta.value.slice(s + FIND.q.length);
    ta.value = nv;
    E.text = nv;
    markDirty();
    ta.setSelectionRange(s + rep.length, s + rep.length);
    findScan(FIND.q);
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
  const nv = ta.value.split(FIND.q).join(rep);
  ta.value = nv;
  E.text = nv;
  markDirty();
  findScan(FIND.q);
  toast('替换了 ' + n + ' 处');
}

/* ================= 首页操作 ================= */
function rowItems() {
  return S.folder
    ? sortFiles(S.files).map(f => ({ uri: f.uri, name: f.name, treeUri: S.folder.uri, docId: f.docId, size: f.size, mtime: f.mtime }))
    : sortFiles(S.recent.map(r => ({ uri: r.uri, name: r.name, treeUri: r.treeUri || null, docId: r.docId || null, mtime: r.mtime })));
}

function openAt(i) {
  const it = rowItems()[i];
  if (it) openFile(it);
}

function rowMenu(i) {
  const it = rowItems()[i];
  if (!it) return;
  const inFolder = !!it.treeUri && !!it.docId;
  openSheet({
    title: baseName(it.name),
    desc: inFolder ? '在已连接的文件夹里' : '通过「打开」进来的文件',
    body: `<div class="menu">
      <button data-act="open">${ICON.edit}<b>打开</b></button>
      ${inFolder ? `<button data-act="rename"><svg viewBox="0 0 24 24"><path d="M4 20h4l10-10-4-4L4 16z"/><path d="M14 6l4 4"/></svg><b>重命名</b></button>` : ''}
      <button data-act="html"><svg viewBox="0 0 24 24"><path d="M14 3H7a1.6 1.6 0 00-1.6 1.6v14.8A1.6 1.6 0 007 21h10a1.6 1.6 0 001.6-1.6V7.6z"/><path d="M14 3v4.6h4.6"/></svg><b>导出 HTML</b></button>
      ${inFolder ? `<button class="danger" data-act="del"><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/></svg><b>删除</b></button>` : ''}
    </div>`,
    actions: {
      open: () => { closeSheet(); openFile(it); },
      rename: () => { closeSheet(); openRenameSheet(it, null); },
      html: () => { closeSheet(); exportItemHtml(it); },
      del: () => { closeSheet(); confirmDelete(it); }
    }
  });
}

async function exportItemHtml(it) {
  if (!hasNative()) { toast('浏览器里导不了'); return; }
  try {
    const r = await call('readFile', { uri: it.uri });
    const html = docHtml(baseName(it.name), MD.render(r.text || '').html);
    const out = await call('saveAs', { filename: baseName(it.name) + '.html', mime: 'text/html', text: html });
    toast('已导出 ' + (out.name || 'HTML'));
  } catch (e) {
    if (String(e.message || e).indexOf('cancel') < 0) toast('导出失败：' + (e.message || e));
  }
}

function confirmDelete(it) {
  openSheet({
    title: '删除这篇笔记？',
    desc: '文件会从手机里删掉，不进回收站。',
    body: `<div class="field"><label>文件</label><div style="font-size:14px;color:var(--ink2);padding:4px 0">${esc(it.name)}</div></div>`,
    foot: `<button class="btn ghost" data-act="cancel">取消</button><button class="btn danger" data-act="do">删除</button>`,
    actions: {
      cancel: closeSheet,
      do: async () => {
        closeSheet();
        try {
          await call('deleteDoc', { treeUri: it.treeUri, docId: it.docId });
          await refreshFolder(true);
          toast('已删除');
        } catch (e) { toast('删不掉：' + (e.message || e)); }
      }
    }
  });
}

function openRenameSheet(it, cb) {
  openSheet({
    title: '重命名',
    body: `<div class="field"><label>文件名</label>
      <input id="rnInput" value="${esc(baseName(it.name))}" autocapitalize="off" autocomplete="off"></div>
      <div style="font-size:12px;color:var(--ink2);margin-top:-6px">不用写 .md，会自动补上</div>`,
    foot: `<button class="btn ghost" data-act="cancel">取消</button><button class="btn pri" data-act="ok">改名</button>`,
    onMount: () => {
      const i = document.getElementById('rnInput');
      if (i) { i.focus(); i.select(); }
    },
    actions: {
      cancel: closeSheet,
      ok: async () => {
        const v = safeName(document.getElementById('rnInput').value);
        if (!v) { toast('名字不能空'); return; }
        const nm = isMd(v) ? v : v + '.md';
        closeSheet();
        try {
          const r = await call('renameDoc', { treeUri: it.treeUri, docId: it.docId, name: nm });
          if (!r.ok) { toast('系统不允许改名'); return; }
          await refreshFolder(true);
          toast('已改名');
          if (cb) cb(nm);
        } catch (e) { toast('改名失败：' + (e.message || e)); }
      }
    }
  });
}

function folderMenu() {
  if (!S.folder) { chooseFolder(); return; }
  openSheet({
    title: S.folder.name,
    desc: S.files.length + ' 个文件',
    body: `<div class="menu">
      <button data-act="refresh">${ICON.folder}<b>刷新列表</b></button>
      <button data-act="change">${ICON.folder}<b>换一个文件夹</b></button>
      <button data-act="open">${ICON.file}<b>打开单个文件</b><span class="tail">不在此文件夹</span></button>
      <button class="danger" data-act="off">${ICON.close}<b>断开这个文件夹</b><small>笔记不会被删，只是不再显示</small></button>
    </div>`,
    actions: {
      refresh: async () => { closeSheet(); await refreshFolder(); toast('已刷新'); },
      change: () => { closeSheet(); chooseFolder(); },
      open: () => { closeSheet(); chooseFile(); },
      off: () => {
        closeSheet();
        S.folder = null; S.files = []; save(); renderHome(); toast('已断开');
      }
    }
  });
}

function newDocSheet() {
  const d = new Date();
  const def = '未命名 ' + (d.getMonth() + 1) + '-' + d.getDate();
  openSheet({
    title: '新建一篇',
    desc: S.folder ? '会存到「' + S.folder.name + '」里' : '还没有连文件夹，保存时会让你选位置',
    body: `<div class="field"><label>文件名</label>
      <input id="ndInput" value="${esc(def)}" autocapitalize="off" autocomplete="off"></div>`,
    foot: `<button class="btn ghost" data-act="cancel">取消</button><button class="btn pri" data-act="ok">新建</button>`,
    onMount: () => { const i = document.getElementById('ndInput'); if (i) { i.focus(); i.select(); } },
    actions: {
      cancel: closeSheet,
      ok: () => {
        const v = document.getElementById('ndInput').value;
        closeSheet();
        createFile(v);
      }
    }
  });
}

/* ================= 编辑器菜单 ================= */
function openEditorMenu() {
  if (!E) return;
  openSheet({
    title: baseName(E.name),
    desc: E.uri ? (E.treeUri ? '在当前文件夹里' : '单独打开的文件') : '还没保存过',
    body: `<div class="menu">
      <button data-act="rename">${ICON.edit}<b>重命名</b></button>
      <button data-act="saveas">${ICON.save}<b>另存为</b><span class="tail">存一份副本</span></button>
      <button data-act="html">${ICON.file}<b>导出 HTML</b></button>
      <button data-act="pdf"><svg viewBox="0 0 24 24"><path d="M6 9V3h12v6M6 18H4v-5h16v5h-2"/><rect x="6" y="14" width="12" height="7"/></svg><b>导出 PDF</b><small>走系统打印，选「另存为 PDF」</small></button>
      <button data-act="size">${ICON.edit}<b>字号</b><span class="tail">${S.size === 's' ? '小' : S.size === 'l' ? '大' : '中'}</span></button>
      <button data-act="theme">${resolveDark() ? ICON.moon : ICON.sun}<b>主题</b><span class="tail">${S.theme === 'auto' ? '跟随系统' : S.theme === 'dark' ? '深色' : '浅色'}</span></button>
      ${E.treeUri && E.docId ? `<button class="danger" data-act="del">${ICON.close}<b>删除这篇</b></button>` : ''}
    </div>`,
    actions: {
      rename: () => { closeSheet(); openRename(); },
      saveas: async () => { closeSheet(); await saveAsDialog(); },
      html: () => { closeSheet(); exportHtml(); },
      pdf: () => { closeSheet(); exportPdf(); },
      size: () => { closeSheet(); openSizeSheet(); },
      theme: () => { closeSheet(); openThemeSheet(); },
      del: () => {
        closeSheet();
        openSheet({
          title: '删除这篇？',
          desc: '文件会从手机里删掉。',
          foot: `<button class="btn ghost" data-act="c">取消</button><button class="btn danger" data-act="d">删除</button>`,
          actions: { c: closeSheet, d: () => { closeSheet(); deleteCurrent(); } }
        });
      }
    }
  });
}

function openRename() {
  if (!E) return;
  if (!E.treeUri || !E.docId) {
    openSheet({
      title: '改名',
      desc: '这个文件是单独打开的，改名会用「另存为」存成新名字。',
      body: `<div class="field"><label>新文件名</label><input id="rcInput" value="${esc(baseName(E.name))}"></div>`,
      foot: `<button class="btn ghost" data-act="c">取消</button><button class="btn pri" data-act="ok">继续</button>`,
      onMount: () => { const i = document.getElementById('rcInput'); if (i) { i.focus(); i.select(); } },
      actions: {
        c: closeSheet,
        ok: async () => {
          const v = safeName(document.getElementById('rcInput').value);
          if (!v) return;
          closeSheet();
          E.name = isMd(v) ? v : v + '.md';
          await saveAsDialog();
        }
      }
    });
    return;
  }
  openRenameSheet({ uri: E.uri, name: E.name, treeUri: E.treeUri, docId: E.docId }, nm => {
    renderEditorHead();
  });
}

function openSizeSheet() {
  openSheet({
    title: '字号',
    body: `<div class="menu">
      <button data-act="s" data-v="s"><b>小</b><span class="tail">14</span></button>
      <button data-act="s" data-v="m"><b>中</b><span class="tail">15.5</span></button>
      <button data-act="s" data-v="l"><b>大</b><span class="tail">17.5</span></button>
    </div>`,
    actions: {
      s: el => { S.size = el.getAttribute('data-v'); save(); applyTheme(); closeSheet(); }
    }
  });
}

function openThemeSheet() {
  openSheet({
    title: '主题',
    body: `<div class="menu">
      <button data-act="t" data-v="auto"><b>跟随系统</b></button>
      <button data-act="t" data-v="light"><b>浅色</b></button>
      <button data-act="t" data-v="dark"><b>深色</b></button>
    </div>`,
    actions: {
      t: el => { S.theme = el.getAttribute('data-v'); save(); applyTheme(); closeSheet(); if (VIEW === 'editor' && E && E.mode === 'view') renderPreview(); }
    }
  });
}

function openHomeMenu() {
  openSheet({
    title: '设置',
    body: `<div class="menu">
      <button data-act="theme">${resolveDark() ? ICON.moon : ICON.sun}<b>主题</b><span class="tail">${S.theme === 'auto' ? '跟随系统' : S.theme === 'dark' ? '深色' : '浅色'}</span></button>
      <button data-act="size">${ICON.edit}<b>正文字号</b><span class="tail">${S.size === 's' ? '小' : S.size === 'l' ? '大' : '中'}</span></button>
      <button data-act="sort">${ICON.toc}<b>排序</b><span class="tail">${S.sort === 'name' ? '按文件名' : '按修改时间'}</span></button>
      <button data-act="open">${ICON.file}<b>打开单个文件</b></button>
      <button data-act="about">${ICON.empty}<b>关于</b><span class="tail">v1.0</span></button>
    </div>`,
    actions: {
      theme: () => { closeSheet(); openThemeSheet(); },
      size: () => { closeSheet(); openSizeSheet(); },
      sort: () => { S.sort = S.sort === 'name' ? 'mtime' : 'name'; save(); closeSheet(); renderHome(); },
      open: () => { closeSheet(); chooseFile(); },
      about: () => { closeSheet(); openAbout(); }
    }
  });
}

function openAbout() {
  openSheet({
    title: 'Markdown 笔记',
    desc: 'v1.0 · 纯离线',
    body: `<div style="font-size:13.5px;line-height:1.75;color:var(--ink2);padding:4px 0 10px">
      <p style="margin:0 0 10px">手机上写 md 的小工具。文件存在你自己的文件夹里，App 不联网、不上传、不收集任何东西。</p>
      <p style="margin:0 0 10px"><b style="color:var(--ink)">支持</b>：标题、粗斜体、删除线、代码块、引用、列表、任务清单、表格、链接、图片、分割线。</p>
      <p style="margin:0 0 10px"><b style="color:var(--ink)">导出</b>：HTML 直接存文件；PDF 走系统打印，在面板里选「另存为 PDF」。</p>
      <p style="margin:0"><b style="color:var(--ink)">注意</b>：预览里的图片只能显示网络地址；本地相对路径的图片，安卓 WebView 读不到文件，会显示成空白。</p>
    </div>`,
    foot: `<button class="btn pri" data-act="ok">知道了</button>`,
    actions: { ok: closeSheet }
  });
}
