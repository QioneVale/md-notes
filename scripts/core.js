/* ============================================================
   状态 / 存储 / 原生文件封装
   ============================================================ */
const KEY = 'mdnotes.v2';
const DKEY = 'mdnotes.draft.v2';
const VERSION = 2;

const DEFAULT_STATE = {
  v: VERSION,
  folder: null,        // {uri,name,docId}
  dir: null,           // {docId,name,stack:[{docId,name}]} 当前浏览的子目录
  entries: [],         // 当前目录条目（文件 + 子文件夹）
  recent: [],          // [{uri,name,treeUri,docId,mtime}]
  stars: [],           // 收藏
  tabs: [],            // 打开中的标签
  tab: null,           // 当前标签 uri
  theme: 'auto',       // auto | light | dark
  size: 'm',           // s | m | l
  width: 'normal',     // narrow | normal | wide
  rich: true,          // 语法高亮
  gutter: true,        // 行号
  split: 'edit',       // edit | split | view 上次用的模式
  sort: 'mtime',       // mtime | name
  last: null
};

let S = JSON.parse(JSON.stringify(DEFAULT_STATE));
let E = null;          // 当前编辑的文件
let VIEW = 'home';
let DRAFT_TIMER = null;

/* ---------------- 存储 ---------------- */
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const o = JSON.parse(raw);
      S = Object.assign(JSON.parse(JSON.stringify(DEFAULT_STATE)), o || {});
      ['entries', 'recent', 'stars', 'tabs'].forEach(k => { if (!Array.isArray(S[k])) S[k] = []; });
      if (S.tabs.length && !S.tabs.some(t => t.uri === S.tab)) S.tab = S.tabs[0].uri;
      if (!S.tabs.length) S.tab = null;
    }
  } catch (e) { console.warn('load fail', e); }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
}

/* 草稿：按 uri 存，最多 3 份，单份不超过 400KB */
function saveDraftsSoon() {
  clearTimeout(DRAFT_TIMER);
  DRAFT_TIMER = setTimeout(saveDraftsNow, 400);
}
function saveDraftsNow() {
  try {
    const raw = localStorage.getItem(DKEY);
    let items = [];
    if (raw) { try { items = JSON.parse(raw).items || []; } catch (e) { items = []; } }
    const key = E ? (E.uri || 'new:' + E._sig) : null;
    items = items.filter(x => x.key !== key);
    if (E && E.dirty && E.text != null && E.text.length < 400000) {
      items.unshift({ key, uri: E.uri || '', name: E.name, text: E.text, at: Date.now() });
    }
    items = items.slice(0, 3);
    localStorage.setItem(DKEY, JSON.stringify({ items }));
  } catch (e) { }
}
function readDraft(uri) {
  try {
    const raw = localStorage.getItem(DKEY);
    if (!raw) return null;
    const items = JSON.parse(raw).items || [];
    const d = items.find(x => x.key === (uri || ''));
    if (!d) return null;
    if (Date.now() - d.at > 1000 * 60 * 60 * 24 * 7) return null;
    return d;
  } catch (e) { return null; }
}
function dropDraft(uri) {
  try {
    const raw = localStorage.getItem(DKEY);
    if (!raw) return;
    const items = (JSON.parse(raw).items || []).filter(x => x.key !== (uri || ''));
    localStorage.setItem(DKEY, JSON.stringify({ items }));
  } catch (e) { }
}
function pendingDrafts() {
  try {
    const raw = localStorage.getItem(DKEY);
    if (!raw) return [];
    return (JSON.parse(raw).items || []).filter(d => Date.now() - d.at < 1000 * 60 * 60 * 24 * 7);
  } catch (e) { return []; }
}

/* ---------------- 原生桥 ---------------- */
function P() {
  return (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.MdFiles) || null;
}
function hasNative() { return !!P(); }

function call(method, args) {
  const p = P();
  if (!p || typeof p[method] !== 'function') return Promise.reject(new Error('NOT_NATIVE'));
  return p[method](args || {});
}

/* ---------------- 小工具 ---------------- */
const esc = MD.esc;

function uid() { return Math.random().toString(36).slice(2, 9); }

function toast(msg, ms) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  const sh = document.getElementById('sheet');
  el.classList.toggle('up', !!(sh && sh.classList.contains('on')));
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

