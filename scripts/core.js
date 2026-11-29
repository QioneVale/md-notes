/* ============================================================
   状态 / 存储 / 原生文件封装
   ============================================================ */
const KEY = 'mdnotes.v1';
const DKEY = 'mdnotes.draft';
const VERSION = 1;

const DEFAULT_STATE = {
  v: VERSION,
  folder: null,        // {uri,name} 已授权的文件夹
  files: [],           // 当前文件夹里的文件
  recent: [],          // [{uri,name,mtime}] 单独打开过的文件
  theme: 'auto',       // auto | light | dark
  size: 'm',           // s | m | l
  last: null,          // 上次编辑的文件
  sort: 'mtime'        // mtime | name
};

let S = JSON.parse(JSON.stringify(DEFAULT_STATE));
let E = null;          // 当前编辑的文件
let VIEW = 'home';
let WIPE_TIMER = null;

/* ---------------- 存储 ---------------- */
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const o = JSON.parse(raw);
      S = Object.assign(JSON.parse(JSON.stringify(DEFAULT_STATE)), o || {});
      if (!Array.isArray(S.files)) S.files = [];
      if (!Array.isArray(S.recent)) S.recent = [];
    }
  } catch (e) { console.warn('load fail', e); }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
}
function saveDraft() {
  try {
    if (E && E.dirty && E.text != null) {
      localStorage.setItem(DKEY, JSON.stringify({ uri: E.uri, name: E.name, text: E.text, at: Date.now() }));
    } else if (!E || !E.dirty) {
      localStorage.removeItem(DKEY);
    }
  } catch (e) { }
}
function readDraft(uri) {
  try {
    const raw = localStorage.getItem(DKEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || (uri && d.uri && d.uri !== uri)) return null;
    if (Date.now() - d.at > 1000 * 60 * 60 * 24 * 7) return null;
    return d;
  } catch (e) { return null; }
}
function clearDraft() { try { localStorage.removeItem(DKEY); } catch (e) { } }

/* ---------------- 原生桥 ---------------- */
function P() {
  return (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.MdFiles) || null;
}
function hasNative() { return !!P(); }

function call(method, args) {
  const p = P();
  if (!p || typeof p[method] !== 'function') {
    return Promise.reject(new Error('NOT_NATIVE'));
  }
  return p[method](args || {});
}

/* ---------------- 小工具 ---------------- */
const esc = MD.esc;

function uid() { return Math.random().toString(36).slice(2, 9); }

function toast(msg, ms) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('on'), ms || 2000);
}

function fmtSize(n) {
  if (!n) return '';
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB';
  return (n / 1048576).toFixed(1) + ' MB';
}

function fmtRel(ms) {
  if (!ms) return '';
  const d = Date.now() - ms;
  if (d < 0) return '刚刚';
  if (d < 60000) return '刚刚';
  if (d < 3600000) return Math.floor(d / 60000) + ' 分钟前';
  if (d < 86400000) return Math.floor(d / 3600000) + ' 小时前';
  if (d < 86400000 * 2) return '昨天';
  if (d < 86400000 * 7) return Math.floor(d / 86400000) + ' 天前';
  const t = new Date(ms);
  return (t.getMonth() + 1) + '月' + t.getDate() + '日';
}

function fmtClock(ms) {
  if (!ms) return '';
  const t = new Date(ms);
  const p = n => (n < 10 ? '0' + n : n);
  return p(t.getHours()) + ':' + p(t.getMinutes());
}