function fmtFull(ms) {
  if (!ms) return '';
  const t = new Date(ms);
  const p = n => (n < 10 ? '0' + n : n);
  return (t.getMonth() + 1) + '-' + p(t.getDate()) + ' ' + p(t.getHours()) + ':' + p(t.getMinutes());
}

function safeName(s) {
  return String(s || '').replace(/[\\/:*?"<>|\n\r\t]/g, '').trim();
}

function baseName(n) {
  return String(n || '').replace(/\.(md|markdown|mdown|txt|text|srt)$/i, '');
}

/* srt 字幕也算可编辑的文本，只是不按 Markdown 渲染 */
function isMd(n) { return /\.(md|markdown|mdown|txt|text|srt)$/i.test(n || ''); }
function isSrtName(n) { return /\.srt$/i.test(n || ''); }
function isSrtDoc() { return !!(E && isSrtName(E.name)); }

function extOf(n) {
  const m = String(n || '').match(/(\.[a-z0-9]+)$/i);
  return m ? m[1] : '.md';
}

function nowName(base) {
  const d = new Date();
  const p = n => (n < 10 ? '0' + n : n);
  return (base || '') + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate())
    + '-' + p(d.getHours()) + p(d.getMinutes());
}

/* ---------------- 主题 / 版式 ---------------- */
function resolveDark() {
  if (S.theme === 'dark') return true;
  if (S.theme === 'light') return false;
  return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
}

function fontSizePx() {
  return S.size === 's' ? 14 : S.size === 'l' ? 17.5 : 15.5;
}

function padX() {
  return S.width === 'narrow' ? 30 : S.width === 'wide' ? 10 : 16;
}

function applyTheme() {
  const dark = resolveDark();
  const root = document.documentElement;
  root.setAttribute('data-theme', dark ? 'dark' : 'light');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#131518' : '#faf8f4');
  root.style.setProperty('--fs', fontSizePx() + 'px');
  root.style.setProperty('--edpad', padX() + 'px');
  if (E) root.setAttribute('data-rich', S.rich ? '1' : '0');
}

/* ---------------- 目录 ---------------- */
function sortEntries(list) {
  const a = list.slice();
  const dirs = a.filter(x => x.isDir);
  const files = a.filter(x => !x.isDir);
  files.sort((x, y) => S.sort === 'name'
    ? String(x.name).localeCompare(String(y.name), 'zh')
    : (y.mtime || 0) - (x.mtime || 0));
  dirs.sort((x, y) => String(x.name).localeCompare(String(y.name), 'zh'));
  return dirs.concat(files);
}

async function refreshFolder(silent) {
  if (!S.folder || !hasNative()) return;
  const dirId = S.dir ? S.dir.docId : null;
  try {
    const r = await call('listDir', { treeUri: S.folder.uri, dirDocId: dirId });
    S.entries = (r.files || []).filter(f => !(f.isDir && /^(assets|_attachments)$/i.test(f.name))).map(f => ({
      uri: f.uri, docId: f.docId, name: f.name, size: f.size,
      mtime: f.mtime, isDir: !!f.isDir, parentId: dirId || (S.folder.docId || null)
    }));
    save();
    if (VIEW === 'home') renderHome();
  } catch (e) {
    if (!silent) toast('这个文件夹打不开了，重新选一下');
    S.folder = null; S.entries = []; S.dir = null;
    save();
    if (VIEW === 'home') renderHome();
  }
}

async function chooseFolder() {
  if (!hasNative()) { toast('浏览器里用不了文件夹，装到手机上再用'); return; }
  try {
    const r = await call('pickFolder');
    S.folder = { uri: r.uri, name: r.name || '文件夹', docId: r.docId || null };
    S.dir = { docId: null, name: S.folder.name, stack: [] };
    S.entries = [];
    save();
    await refreshFolder();
    toast('已连接「' + S.folder.name + '」');
  } catch (e) {
    if (String(e.message || e).indexOf('cancel') < 0) toast('没选成：' + (e.message || e));
  }
}

async function enterDir(entry) {
  if (!S.dir) S.dir = { docId: null, name: S.folder ? S.folder.name : '', stack: [] };
  S.dir.stack = (S.dir.stack || []).concat([{ docId: S.dir.docId, name: S.dir.name }]);
  S.dir.docId = entry.docId;
  S.dir.name = entry.name;
  save();
  await refreshFolder();
  scrollListTop();
}

async function upDir() {
  if (!S.dir || !S.dir.stack || !S.dir.stack.length) return false;
  const prev = S.dir.stack.pop();
  S.dir.docId = prev.docId;
  S.dir.name = prev.name;
  save();
  await refreshFolder();
  scrollListTop();
  return true;
}

function inSubDir() {
  return !!(S.dir && S.dir.stack && S.dir.stack.length);
}

function scrollListTop() {
  const lw = document.querySelector('.listwrap');
  if (lw) lw.scrollTop = 0;
}

/* ---------------- 打开 / 标签 ---------------- */
async function chooseFile() {
  if (!hasNative()) { toast('浏览器里打不开手机文件'); return; }
  try {
    const r = await call('pickFile');
    await openFile({ uri: r.uri, name: r.name, treeUri: null, docId: null });
  } catch (e) {
    if (String(e.message || e).indexOf('cancel') < 0) toast('打不开：' + (e.message || e));
  }
}

function tabFind(uri) { return S.tabs.find(t => t.uri === uri); }

function syncTab(f) {
  if (!f || !f.uri) return;
  const t = tabFind(f.uri);
  if (t) { t.name = f.name; t.treeUri = f.treeUri || null; t.docId = f.docId || null; }
  if (S.tab === f.uri) { /* 保持 */ }
  save();
}

async function openFile(item, opt) {
  if (!hasNative()) { toast('浏览器里打不开手机文件'); return; }
  opt = opt || {};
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
      parentId: it.parentId || (S.dir ? S.dir.docId : null),
      name: r.name || it.name || '未命名.md',
      text,
      encoding: r.encoding || 'UTF-8',
      dirty: false,
      mode: isSrtName(r.name || it.name || '') ? 'edit' : (S.split || 'edit'),
      savedAt: Date.now(),
      mtime: r.mtime || 0,
      err: '',
      _sig: uid()
    };
    const d = readDraft(it.uri);
    if (d && d.text != null && d.text !== text) {
      E.text = d.text;
      E.dirty = true;
      toast('接上了上次没保存的修改', 2600);
    }

    if (!S.tabs.some(t => t.uri === E.uri)) {
      S.tabs.push({ uri: E.uri, name: E.name, treeUri: E.treeUri, docId: E.docId });
    } else {
      const t = tabFind(E.uri);
      if (t) { t.name = E.name; t.treeUri = E.treeUri; t.docId = E.docId; }
    }
    S.tab = E.uri;
    S.last = { uri: E.uri, name: E.name, treeUri: E.treeUri, docId: E.docId };
    touchRecent(E);
    save();
    UNDO_RESET();
    VIEW = 'editor';
    render();
    setTimeout(() => {
      const ta = document.getElementById('ta');
      if (ta) {
        ta.scrollTop = 0;
        ta.setSelectionRange(0, 0);
      }
      const pv = document.getElementById('preview');
      if (pv) pv.scrollTop = 0;
      syncScroll();
      updateCurrentLine();
      updateStatusBar();
    }, 120);
  } catch (e) {
    toast('打不开：' + (e.message || e) + '（可能权限失效，重选文件）');
  }
}