function safeName(s) {
  return String(s || '').replace(/[\\/:*?"<>|\n\r\t]/g, '').trim();
}

function baseName(n) {
  return String(n || '').replace(/\.(md|markdown|mdown|txt|text)$/i, '');
}

function isMd(n) { return /\.(md|markdown|mdown|txt|text)$/i.test(n || ''); }

/* ---------------- 主题 ---------------- */
function resolveDark() {
  if (E && E.mode === 'view') { /* 预览也跟随主题 */ }
  if (S.theme === 'dark') return true;
  if (S.theme === 'light') return false;
  return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
}

function applyTheme() {
  const dark = resolveDark();
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#131518' : '#faf8f4');
  document.documentElement.style.setProperty('--fs', fontSizePx() + 'px');
  const ta = document.getElementById('ta');
  if (ta) ta.style.fontSize = fontSizePx() + 'px';
  const pv = document.getElementById('preview');
  if (pv) pv.style.fontSize = (fontSizePx() + 0.5) + 'px';
}

function fontSizePx() {
  return S.size === 's' ? 14 : S.size === 'l' ? 17.5 : 15.5;
}

/* ---------------- 文件操作 ---------------- */
function sortFiles(list) {
  const a = list.slice();
  if (S.sort === 'name') a.sort((x, y) => x.name.localeCompare(y.name, 'zh'));
  else a.sort((x, y) => (y.mtime || 0) - (x.mtime || 0));
  return a;
}

async function refreshFolder(silent) {
  if (!S.folder || !hasNative()) return;
  try {
    const r = await call('listFolder', { uri: S.folder.uri });
    S.files = (r.files || []).map(f => ({
      uri: f.uri, docId: f.docId, name: f.name, size: f.size, mtime: f.mtime
    }));
    save();
    if (VIEW === 'home') renderHome();
  } catch (e) {
    if (!silent) toast('文件夹打不开了，重新选一下');
    S.folder = null;
    S.files = [];
    save();
    if (VIEW === 'home') renderHome();
  }
}

async function chooseFolder() {
  if (!hasNative()) { toast('浏览器里用不了文件夹，装到手机上再用'); return; }
  try {
    const r = await call('pickFolder');
    S.folder = { uri: r.uri, name: r.name || '文件夹' };
    S.files = [];
    save();
    await refreshFolder();
    toast('已连接「' + S.folder.name + '」');
  } catch (e) {
    if (String(e.message || e).indexOf('cancel') < 0) toast('没选成：' + (e.message || e));
  }
}

async function chooseFile() {
  if (!hasNative()) { toast('浏览器里打不开手机文件'); return; }
  try {
    const r = await call('pickFile');
    await openFile({ uri: r.uri, name: r.name, treeUri: null, docId: null });
  } catch (e) {
    if (String(e.message || e).indexOf('cancel') < 0) toast('打不开：' + (e.message || e));
  }
}

async function openFile(item) {
  if (!hasNative()) { toast('浏览器里打不开手机文件'); return; }
  if (E && E.dirty) {
    if (!E.uri) {
      if (E.text.trim()) { const ok = await saveAsDialog(); if (!ok) return; }
    } else {
      await persist(true);
    }
  }
  const it = item || {};
  try {
    const r = await call('readFile', { uri: it.uri });
    const text = r.text || '';
    E = {
      uri: it.uri,
      docId: it.docId || null,
      treeUri: it.treeUri || null,
      name: r.name || it.name || '未命名.md',
      text,
      dirty: false,
      mode: it.mode === 'view' ? 'view' : 'edit',
      savedAt: Date.now(),
      err: '',
      _sig: uid()
    };
    // 有未保存的草稿就接上
    const d = readDraft(it.uri);
    if (d && d.text != null && d.text !== text) {
      E.text = d.text;
      E.dirty = true;
      toast('接上了上次没保存的修改', 2600);
    }
    S.last = { uri: E.uri, name: E.name, treeUri: E.treeUri, docId: E.docId };
    touchRecent(E);
    save();
    VIEW = 'editor';
    render();
    setTimeout(() => {
      const ta = document.getElementById('ta');
      if (ta) { ta.scrollTop = 0; ta.setSelectionRange(0, 0); }
      const pv = document.getElementById('preview');
      if (pv) pv.scrollTop = 0;
    }, 120);
  } catch (e) {
    toast('打不开：' + (e.message || e) + '（可能权限失效，重选文件）');
  }
}

function touchRecent(f) {
  const rest = S.recent.filter(x => x.uri !== f.uri);
  rest.unshift({
    uri: f.uri, name: f.name, mtime: Date.now(),
    treeUri: f.treeUri || null, docId: f.docId || null
  });
  S.recent = rest.slice(0, 10);
}

async function createFile(name) {
  let nm = safeName(name) || '未命名';
  if (!isMd(nm)) nm += '.md';
  if (!hasNative()) { toast('浏览器里建不了文件'); return; }
  if (S.folder) {
    try {
      const r = await call('createDoc', { treeUri: S.folder.uri, name: nm });
      await refreshFolder(true);
      await openFile({ uri: r.uri, name: r.name || nm, treeUri: S.folder.uri, docId: r.docId });
      return;
    } catch (e) {
      const m = String(e.message || e);
      toast('新建失败：' + m);
      return;
    }
  }
  // 没授权文件夹：先存成一份
  E = {
    uri: null, docId: null, treeUri: null,
    name: nm, text: '', dirty: true, mode: 'edit',
    savedAt: 0, err: '', _sig: uid()
  };
  VIEW = 'editor';
  render();
  setTimeout(() => { focusEditor(true); }, 260);
}

/* ---------------- 保存 ---------------- */
let SAVE_TIMER = null;

function markDirty() {
  if (!E) return;
  E.dirty = true;
  E.err = '';
  updateStatusBar();
  clearTimeout(SAVE_TIMER);
  SAVE_TIMER = setTimeout(() => persist(false), 1200);
  clearTimeout(WIPE_TIMER);
  WIPE_TIMER = setTimeout(saveDraft, 400);
}

async function persist(quiet) {
  if (!E || !E.dirty) return true;
  if (!E.uri) {
    if (!quiet) toast('还没选保存位置，点右上角「保存」');
    else if (!E.hinted) { E.hinted = true; toast('还没选保存位置，写好点右上角保存', 2800); }
    return false;
  }
  if (!hasNative()) return false;
  try {
    await call('writeFile', { uri: E.uri, text: E.text });
    E.dirty = false;
    E.savedAt = Date.now();
    E.err = '';
    clearDraft();
    updateStatusBar();
    // 更新列表里的时间
    const f = S.files.find(x => x.uri === E.uri);
    if (f) { f.mtime = Date.now(); f.size = E.text.length; save(); }
    const r = S.recent.find(x => x.uri === E.uri);
    if (r) { r.mtime = Date.now(); save(); }
    return true;
  } catch (e) {
    E.err = String(e.message || e);
    updateStatusBar();
    if (!quiet) toast('保存失败：' + E.err);
    return false;
  }
}

async function saveNow() {
  if (!E) return;
  if (!E.uri) { await saveAsDialog(); return; }
  const ok = await persist(false);
  if (ok) toast('已保存');
}

async function saveAsDialog() {
  if (!E) return false;
  if (!hasNative()) { toast('浏览器里存不了'); return false; }
  try {
    const r = await call('saveAs', {
      filename: E.name || '未命名.md',
      mime: 'text/markdown',
      text: E.text
    });
    E.uri = r.uri;
    E.name = r.name || E.name;
    E.dirty = false;
    E.savedAt = Date.now();
    E.treeUri = null;
    E.docId = null;
    S.last = { uri: E.uri, name: E.name, treeUri: null, docId: null };
    touchRecent(E);
    save();
    clearDraft();
    toast('已存到 ' + E.name);
    renderEditorHead();
    updateStatusBar();
    return true;
  } catch (e) {
    const m = String(e.message || e);
    if (m.indexOf('cancel') < 0) toast('保存失败：' + m);
    return false;
  }
}

/* ---------------- 导出 ---------------- */
function docHtml(title, bodyHtml) {
  return '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<title>' + esc(title || '笔记') + '</title><style>'
    + '@page{margin:18mm 16mm}'
    + 'body{margin:0;background:#fff;color:#1d2124;'
    + 'font-family:-apple-system,"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif;'
    + 'font-size:15.5px;line-height:1.75;-webkit-font-smoothing:antialiased}'
    + '.md{max-width:760px;margin:0 auto;padding:24px 20px 60px;word-wrap:break-word}'
    + '.md h1,.md h2,.md h3,.md h4,.md h5,.md h6{font-weight:600;line-height:1.35;margin:1.5em 0 .6em}'
    + '.md h1{font-size:1.62em;border-bottom:1px solid #e4e1d8;padding-bottom:.3em}'
    + '.md h2{font-size:1.34em;border-bottom:1px solid #e4e1d8;padding-bottom:.28em}'
    + '.md h3{font-size:1.14em}'
    + '.md p{margin:.8em 0}'
    + '.md a{color:#2b4c7e;text-decoration:none;border-bottom:1px solid rgba(43,76,126,.35)}'
    + '.md blockquote{margin:1em 0;padding:.1em 0 .1em 14px;border-left:3px solid #cfd7e4;color:#5c6068}'
    + '.md code{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.88em;background:#f4f2ec;padding:.15em .38em;border-radius:4px}'
    + '.md pre{background:#f4f2ec;padding:12px 14px;border-radius:8px;overflow-x:auto;border:1px solid #e8e5dc}'
    + '.md pre code{background:none;padding:0;font-size:.86em;white-space:pre-wrap;word-break:break-word}'
    + '.md .tbl{overflow-x:auto;margin:1em 0}'
    + '.md table{border-collapse:collapse;margin:0;font-size:.92em;width:100%}'
    + '.md th,.md td{border:1px solid #ddd9cf;padding:7px 11px;text-align:left;vertical-align:top}'
    + '.md th{background:#f6f4ee;font-weight:600}'
    + '.md img{max-width:100%;height:auto}'
    + '.md hr{border:0;border-top:1px solid #e4e1d8;margin:1.8em 0}'
    + '.md ul.task{list-style:none;padding-left:.2em}'
    + '.md ul.task li{list-style:none}'
    + '.md ul.task input{margin-right:7px}'
    + '@media print{.md{max-width:none;padding:0}pre,blockquote,table{page-break-inside:avoid}h1,h2,h3{page-break-after:avoid}}'
    + '</style></head><body><article class="md">' + bodyHtml + '</article></body></html>';
}

function currentHtml() {
  const r = MD.render(E ? E.text : '');
  const title = E ? baseName(E.name) : '笔记';
  return { title, html: docHtml(title, r.html) };
}

async function exportHtml() {
  if (!E || !E.text.trim()) { toast('这篇还是空的'); return; }
  if (!hasNative()) { toast('浏览器里导不了'); return; }
  const { title, html } = currentHtml();
  try {
    const r = await call('saveAs', { filename: title + '.html', mime: 'text/html', text: html });
    toast('已导出 ' + (r.name || 'HTML'));
  } catch (e) {
    if (String(e.message || e).indexOf('cancel') < 0) toast('导出失败：' + (e.message || e));
  }
}

async function exportPdf() {
  if (!E || !E.text.trim()) { toast('这篇还是空的'); return; }
  if (!hasNative()) { toast('浏览器里导不了 PDF'); return; }
  const { title, html } = currentHtml();
  try {
    await call('printHtml', { html, name: title });
    toast('在打印面板里选「另存为 PDF」', 3600);
  } catch (e) {
    toast('调不起打印：' + (e.message || e));
  }
}

/* ---------------- 重命名 / 删除 ---------------- */
async function renameCurrent(newName) {
  if (!E) return;
  let nm = safeName(newName);
  if (!nm) { toast('名字不能空'); return; }
  if (!isMd(nm)) nm += '.md';
  if (!E.treeUri || !E.docId) {
    // 单文件打开：用另存为换名
    E.name = nm;
    await saveAsDialog();
    return;
  }
  try {
    const r = await call('renameDoc', { treeUri: E.treeUri, docId: E.docId, name: nm });
    if (!r.ok) { toast('系统不允许改名'); return; }
    E.name = nm;
    E.uri = r.uri || E.uri;
    S.last = { uri: E.uri, name: nm, treeUri: E.treeUri, docId: E.docId };
    save();
    await refreshFolder(true);
    renderEditorHead();
    toast('已改名');
  } catch (e) {
    toast('改名失败：' + (e.message || e));
  }
}

async function deleteCurrent() {
  if (!E) return;
  if (!E.treeUri || !E.docId) {
    toast('这个文件是通过「打开」进来的，去系统的文件管理里删');
    return;
  }
  try {
    await call('deleteDoc', { treeUri: E.treeUri, docId: E.docId });
    E = null;
    clearDraft();
    S.last = null;
    save();
    await refreshFolder(true);
    VIEW = 'home';
    render();
    toast('已删除');
  } catch (e) {
    toast('删不掉：' + (e.message || e));
  }
}

/* ---------------- 视图切换 ---------------- */
function openEditorView() {
  VIEW = 'editor';
  render();
}

async function backHome() {
  if (E && E.dirty) {
    if (!E.uri) {
      // 还没选保存位置：先让用户存下来，避免内容只留在内存里
      if (E.text.trim()) {
        const ok = await saveAsDialog();
        if (!ok) return;
      }
    } else {
      await persist(true);
    }
  }
  VIEW = 'home';
  if (E) S.last = { uri: E.uri, name: E.name, treeUri: E.treeUri, docId: E.docId };
  save();
  render();
}

/* ---------------- 弹层 ---------------- */
let SHEET_ACTIONS = {};

function openSheet(cfg) {
  const mask = document.getElementById('mask');
  const sheet = document.getElementById('sheet');
  const head = document.getElementById('shHead');
  const body = document.getElementById('shBody');
  const foot = document.getElementById('shFoot');

  head.innerHTML = (cfg.title ? '<h3>' + esc(cfg.title) + '</h3>' : '')
    + (cfg.desc ? '<p>' + esc(cfg.desc) + '</p>' : '');
  body.innerHTML = cfg.body || '';
  foot.innerHTML = cfg.foot || '';
  foot.style.display = (cfg.foot ? 'flex' : 'none');

  SHEET_ACTIONS = cfg.actions || {};
  sheet.classList.add('on');
  mask.classList.add('on');
  sheet._cfg = cfg;

  if (cfg.onMount) setTimeout(() => cfg.onMount(), 40);
}

function closeSheet() {
  document.getElementById('sheet').classList.remove('on');
  document.getElementById('mask').classList.remove('on');
  SHEET_ACTIONS = {};
  const cfg = document.getElementById('sheet')._cfg;
  document.getElementById('sheet')._cfg = null;
  if (cfg && cfg.onClose) cfg.onClose();
}

function bindSheetActions() {
  const sheet = document.getElementById('sheet');
  sheet.addEventListener('click', ev => {
    const el = ev.target.closest('[data-act]');
    if (!el) return;
    const act = el.getAttribute('data-act');
    const fn = SHEET_ACTIONS[act];
    if (typeof fn === 'function') fn(el);
  });
  document.getElementById('mask').addEventListener('click', () => {
    if (SHEET_ACTIONS.__maskClose !== false) closeSheet();
  });
}

/* ---------------- 全局 ---------------- */
function render() {
  const home = document.getElementById('v-home');
  const ed = document.getElementById('v-editor');
  if (VIEW === 'home') {
    home.style.display = 'flex';
    ed.style.display = 'none';
    renderHome();
  } else {
    home.style.display = 'none';
    ed.style.display = 'flex';
    renderEditor();
  }
  applyTheme();
}