async function switchTab(uri) {
  if (!uri || uri === S.tab) return;
  if (E && E.uri === uri) return;
  if (E && E.dirty) await persist(true);
  const t = tabFind(uri);
  if (!t) return;
  await openFile({ uri: t.uri, name: t.name, treeUri: t.treeUri, docId: t.docId }, { keep: true });
}

async function closeTab(uri) {
  const i = S.tabs.findIndex(t => t.uri === uri);
  if (i < 0) return;
  if (E && E.uri === uri && E.dirty) {
    const ok = await persist(true);
    if (!ok) { toast('这篇还没存住，先选个保存位置', 3000); return; }
  }
  S.tabs.splice(i, 1);
  save();
  if (S.tab !== uri) { renderTabs(); return; }
  if (!S.tabs.length) {
    E = null; S.tab = null; save();
    VIEW = 'home'; render();
    return;
  }
  const next = S.tabs[Math.min(i, S.tabs.length - 1)];
  S.tab = next.uri;
  await openFile({ uri: next.uri, name: next.name, treeUri: next.treeUri, docId: next.docId });
}

function touchRecent(f) {
  const rest = S.recent.filter(x => x.uri !== f.uri);
  rest.unshift({
    uri: f.uri, name: f.name, mtime: Date.now(),
    treeUri: f.treeUri || null, docId: f.docId || null
  });
  S.recent = rest.slice(0, 12);
}

async function createFile(name, parentId) {
  let nm = safeName(name) || '未命名';
  if (!isMd(nm)) nm += '.md';
  if (!hasNative()) { toast('浏览器里建不了文件'); return; }
  if (S.folder) {
    try {
      const r = await call('createDoc', {
        treeUri: S.folder.uri,
        parentDocId: parentId || (S.dir ? S.dir.docId : null),
        name: nm
      });
      await refreshFolder(true);
      await openFile({
        uri: r.uri, name: r.name || nm, treeUri: S.folder.uri,
        docId: r.docId, parentId: parentId || (S.dir ? S.dir.docId : null)
      });
      if (r.renamed) toast('已有同名文件，存成了「' + (r.name || nm) + '」', 2600);
      return;
    } catch (e) {
      toast('新建失败：' + (e.message || e));
      return;
    }
  }
  E = {
    uri: null, docId: null, treeUri: null, parentId: null,
    name: nm, text: '', dirty: true, mode: 'edit',
    savedAt: 0, err: '', mtime: 0, _sig: uid()
  };
  UNDO_RESET();
  VIEW = 'editor';
  render();
  setTimeout(() => { focusEditor(true); }, 260);
}

async function createFolderIn(parentId, name) {
  if (!S.folder || !hasNative()) { toast('先连一个文件夹'); return; }
  const nm = safeName(name) || '新建文件夹';
  try {
    const r = await call('createFolder', {
      treeUri: S.folder.uri,
      parentDocId: parentId || (S.dir ? S.dir.docId : null),
      name: nm
    });
    await refreshFolder(true);
    toast('建好了「' + (r.name || nm) + '」');
  } catch (e) { toast('新建文件夹失败：' + (e.message || e)); }
}

/* ---------------- 保存 ---------------- */
let SAVE_TIMER = null;

function markDirty() {
  if (!E) return;
  E.dirty = true;
  E.err = '';
  updateStatusBar();
  clearTimeout(SAVE_TIMER);
  const big = E.text && E.text.length > 200000;
  SAVE_TIMER = setTimeout(() => persist(false), big ? 3500 : 1200);
  saveDraftsSoon();
}

async function persist(quiet, force) {
  if (!E) return true;
  if (!E.dirty && !force) return true;
  if (!E.uri) {
    if (!quiet) toast('还没选保存位置，点右上角「保存」');
    else if (!E.hinted) { E.hinted = true; toast('还没选保存位置，写好点右上角保存', 2800); }
    return false;
  }
  if (!hasNative()) return false;
  const text = E.text;
  try {
    await call('writeFile', { uri: E.uri, text, encoding: E.encoding || 'UTF-8' });
    E.dirty = false;
    E.savedAt = Date.now();
    E.err = '';
    E.selfWriteAt = Date.now();
    dropDraft(E.uri);
    // 记住新的 mtime，之后才能分辨「被别人改过」
    try {
      const st = await call('statDoc', { uri: E.uri });
      if (st && st.mtime) E.mtime = st.mtime;
    } catch (e) { }
    updateStatusBar();
    const f = S.entries.find(x => x.uri === E.uri);
    if (f) { f.mtime = Date.now(); f.size = text.length; save(); }
    const r = S.recent.find(x => x.uri === E.uri);
    if (r) { r.mtime = Date.now(); save(); }
    snapshotMaybe();
    return true;
  } catch (e) {
    E.err = String(e.message || e);
    updateStatusBar();
    if (!quiet) {
      toast('保存失败：' + E.err, 4000);
      offerBackup();
    }
    return false;
  }
}

async function saveNow() {
  if (!E) return;
  if (!E.uri) { await saveAsDialog(); return; }
  const ok = await persist(false);
  if (ok) { toast('已保存'); snapshotNow(); }
}

async function saveAsDialog() {
  if (!E) return false;
  if (!hasNative()) { toast('浏览器里存不了'); return false; }
  try {
    const r = await call('saveAs', {
      filename: E.name || '未命名.md',
      mime: isSrtName(E.name) ? 'text/plain' : 'text/markdown',
      text: E.text
    });
    E.uri = r.uri;
    E.name = r.name || E.name;
    E.encoding = 'UTF-8';
    E.dirty = false;
    E.savedAt = Date.now();
    E.treeUri = null; E.docId = null; E.parentId = null;
    S.last = { uri: E.uri, name: E.name, treeUri: null, docId: null };
    touchRecent(E);
    if (!S.tabs.some(t => t.uri === E.uri)) S.tabs.push({ uri: E.uri, name: E.name, treeUri: null, docId: null });
    S.tab = E.uri;
    save();
    dropDraft(E.uri);
    dropDraft('new:' + E._sig);
    toast('已存到 ' + E.name);
    renderEditorHead();
    renderTabs();
    updateStatusBar();
    return true;
  } catch (e) {
    const m = String(e.message || e);
    if (m.indexOf('cancel') < 0) toast('保存失败：' + m);
    return false;
  }
}

/* ---------------- 版本快照 ---------------- */
const SNAP_LAST = {};

function snapKey() {
  if (!E) return null;
  return E.uri || ('new:' + E._sig);
}

async function snapshotMaybe() {
  if (!E || !E.uri || !hasNative()) return;
  const key = snapKey();
  const at = SNAP_LAST[key] || 0;
  if (Date.now() - at < 90000) return;
  SNAP_LAST[key] = Date.now();
  try { await call('snapshotSave', { key, text: E.text }); } catch (e) { }
}

async function snapshotNow() {
  if (!E || !E.uri || !hasNative()) return false;
  const key = snapKey();
  SNAP_LAST[key] = Date.now();
  try { await call('snapshotSave', { key, text: E.text }); return true; } catch (e) { return false; }
}

async function listSnapshots() {
  if (!E || !E.uri || !hasNative()) return [];
  try {
    const r = await call('snapshotList', { key: snapKey() });
    return r.items || [];
  } catch (e) { return []; }
}

/* ---------------- 兜底备份 ---------------- */
async function offerBackup() {
  if (!hasNative()) return;
  try {
    const st = await call('backupStatus');
    if (!st || !st.ok) return;
    openSheet({
      title: '这次没写进去',
      desc: '上一次保存前的内容还留着一份（' + fmtFull(st.at) + '，' + fmtSize(st.size) + '）。',
      body: `<div style="font-size:13.5px;color:var(--ink2);line-height:1.7;padding:2px 0 8px">
        恢复只是把内容放回编辑区，不会立刻覆盖文件。你可以先看一眼，再决定要不要保存。
      </div>`,
      foot: `<button class="btn ghost" data-act="c">先不用</button><button class="btn pri" data-act="r">恢复上一版</button>`,
      actions: {
        c: closeSheet,
        r: async () => {
          closeSheet();
          try {
            const b = await call('backupRestore');
            if (!E) return;
            undoCommit();
            E.text = b.text || '';
            E.dirty = true;
            const ta = document.getElementById('ta');
            if (ta) ta.value = E.text;
            refreshEditor();
            toast('已恢复到上一版，确认后点保存', 3200);
          } catch (e) { toast('恢复失败：' + (e.message || e)); }
        }
      }
    });
  } catch (e) { }
}

/* ---------------- 外部改动检测 ---------------- */
let EXT_CHECKING = false;

async function checkExternal(opts) {
  if (!E || !E.uri || !hasNative() || EXT_CHECKING) return;
  if (document.visibilityState !== 'visible') return;
  EXT_CHECKING = true;
  try {
    const st = await call('statDoc', { uri: E.uri });
    if (!st || !st.mtime) return;
    if (!E.mtime) { E.mtime = st.mtime; return; }
    if (st.mtime <= E.mtime) return;
    // 自己刚写完的，忽略
    if (E.selfWriteAt && Date.now() - E.selfWriteAt < 5000) { E.mtime = st.mtime; return; }
    if (!E.dirty) {
      const r = await call('readFile', { uri: E.uri });
      if (r && r.text != null && r.text !== E.text) {
        E.text = r.text;
        E.encoding = r.encoding || E.encoding;
        E.mtime = r.mtime || st.mtime;
        const ta = document.getElementById('ta');
        if (ta) ta.value = E.text;
        refreshEditor();
        UNDO_RESET();
        toast('文件被其他 App 改过，已重新载入', 3000);
      } else {
        E.mtime = st.mtime;
      }
      return;
    }
    promptExternal(st);
  } catch (e) {
  } finally {
    EXT_CHECKING = false;
  }
}

function promptExternal(st) {
  openSheet({
    title: '文件在别处被改过',
    desc: '磁盘上的版本比你现在编辑的新。',
    body: `<div style="font-size:13.5px;line-height:1.75;color:var(--ink2);padding:2px 0 10px">
      你有没保存的修改，同时这个文件也被另一个 App（或另一台设备同步）改过了。<br>
      选一边留下：载入磁盘上的新版，或者保留你手里这份。
    </div>`,
    foot: `<button class="btn ghost" data-act="mine">保留我的</button><button class="btn pri" data-act="theirs">载入新版</button>`,
    actions: {
      mine: () => { closeSheet(); E.mtime = st.mtime; toast('保留你改的，保存时会覆盖磁盘版本'); },
      theirs: async () => {
        closeSheet();
        try {
          const r = await call('readFile', { uri: E.uri });
          if (!E) return;
          E.text = r.text || '';
          E.encoding = r.encoding || E.encoding;
          E.dirty = false;
          E.mtime = r.mtime || st.mtime;
          const ta = document.getElementById('ta');
          if (ta) ta.value = E.text;
          refreshEditor();
          UNDO_RESET();
          toast('已载入磁盘上的新版');
        } catch (e) { toast('读不出来：' + (e.message || e)); }
      }
    }
  });
}

/* ---------------- 复制 / 移动 / 收藏 ---------------- */
function hasRelativeImage(text) {
  return /\]\((?!(?:https?:|data:|#|\/))[^)\s]+\.(png|jpe?g|gif|webp|svg|bmp)\)/i.test(text || '');
}
function copyDefaultName(name) {
  const base = baseName(name);
  const ext = extOf(name);
  return base + ' - 副本' + ext;
}

async function duplicateDoc(it, newName, targetDirId, openAfter) {
  if (!S.folder || !hasNative()) { toast('需要先连一个文件夹'); return null; }
  if (!it || !it.docId) { toast('这个文件不在文件夹里，复制不了'); return null; }
  if (E && E.uri === it.uri && E.dirty) {
    const ok = await persist(true);
    if (!ok) { toast('这篇还有改动没存住，先保存再做副本', 3200); return null; }
  }
  const nm = safeName(newName) || copyDefaultName(it.name);
  const finalNm = isMd(nm) ? nm : nm + '.md';
  try {
    const r = await call('copyDoc', {
      treeUri: S.folder.uri,
      srcDocId: it.docId,
      targetDocId: targetDirId || (S.dir ? S.dir.docId : null),
      name: finalNm
    });
    await refreshFolder(true);
    toast('副本已创建：' + (r.name || finalNm), 3000);
    if (openAfter) {
      await openFile({
        uri: r.uri, name: r.name || finalNm, treeUri: S.folder.uri,
        docId: r.docId, parentId: targetDirId || (S.dir ? S.dir.docId : null)
      });
    }
    return r;
  } catch (e) {
    const m = String(e.message || e);
    toast(m.indexOf('创建副本失败') === 0 ? m : '创建副本失败：' + m, 4000);
    return null;
  }
}

async function moveDoc(it, targetDirId) {
  if (!S.folder || !hasNative()) { toast('需要先连一个文件夹'); return false; }
  const fromId = it.parentId || (S.dir ? S.dir.docId : null);
  try {
    const r = await call('moveDoc', {
      treeUri: S.folder.uri,
      docId: it.docId,
      fromDirDocId: fromId,
      toDirDocId: targetDirId
    });
    if (r && r.same) { toast('已经在这个文件夹里了'); return false; }
    // 文件换了 uri，正在编辑的话要跟着换，否则下次保存会写到旧地址
    if (E && (E.uri === it.uri || E.docId === it.docId)) {
      const old = E.uri;
      E.uri = r.uri || E.uri;
      E.docId = r.docId || E.docId;
      E.parentId = targetDirId;
      const t = S.tabs.find(x => x.uri === old);
      if (t) { t.uri = E.uri; t.docId = E.docId; t.treeUri = E.treeUri; }
      if (S.tab === old) S.tab = E.uri;
      const st = S.stars.find(x => x.uri === old);
      if (st) st.uri = E.uri;
      const rc = S.recent.find(x => x.uri === old);
      if (rc) rc.uri = E.uri;
    }
    const st = S.stars.find(x => x.docId === it.docId);
    if (st) st.parentId = targetDirId;
    await refreshFolder(true);
    save();
    toast('已移动');
    return true;
  } catch (e) {
    toast('移动失败：' + (e.message || e), 4000);
    return false;
  }
}

function isStarred(uri) { return S.stars.some(x => x.uri === uri); }

function toggleStar(it) {
  if (!it || !it.uri) { toast('文件夹不用收藏'); return; }
  const i = S.stars.findIndex(x => x.uri === it.uri);
  if (i >= 0) {
    S.stars.splice(i, 1);
    toast('已取消收藏');
  } else {
    S.stars.unshift({
      uri: it.uri, name: it.name, treeUri: it.treeUri || null,
      docId: it.docId || null, parentId: it.parentId || null, at: Date.now()
    });
    toast('已收藏');
  }
  save();
  renderHome();
  if (VIEW === 'editor') renderEditorHead();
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

async function copyAsHtml() {
  if (!E || !E.text.trim()) { toast('这篇还是空的'); return; }
  if (!hasNative()) { toast('浏览器里做不到'); return; }
  const r = MD.render(E.text);
  try {
    await call('copyHtml', { html: r.html, text: E.text });
    toast('已复制为富文本，粘贴到微信/邮件里会保留格式', 3000);
  } catch (e) { toast('复制失败：' + (e.message || e)); }
}

async function shareCurrent() {
  if (!E) return;
  if (!hasNative()) { toast('浏览器里分享不了'); return; }
  if (E.dirty) await persist(true);
  try {
    if (E.uri) {
      await call('shareFile', {
        uri: E.uri, mime: isSrtName(E.name) ? 'text/plain' : 'text/markdown',
        title: baseName(E.name), text: E.text.slice(0, 2000)
      });
    } else {
      await call('shareText', { text: E.text, title: baseName(E.name) });
    }
  } catch (e) { toast('分享失败：' + (e.message || e)); }
}

/* ---------------- 重命名 / 删除 ---------------- */
async function renameCurrent(newName) {
  if (!E) return;
  let nm = safeName(newName);
  if (!nm) { toast('名字不能空'); return; }
  if (!isMd(nm)) nm += (isSrtName(E.name) ? '.srt' : '.md');
  if (!E.treeUri || !E.docId) {
    E.name = nm;
    await saveAsDialog();
    return;
  }
  try {
    const r = await call('renameDoc', { treeUri: E.treeUri, docId: E.docId, name: nm });
    if (!r.ok) { toast('系统不允许改名'); return; }
    E.name = r.name || nm;
    E.uri = r.uri || E.uri;
    S.last = { uri: E.uri, name: E.name, treeUri: E.treeUri, docId: E.docId };
    syncTab(E);
    save();
    await refreshFolder(true);
    renderEditorHead();
    renderTabs();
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
  const uri = E.uri;
  try {
    await call('deleteDoc', { treeUri: E.treeUri, docId: E.docId });
    dropDraft(uri);
    S.tabs = S.tabs.filter(t => t.uri !== uri);
    S.stars = S.stars.filter(t => t.uri !== uri);
    S.recent = S.recent.filter(t => t.uri !== uri);
    E = null;
    S.tab = null;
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

async function backHome(soft) {
  if (E && E.dirty) {
    if (!E.uri) {
      if (soft) {
        // 系统返回键：不弹保存位置，先把草稿落盘，首页会提示「接着写」
        saveDraftsNow();
      } else if (E.text.trim()) {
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

/* ---------------- 图片素材 ---------------- */
function hasAssetsTarget() {
  return !!(E && E.treeUri && S.folder);
}

function insertAtCursor(text) {
  const ta = document.getElementById('ta');
  if (!ta || !E) return;
  const s = ta.selectionStart, e2 = ta.selectionEnd;
  const v = ta.value;
  undoCommit();
  const nv = v.slice(0, s) + text + v.slice(e2);
  ta.value = nv;
  E.text = nv;
  ta.setSelectionRange(s + text.length, s + text.length);
  markDirty();
  refreshEditor();
  ta.focus();
}

function nextIsBlank(v, nlPos) {
  return nlPos >= v.length || v.charAt(nlPos + 1) === '\n' || nlPos + 1 >= v.length;
}

/* 插入图片：光标独占一行就按块插入，行内有字就放到这一行末尾，不切碎句子 */
function insertBlock(text) {
  const ta = document.getElementById('ta');
  if (!ta || !E) return;
  const pos = ta.selectionStart;
  const v = ta.value;
  const ls = v.lastIndexOf('\n', pos - 1) + 1;
  let le = v.indexOf('\n', pos);
  if (le < 0) le = v.length;
  const before = v.slice(ls, pos);
  const after = v.slice(pos, le);
  const alone = !before.trim() && !after.trim();

  let at, payload, caret;
  if (alone) {
    at = pos;
    const pre = (pos > 0 && v[pos - 1] !== '\n') ? '\n\n' : '';
    const post = nextIsBlank(v, le) ? '' : '\n';
    payload = pre + text + post;
    caret = pos + pre.length + text.length;
  } else {
    at = le;
    const post = nextIsBlank(v, le) ? '' : '\n';
    payload = '\n' + text + post;
    caret = at + 1 + text.length;
  }

  undoCommit();
  const nv = v.slice(0, at) + payload + v.slice(at);
  ta.value = nv;
  E.text = nv;
  ta.setSelectionRange(caret, caret);
  markDirty();
  refreshEditor();
  syncScroll();
  ta.focus();
  undoPush(true);
}

async function pickImageForDoc() {
  if (!E) return;
  if (!hasAssetsTarget()) {
    toast('配图要存在文件旁边的 assets/ 里，先把这篇放进一个文件夹', 3600);
    return;
  }
  const parentId = E.parentId || (S.dir ? S.dir.docId : null);
  try {
    const r = await call('pickImage', { treeUri: E.treeUri, parentDocId: parentId });
    if (!r || !r.rel) return;
    insertBlock('![](' + r.rel + ')');
    toast('图片已存到 ' + r.rel, 2600);
  } catch (e) {
    const m = String(e.message || e);
    if (m.indexOf('cancel') < 0) toast('插图失败：' + m, 4000);
  }
}

async function savePastedImage(dataUrl) {
  if (!E) return null;
  if (!hasAssetsTarget()) {
    toast('配图要存在文件旁边的 assets/ 里，先把这篇放进一个文件夹', 3600);
    return null;
  }
  const m = String(dataUrl).match(/^data:([^;]+);base64,(.*)$/);
  if (!m) return null;
  const mime = m[1], b64 = m[2];
  const parentId = E.parentId || (S.dir ? S.dir.docId : null);
  try {
    const r = await call('saveImage', {
      treeUri: E.treeUri, parentDocId: parentId, base64: b64, mime
    });
    if (!r || !r.rel) return null;
    return r.rel;
  } catch (e) {
    toast('图片存不进去：' + (e.message || e), 4000);
    return null;
  }
}

/* ---------------- 目录内搜索 ---------------- */
async function searchFolderAll(q) {
  if (!S.folder || !hasNative() || !q) return [];
  const out = [];
  const queue = [{ docId: null, path: '' }];
  let files = 0;
  const qq = q.toLowerCase();
  while (queue.length && files < 300) {
    const cur = queue.shift();
    let r;
    try { r = await call('listDir', { treeUri: S.folder.uri, dirDocId: cur.docId }); } catch (e) { continue; }
    for (const f of (r.files || [])) {
      if (f.isDir) {
        if (f.name === 'assets' || f.name === '_attachments' || f.name.startsWith('.')) continue;
        queue.push({ docId: f.docId, path: cur.path + f.name + '/' });
        continue;
      }
      files++;
      if (files > 300) break;
      let txt = '';
      try {
        const rd = await call('readFile', { uri: f.uri });
        txt = rd.text || '';
      } catch (e) { continue; }
      const lower = txt.toLowerCase();
      let from = 0, hits = [];
      while (hits.length < 5) {
        const p = lower.indexOf(qq, from);
        if (p < 0) break;
        const ls = txt.lastIndexOf('\n', p) + 1;
        let le = txt.indexOf('\n', p);
        if (le < 0) le = txt.length;
        hits.push({ line: txt.slice(0, p).split('\n').length, text: txt.slice(ls, Math.min(le, ls + 120)).trim() });
        from = p + qq.length;
      }
      if (!hits.length && f.name.toLowerCase().indexOf(qq) >= 0) {
        hits = [{ line: 1, text: '文件名里有「' + q + '」', nameOnly: true }];
      }
      if (hits.length) {
        out.push({
          uri: f.uri, name: f.name, docId: f.docId, treeUri: S.folder.uri,
          parentId: cur.docId, path: cur.path, hits
        });
      }
      if (out.length >= 40) break;
    }
  }
  return out;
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
  const sheet = document.getElementById('sheet');
  const mask = document.getElementById('mask');
  sheet.classList.remove('on');
  mask.classList.remove('on');
  SHEET_ACTIONS = {};
  const cfg = sheet._cfg;
  sheet._cfg = null;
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
    if (typeof HOME_SEL !== 'undefined' && HOME_SEL.on) { HOME_SEL.on = false; HOME_SEL.uris = {}; }
    renderEditor();
  }
  applyTheme();
}
