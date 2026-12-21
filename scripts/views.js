/* ============================================================
   视图：首页 / 目录 / 各类弹层
   ============================================================ */
const ICON = {
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  more: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.6" fill="currentColor" stroke="none"/></svg>',
  folder: '<svg viewBox="0 0 24 24"><path d="M3 7.5A1.5 1.5 0 014.5 6h4l2 2.4h7A1.5 1.5 0 0119 10v7.5a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 013 17.5z"/></svg>',
  file: '<svg viewBox="0 0 24 24"><path d="M14 3H7a1.6 1.6 0 00-1.6 1.6v14.8A1.6 1.6 0 007 21h10a1.6 1.6 0 001.6-1.6V7.6z"/><path d="M14 3v4.6h4.6"/></svg>',
  save: '<svg viewBox="0 0 24 24"><path d="M5 4h11l3 3v13H5z"/><path d="M8 4v6h7V4M8 20v-6h8v6"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4l10-10-4-4L4 16z"/><path d="M14 6l4 4"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
  split: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 5v14"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  toc: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h11M4 18h7"/></svg>',
  find: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.2"/><path d="M20 20l-4.3-4.3"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M6 14l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M6 10l6 6 6-6"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/></svg>',
  moon: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"/></svg>',
  empty: '<svg viewBox="0 0 24 24"><path d="M4 19.5V6a2 2 0 012-2h9l5 5v10.5a2 2 0 01-2 2H6a2 2 0 01-2-2z"/><path d="M14 4v6h6M8 13h8M8 17h5"/></svg>',
  undo: '<svg viewBox="0 0 24 24"><path d="M9 14l-4-4 4-4"/><path d="M5 10h8.5a5.5 5.5 0 010 11H9"/></svg>',
  redo: '<svg viewBox="0 0 24 24"><path d="M15 14l4-4-4-4"/><path d="M19 10h-8.5a5.5 5.5 0 000 11H15"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 3.6l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.8l5.9-.9z"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 012-2h8"/></svg>',
  move: '<svg viewBox="0 0 24 24"><path d="M3 7.5A1.5 1.5 0 014.5 6h4l2 2.4h7A1.5 1.5 0 0119 10v7.5a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 013 17.5z"/><path d="M12 11v5M9.8 13.8L12 16l2.2-2.2"/></svg>',
  image: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="M21 16l-5-5-6 6"/></svg>',
  history: '<svg viewBox="0 0 24 24"><path d="M3.5 12a8.5 8.5 0 108.5-8.5A8.5 8.5 0 005 8"/><path d="M3 4v4.5h4.5M12 7.5V12l3 2"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.2"/><path d="M20 20l-4.3-4.3"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 15V4M8.5 7.5L12 4l3.5 3.5"/><path d="M5 13v6a1.5 1.5 0 001.5 1.5h11A1.5 1.5 0 0019 19v-6"/></svg>',
  code: '<svg viewBox="0 0 24 24"><path d="M9 8l-4 4 4 4M15 8l4 4-4 4"/></svg>',
  width: '<svg viewBox="0 0 24 24"><path d="M3 6v12M21 6v12M7 12h10M9.5 9.5L7 12l2.5 2.5M14.5 9.5L17 12l-2.5 2.5"/></svg>',
  folderPlus: '<svg viewBox="0 0 24 24"><path d="M3 7.5A1.5 1.5 0 014.5 6h4l2 2.4h7A1.5 1.5 0 0119 10v7.5a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 013 17.5z"/><path d="M11 12.5v4M9 14.5h4"/></svg>',
  chev: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
  check: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.6"/><path d="M8 12.4l2.8 2.8L16 9.6"/></svg>',
  circle: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.6"/></svg>'
};

/* 首页「最近打开」多选状态：uris 用 uri 做键，切换列表顺序也不会错 */
let HOME_SEL = { on: false, uris: {} };

/* ================= 首页 ================= */
let HOME_ITEMS = [];
let HOME_STARS = [];

function fileItem(f, parentId) {
  return {
    uri: f.uri, name: f.name, treeUri: S.folder ? S.folder.uri : (f.treeUri || null),
    docId: f.docId, isDir: !!f.isDir, size: f.size, mtime: f.mtime,
    parentId: parentId || null
  };
}

function renderHome() {
  const el = document.getElementById('v-home');
  const hasFolder = !!S.folder;
  const entries = hasFolder ? sortEntries(S.entries) : [];
  HOME_ITEMS = hasFolder
    ? entries.map(f => fileItem(f, S.dir ? S.dir.docId : null))
    : sortEntries(S.recent.map(r => ({ uri: r.uri, name: r.name, mtime: r.mtime, docId: r.docId, treeUri: r.treeUri, size: 0, isDir: false })))
      .map(f => fileItem(f, null));
  HOME_STARS = S.stars.slice();

  const recentMode = !hasFolder && HOME_ITEMS.length > 0;
  const selecting = HOME_SEL.on && recentMode;
  if (HOME_SEL.on && !recentMode) { HOME_SEL.on = false; HOME_SEL.uris = {}; }
  const selCount = selecting ? HOME_ITEMS.filter(f => HOME_SEL.uris[f.uri]).length : 0;

  const rowHtml = (f, i, kind) => {
    const on = selecting && !!HOME_SEL.uris[f.uri];
    const meta = kind === 'star'
      ? '收藏'
      : f.isDir
        ? '文件夹'
        : [fmtSize(f.size), f.mtime ? fmtRel(f.mtime) : ''].filter(Boolean).join(' · ');
    const badge = f.isDir ? ICON.folder : (isSrtName(f.name) ? 'SRT' : 'MD');
    return `<div class="row${selecting ? ' selecting' : ''}${on ? ' on' : ''}" data-kind="${kind}" data-i="${i}" onclick="rowTap(this)">
      ${selecting ? `<span class="ck">${on ? ICON.check : ICON.circle}</span>` : ''}
      <div class="ri${f.isDir ? ' dir' : ''}">${badge}</div>
      <div class="rt"><b>${esc(f.isDir ? f.name : baseName(f.name))}</b>
        <span>${esc(meta || f.name)}</span></div>
      <button class="more" onclick="event.stopPropagation();rowMenuEl(this)">${ICON.more}</button>
    </div>`;
  };

  const drafts = pendingDrafts();
  let banner = '';
  if (drafts.length) {
    banner = `<div class="draftbar" onclick="restoreDraft(0)">
      <div class="di">!</div>
      <div class="dt"><b>有 ${drafts.length} 份没写完的草稿</b><span>${esc(drafts[0].name || '未命名')} · ${fmtRel(drafts[0].at)}</span></div>
      <div class="ch">接着写</div>
    </div>`;
  }

  const parentName = inSubDir()
    ? (S.dir.stack.length ? S.dir.stack[S.dir.stack.length - 1].name : S.folder.name)
    : '';
  const crumb = (hasFolder && inSubDir())
    ? `<div class="crumb">
         <button class="back" onclick="upDir()">${ICON.back}<span>上级</span></button>
         <div class="path">${esc(parentName)}</div>
       </div>`
    : '';

  const folderBar = (hasFolder && !inSubDir())
    ? `<div class="folderbar" onclick="folderMenu()">
         <div class="fi">${ICON.folder}</div>
         <div class="ft"><b>${esc(S.folder.name)}</b>
           <span>${S.entries.filter(x => !x.isDir).length} 篇 · ${S.entries.filter(x => x.isDir).length} 个文件夹</span></div>
         <div class="ch">管理</div>
       </div>`
    : '';

  let starSec = '';
  if (HOME_STARS.length && !selecting) {
    starSec = `<div class="sec"><h4>收藏</h4><span>${HOME_STARS.length}</span></div>`
      + HOME_STARS.map((f, i) => rowHtml(fileItem(f, f.parentId), i, 'star')).join('');
  }

  let body;
  if (hasFolder) {
    if (HOME_ITEMS.length) {
      body = `<div class="sec"><h4>${inSubDir() ? esc(S.dir.name) : '全部笔记'}</h4><span>${HOME_ITEMS.length} 项</span></div>`
        + HOME_ITEMS.map((f, i) => rowHtml(f, i, 'file')).join('');
    } else {
      body = `<div class="empty">${ICON.empty}<h3>${inSubDir() ? '这个文件夹是空的' : '这里还没有 md 文件'}</h3>
        <p>点右下角 + 新建一篇${inSubDir() ? '，或返回上级看看' : '，也可以换个放着笔记的文件夹'}。</p>
        <div class="btns">
          <button class="btn pri" onclick="newDocSheet()">新建一篇</button>
          <button class="btn ghost" onclick="chooseFolder()">换个文件夹</button>
        </div></div>`;
    }
  } else if (HOME_ITEMS.length) {
    body = (selecting
      ? `<div class="sec"><h4>最近打开</h4><span>已选 ${selCount} 项</span></div>`
      : `<div class="sec"><h4>最近打开</h4><div class="secr"><span>${HOME_ITEMS.length} 项</span><button class="secact" onclick="enterHomeSelect()">管理</button></div></div>`)
      + HOME_ITEMS.map((f, i) => rowHtml(f, i, 'file')).join('');
  } else {
    body = `<div class="empty">${ICON.empty}<h3>开始写第一篇</h3>
      <p>可连一个专门放笔记的文件夹，也可以从手机任意位置打开现成的 .md。文件始终留在你的手机上。</p>
      <div class="btns">
        <button class="btn pri" onclick="chooseFolder()">选一个文件夹</button>
        <button class="btn ghost" onclick="chooseFile()">打开一个文件</button>
      </div></div>`;
  }

  if (selecting) {
    const allOn = selCount === HOME_ITEMS.length;
    el.innerHTML = `
    <div class="top">
      <button class="icon-btn" onclick="exitHomeSelect()" title="退出选择">${ICON.close}</button>
      <div class="tb-mid">
        <div class="tb-title">已选 ${selCount} 项</div>
        <div class="tb-sub">只从「最近打开」里去掉，文件还在手机上</div>
      </div>
      <button class="selall" onclick="toggleSelectAllRecent()">${allOn ? '取消全选' : '全选'}</button>
    </div>
    <div class="listwrap">${body}</div>
    <div class="selbar">
      <button class="btn ghost" onclick="exitHomeSelect()">取消</button>
      <button class="btn danger" onclick="deleteSelectedRecent()"${selCount ? '' : ' disabled'}>移除所选${selCount ? '（' + selCount + '）' : ''}</button>
    </div>`;
    return;
  }

  el.innerHTML = `
    <div class="top">
      <div class="tb-mid">
        <div class="tb-title">${hasFolder && inSubDir() ? esc(S.dir.name) : 'Markdown 笔记'}</div>
        <div class="tb-sub">${hasFolder
          ? (inSubDir() ? esc(S.folder.name) + ' · ' + S.entries.filter(x => !x.isDir).length + ' 篇' : esc(S.folder.name) + ' · ' + S.entries.filter(x => !x.isDir).length + ' 篇')
          : '文件存在手机上，离线可用'}</div>
      </div>
      <button class="icon-btn" onclick="openSearchSheet()" title="搜索">${ICON.search}</button>
      <button class="icon-btn" onclick="chooseFile()" title="打开文件">${ICON.file}</button>
      <button class="icon-btn" onclick="openHomeMenu()">${ICON.more}</button>
    </div>
    <div class="listwrap">${crumb}${banner}${folderBar}${starSec}${body}</div>
    <button class="fab" onclick="newDocSheet()">${ICON.plus}</button>`;
}

/* ---------------- 最近打开：多选移除 ---------------- */
function enterHomeSelect(uri) {
  if (S.folder) { toast('没连文件夹时才显示「最近打开」'); return; }
  if (!S.recent.length) { toast('还没有最近打开的文件'); return; }
  HOME_SEL = { on: true, uris: {} };
  if (uri) HOME_SEL.uris[uri] = 1;
  if (VIEW !== 'home') { VIEW = 'home'; render(); return; }
  renderHome();
}

function exitHomeSelect() {
  HOME_SEL = { on: false, uris: {} };
  if (VIEW === 'home') renderHome();
}

function toggleSelectAllRecent() {
  const allOn = HOME_ITEMS.length > 0 && HOME_ITEMS.every(it => HOME_SEL.uris[it.uri]);
  HOME_SEL.uris = {};
  if (!allOn) HOME_ITEMS.forEach(it => { HOME_SEL.uris[it.uri] = 1; });
  renderHome();
}

function deleteSelectedRecent() {
  const uris = Object.keys(HOME_SEL.uris);
  if (!uris.length) return;
  const picked = S.recent.filter(r => HOME_SEL.uris[r.uri]);
  const names = picked.map(r => baseName(r.name) || r.name);
  openSheet({
    title: '移除 ' + uris.length + ' 项？',
    desc: '只清掉「最近打开」里的记录，手机里的文件不会被删。',
    body: `<div class="rmlist">${names.slice(0, 6).map(n => `<div class="rmrow">${esc(n)}</div>`).join('')}${
      names.length > 6 ? `<div class="rmmore">还有 ${names.length - 6} 项…</div>` : ''}</div>`,
    foot: `<button class="btn ghost" data-act="c">取消</button><button class="btn danger" data-act="ok">移除</button>`,
    actions: {
      c: closeSheet,
      ok: () => {
        closeSheet();
        const cut = {};
        uris.forEach(u => { cut[u] = 1; });
        S.recent = S.recent.filter(r => !cut[r.uri]);
        if (S.last && cut[S.last.uri]) S.last = null;
        save();
        HOME_SEL = { on: false, uris: {} };
        renderHome();
        toast('已移除 ' + picked.length + ' 项');
      }
    }
  });
}

function rowTap(el) {
  if (LP_DONE) { LP_DONE = false; return; }
  const kind = el.getAttribute('data-kind');
  const i = +el.getAttribute('data-i');
  if (HOME_SEL.on) {
    const it = kind === 'star' ? HOME_STARS[i] : HOME_ITEMS[i];
    if (!it) return;
    if (HOME_SEL.uris[it.uri]) delete HOME_SEL.uris[it.uri];
    else HOME_SEL.uris[it.uri] = 1;
    renderHome();
    return;
  }
  const it = kind === 'star' ? HOME_STARS[i] : HOME_ITEMS[i];
  if (!it) return;
  if (it.isDir) { enterDir(it); return; }
  openFile(it, {});
}

function rowMenuEl(el) {
  const row = el.closest('.row');
  if (!row) return;
  const kind = row.getAttribute('data-kind');
  const i = +row.getAttribute('data-i');
  const it = (kind === 'star' ? HOME_STARS[i] : HOME_ITEMS[i]);
  if (!it) return;
  rowMenu(it, kind);
}

/* 长按 */
let LP_TIMER = null, LP_DONE = false;
function bindLongPress() {
  document.addEventListener('touchstart', ev => {
    const row = ev.target.closest('.row');
    if (!row) return;
    LP_DONE = false;
    clearTimeout(LP_TIMER);
    LP_TIMER = setTimeout(() => {
      LP_DONE = true;
      if (VIEW === 'home' && !S.folder && !HOME_SEL.on && row.getAttribute('data-kind') === 'file') {
        const it = HOME_ITEMS[+row.getAttribute('data-i')];
        if (it) enterHomeSelect(it.uri);
      } else if (!HOME_SEL.on) {
        rowMenuEl(row.querySelector('.more') || row);
      }
      if (window.navigator && navigator.vibrate) navigator.vibrate(12);
    }, 450);
  }, { passive: true });
  document.addEventListener('touchmove', () => clearTimeout(LP_TIMER), { passive: true });
  document.addEventListener('touchend', () => clearTimeout(LP_TIMER), { passive: true });
  document.addEventListener('touchcancel', () => clearTimeout(LP_TIMER), { passive: true });
}

function restoreDraft(i) {
  const d = pendingDrafts()[i];
  if (!d) return;
  if (d.uri) {
    openFile({ uri: d.uri, name: d.name, treeUri: null, docId: null });
    return;
  }
  if (!hasNative()) { toast('装到手机上才能接着写'); return; }
  E = {
    uri: null, docId: null, treeUri: null, parentId: null,
    name: d.name || '未命名.md', text: d.text || '',
    dirty: true, mode: 'edit', savedAt: 0, err: '', mtime: 0, _sig: uid()
  };
  UNDO_RESET();
  VIEW = 'editor';
  render();
}

/* ================= 列表菜单 ================= */
function rowMenu(it, kind) {
  if (it.isDir) {
    openSheet({
      title: it.name,
      desc: '文件夹',
      body: `<div class="menu">
        <button data-act="open">${ICON.folder}<b>打开</b></button>
        <button data-act="rename">${ICON.edit}<b>重命名</b></button>
      </div>`,
      actions: {
        open: () => { closeSheet(); enterDir(it); },
        rename: () => { closeSheet(); openRenameSheet(it, null); }
      }
    });
    return;
  }
  const starred = isStarred(it.uri);
  const inFolder = !!(it.treeUri && it.docId);
  const fromRecent = kind === 'file' && !S.folder;
  openSheet({
    title: baseName(it.name),
    desc: inFolder ? (it.parentId ? '在当前文件夹里' : '在已连接的文件夹里') : '通过「打开」进来的文件',
    body: `<div class="menu">
      <button data-act="open">${ICON.edit}<b>打开</b></button>
      <button data-act="star">${ICON.star}<b>${starred ? '取消收藏' : '收藏'}</b>${starred ? '<span class="tail">已收藏</span>' : ''}</button>
      ${inFolder ? `<button data-act="copy">${ICON.copy}<b>创建副本</b><span class="tail">逐字节复制</span></button>` : ''}
      ${inFolder ? `<button data-act="move">${ICON.move}<b>移动到…</b></button>` : ''}
      ${inFolder ? `<button data-act="rename">${ICON.edit}<b>重命名</b></button>` : ''}
      <button data-act="html">${ICON.file}<b>导出 HTML</b></button>
      <button data-act="share">${ICON.share}<b>系统分享</b></button>
      ${fromRecent ? `<button data-act="unrecent">${ICON.close}<b>从最近打开移除</b><span class="tail">文件还在手机上</span></button>` : ''}
      ${inFolder ? `<button class="danger" data-act="del">${ICON.close}<b>删除</b></button>` : ''}
    </div>`,
    actions: {
      open: () => { closeSheet(); openFile(it, {}); },
      star: () => { closeSheet(); toggleStar(it); },
      copy: () => { closeSheet(); CP_DIR = null; CP_ITEM = it; duplicateSheet(it); },
      move: () => { closeSheet(); moveSheet(it); },
      rename: () => { closeSheet(); openRenameSheet(it, null); },
      html: () => { closeSheet(); exportItemHtml(it); },
      share: () => { closeSheet(); shareItem(it); },
      unrecent: () => {
        closeSheet();
        S.recent = S.recent.filter(x => x.uri !== it.uri);
        if (S.last && S.last.uri === it.uri) S.last = null;
        save();
        renderHome();
        toast('已从最近打开移除');
      },
      del: () => { closeSheet(); confirmDelete(it); }
    }
  });
}

async function shareItem(it) {
  if (!hasNative()) { toast('浏览器里分享不了'); return; }
  try {
    const r = await call('readFile', { uri: it.uri });
    await call('shareFile', {
      uri: it.uri, mime: 'text/markdown', title: baseName(it.name),
      text: (r.text || '').slice(0, 2000)
    });
  } catch (e) { toast('分享失败：' + (e.message || e)); }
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
  const isDir = !!it.isDir;
  openSheet({
    title: isDir ? '删除这个文件夹？' : '删除这篇笔记？',
    desc: isDir ? '文件夹里的所有内容都会被删掉，不进回收站。' : '文件会从手机里删掉，不进回收站。',
    body: `<div class="field"><label>文件</label>
      <div style="font-size:14px;color:var(--ink2);padding:4px 0">${esc(it.name)}</div></div>`,
    foot: `<button class="btn ghost" data-act="cancel">取消</button><button class="btn danger" data-act="do">删除</button>`,
    actions: {
      cancel: closeSheet,
      do: async () => {
        closeSheet();
        try {
          await call('deleteDoc', { treeUri: it.treeUri || S.folder.uri, docId: it.docId });
          if (E && E.uri === it.uri) { E = null; S.tab = null; }
          S.tabs = S.tabs.filter(t => t.uri !== it.uri);
          S.stars = S.stars.filter(t => t.uri !== it.uri);
          save();
          await refreshFolder(true);
          toast('已删除');
        } catch (e) { toast('删不掉：' + (e.message || e)); }
      }
    }
  });
}

function openRenameSheet(it, cb) {
  const isDir = !!it.isDir;
  openSheet({
    title: isDir ? '重命名文件夹' : '重命名',
    body: `<div class="field"><label>${isDir ? '文件夹名' : '文件名'}</label>
      <input id="rnInput" value="${esc(isDir ? it.name : baseName(it.name))}" autocapitalize="off" autocomplete="off"></div>
      ${isDir ? '' : `<div style="font-size:12px;color:var(--ink2);margin-top:-6px">不用写 ${isSrtName(it.name) ? '.srt' : '.md'}，会自动补上</div>`}`,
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
        const nm = isDir ? v : (isMd(v) ? v : v + (isSrtName(it.name) ? '.srt' : '.md'));
        closeSheet();
        try {
          const r = await call('renameDoc', {
            treeUri: it.treeUri || S.folder.uri, docId: it.docId, name: nm
          });
          if (!r.ok) { toast('系统不允许改名'); return; }
          if (E && E.uri === it.uri) {
            E.name = r.name || nm;
            E.uri = r.uri || E.uri;
            syncTab(E);
            renderEditorHead();
            renderTabs();
          }
          const st = S.stars.find(x => x.docId === it.docId);
          if (st) st.name = r.name || nm;
          await refreshFolder(true);
          toast('已改名');
          if (cb) cb(nm);
        } catch (e) { toast('改名失败：' + (e.message || e)); }
      }
    }
  });
}

/* ================= 复制 / 移动 ================= */
let CP_DIR = null;

function duplicateSheet(it) {
  const def = copyDefaultName(it.name);
  const dirLabel = CP_DIR ? CP_DIR.name : '同目录';
  openSheet({
    title: '创建副本',
    desc: '逐字节复制，格式一个字符都不动',
    body: `<div class="field"><label>副本文件名</label>
        <input id="cpName" value="${esc(def)}" autocapitalize="off" autocomplete="off"></div>
      <div class="pickrow" onclick="chooseTargetDir('cp')">
        <span>位置</span><b>${esc(dirLabel)}</b><i>${ICON.chev}</i>
      </div>
      <label class="switch"><input type="checkbox" id="cpOpen" checked><span>创建后打开副本</span></label>
      <p class="hint">名字重复会自动加 (2)(3)，不会覆盖任何文件。副本不带原文件的版本历史。</p>
      ${CP_DIR ? '<p class="hint warnline">副本放到别的文件夹后，正文里相对路径的图片可能显示不出来。</p>' : '<p class="hint">同目录复制时，相对路径的图片照常显示。</p>'}`,
    foot: `<button class="btn ghost" data-act="cancel">取消</button><button class="btn pri" data-act="ok">创建副本</button>`,
    onMount: () => {
      const i = document.getElementById('cpName');
      if (i) { i.focus(); i.setSelectionRange(0, baseName(def).length); }
    },
    actions: {
      cancel: () => { CP_DIR = null; closeSheet(); },
      ok: async () => {
        const nm = document.getElementById('cpName').value;
        const openAfter = document.getElementById('cpOpen').checked;
        const target = CP_DIR ? CP_DIR.docId : null;
        closeSheet();
        CP_DIR = null;
        await duplicateDoc(it, nm, target, openAfter);
      }
    }
  });
}

let PICK_MODE = null;

function chooseTargetDir(mode) {
  PICK_MODE = mode;
  PICK.stack = [];
  PICK.docId = null;
  PICK.name = S.folder ? S.folder.name : '根目录';
  closeSheet();
  setTimeout(() => renderPickDir(), 60);
}

let PICK = { stack: [], docId: null, name: '' };

async function renderPickDir() {
  if (!S.folder) { toast('先连一个文件夹'); return; }
  let entries = [];
  try {
    const r = await call('listDir', { treeUri: S.folder.uri, dirDocId: PICK.docId });
    entries = (r.files || []).filter(f => f.isDir && f.name !== 'assets' && f.name !== '_attachments');
  } catch (e) {
    toast('读不到目录：' + (e.message || e));
    return;
  }
  const body = `<div class="dirnow">
      <div class="dn">${ICON.folder}<b>${esc(PICK.name)}</b></div>
      <div class="dnsub">就放这里，或者进去选个子文件夹</div>
    </div>
    <div class="menu">
      ${entries.length ? entries.map((f, i) => `<button data-act="in" data-i="${i}">
        ${ICON.folder}<b>${esc(f.name)}</b><span class="tail">${ICON.chev}</span></button>`).join('')
      : '<div class="none">这里没有子文件夹</div>'}
    </div>`;
  openSheet({
    title: PICK_MODE === 'move' ? '移动到' : '副本放到',
    desc: PICK.name,
    body,
    foot: `<button class="btn ghost" data-act="c">取消</button>
      <button class="btn pri" data-act="here">就选这里</button>`,
    actions: {
      c: () => { closeSheet(); PICK_MODE = null; },
      here: () => {
        const chosen = { docId: PICK.docId, name: PICK.name };
        const mode = PICK_MODE;
        PICK_MODE = null;
        closeSheet();
        if (mode === 'move') runMove(chosen);
        else { CP_DIR = chosen; setTimeout(() => duplicateSheet(CP_ITEM), 60); }
      },
      in: el => {
        const f = entries[+el.getAttribute('data-i')];
        PICK.stack.push({ docId: PICK.docId, name: PICK.name });
        PICK.docId = f.docId;
        PICK.name = f.name;
        renderPickDir();
      }
    }
  });
}

let CP_ITEM = null;
let MOVE_ITEM = null;

function moveSheet(it) {
  if (!S.folder) { toast('先连一个文件夹'); return; }
  MOVE_ITEM = it;
  PICK_MODE = 'move';
  PICK.stack = [];
  PICK.docId = (S.dir ? S.dir.docId : (S.folder.docId || null));
  PICK.name = inSubDir() ? S.dir.name : (S.folder ? S.folder.name : '根目录');
  renderPickDir();
}

async function runMove(target) {
  if (!MOVE_ITEM) return;
  const it = MOVE_ITEM;
  let txt = '';
  try {
    if (E && E.uri === it.uri) txt = E.text;
    else {
      const r = await call('readFile', { uri: it.uri });
      txt = r.text || '';
    }
  } catch (e) { }
  if (hasRelativeImage(txt)) {
    openSheet({
      title: '这篇引用了本地图片',
      desc: '移动后相对路径可能失效。',
      body: `<div style="font-size:13.5px;line-height:1.75;color:var(--ink2);padding:2px 0 8px">
        正文里有 <code>assets/…</code> 这类相对路径的图片。移到别的文件夹后，这些图片可能显示不出来。
        要连图片一起搬，建议在系统的文件管理里整个文件夹移动。
      </div>`,
      foot: `<button class="btn ghost" data-act="c">先不动</button><button class="btn pri" data-act="go">还是移动</button>`,
      actions: {
        c: () => { closeSheet(); MOVE_ITEM = null; },
        go: async () => {
          closeSheet();
          MOVE_ITEM = null;
          await moveDoc(it, target.docId);
        }
      }
    });
    return;
  }
  MOVE_ITEM = null;
  await moveDoc(it, target.docId);
}

/* ================= 新建 / 文件夹 ================= */
function newDocSheet() {
  const d = new Date();
  const def = '未命名 ' + (d.getMonth() + 1) + '-' + d.getDate();
  openSheet({
    title: '新建一篇',
    desc: S.folder ? '会存到「' + (inSubDir() ? S.dir.name : S.folder.name) + '」里' : '还没有连文件夹，保存时会让你选位置',
    body: `<div class="field"><label>文件名</label>
      <input id="ndInput" value="${esc(def)}" autocapitalize="off" autocomplete="off"></div>
      <p class="hint">文件名以 .srt 结尾，会按字幕文件来编辑和预览。</p>`,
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

function newFolderSheet() {
  openSheet({
    title: '新建文件夹',
    desc: S.folder ? '建在「' + (inSubDir() ? S.dir.name : S.folder.name) + '」里' : '先连一个文件夹',
    body: `<div class="field"><label>文件夹名</label>
      <input id="nfInput" value="新建文件夹" autocapitalize="off" autocomplete="off"></div>`,
    foot: `<button class="btn ghost" data-act="cancel">取消</button><button class="btn pri" data-act="ok">新建</button>`,
    onMount: () => { const i = document.getElementById('nfInput'); if (i) { i.focus(); i.select(); } },
    actions: {
      cancel: closeSheet,
      ok: () => {
        const v = document.getElementById('nfInput').value;
        closeSheet();
        createFolderIn(null, v);
      }
    }
  });
}

/* ================= 文件夹菜单 ================= */
function folderMenu() {
  if (!S.folder) { chooseFolder(); return; }
  openSheet({
    title: S.folder.name,
    desc: S.entries.filter(x => !x.isDir).length + ' 篇 · ' + S.entries.filter(x => x.isDir).length + ' 个文件夹',
    body: `<div class="menu">
      <button data-act="refresh">${ICON.folder}<b>刷新列表</b></button>
      <button data-act="folder">${ICON.folderPlus}<b>新建文件夹</b></button>
      <button data-act="change">${ICON.folder}<b>换一个文件夹</b></button>
      <button data-act="open">${ICON.file}<b>打开单个文件</b><span class="tail">不在此文件夹</span></button>
      <button class="danger" data-act="off">${ICON.close}<b>断开这个文件夹</b><small>笔记不会被删，只是不再显示</small></button>
    </div>`,
    actions: {
      refresh: async () => { closeSheet(); await refreshFolder(); toast('已刷新'); },
      folder: () => { closeSheet(); newFolderSheet(); },
      change: () => { closeSheet(); chooseFolder(); },
      open: () => { closeSheet(); chooseFile(); },
      off: () => {
        closeSheet();
        S.folder = null; S.entries = []; S.dir = null; save(); renderHome(); toast('已断开');
      }
    }
  });
}

/* ================= 编辑器菜单 ================= */
function openEditorMenu() {
  if (!E) return;
  const canCopy = !!(E.treeUri && E.docId && S.folder);
  const srt = isSrtDoc();
  openSheet({
    title: baseName(E.name),
    desc: (srt ? 'SRT 字幕 · ' : '') + (E.uri ? (E.treeUri ? '在当前文件夹里' : '单独打开的文件') : '还没保存过'),
    body: `<div class="menu">
      ${srt ? '' : `<button data-act="outline">${ICON.toc}<b>大纲</b></button>`}
      <button data-act="save">${ICON.save}<b>立即保存</b><span class="tail">${E.dirty ? '有改动' : '已是最新'}</span></button>
      <button data-act="history">${ICON.history}<b>版本历史</b><span class="tail">最近 20 个</span></button>
      ${canCopy ? `<button data-act="copy">${ICON.copy}<b>另存为副本</b><span class="tail">逐字节复制</span></button>` : ''}
      ${canCopy ? `<button data-act="move">${ICON.move}<b>移动到…</b></button>` : ''}
      <button data-act="rename">${ICON.edit}<b>重命名</b></button>
      ${srt ? '' : `<button data-act="html">${ICON.file}<b>导出 HTML</b></button>
      <button data-act="pdf">${ICON.file}<b>导出 PDF</b><small>走系统打印，选「另存为 PDF」</small></button>
      <button data-act="copyhtml">${ICON.code}<b>复制为富文本</b><small>粘到微信/邮件保留格式</small></button>`}
      <button data-act="share">${ICON.share}<b>系统分享</b></button>
      <button data-act="rich">${ICON.code}<b>语法高亮</b><span class="tail">${S.rich ? '开' : '关'}</span></button>
      <button data-act="gutter">${ICON.toc}<b>行号</b><span class="tail">${S.gutter ? '开' : '关'}</span></button>
      <button data-act="width">${ICON.width}<b>行宽</b><span class="tail">${S.width === 'narrow' ? '窄' : S.width === 'wide' ? '宽' : '中'}</span></button>
      <button data-act="size">${ICON.edit}<b>字号</b><span class="tail">${S.size === 's' ? '小' : S.size === 'l' ? '大' : '中'}</span></button>
      <button data-act="theme">${resolveDark() ? ICON.moon : ICON.sun}<b>主题</b><span class="tail">${S.theme === 'auto' ? '跟随系统' : S.theme === 'dark' ? '深色' : '浅色'}</span></button>
      ${E.treeUri && E.docId ? `<button class="danger" data-act="del">${ICON.close}<b>删除这篇</b></button>` : ''}
    </div>`,
    actions: {
      outline: () => { closeSheet(); openOutline(); },
      save: async () => { closeSheet(); await saveNow(); },
      history: () => { closeSheet(); openHistory(); },
      copy: () => { closeSheet(); CP_DIR = null; CP_ITEM = { uri: E.uri, name: E.name, treeUri: E.treeUri, docId: E.docId, parentId: E.parentId }; duplicateSheet(CP_ITEM); },
      move: () => { closeSheet(); moveSheet({ uri: E.uri, name: E.name, treeUri: E.treeUri, docId: E.docId, parentId: E.parentId }); },
      rename: () => { closeSheet(); openRename(); },
      html: () => { closeSheet(); exportHtml(); },
      pdf: () => { closeSheet(); exportPdf(); },
      copyhtml: () => { closeSheet(); copyAsHtml(); },
      share: () => { closeSheet(); shareCurrent(); },
      rich: () => { S.rich = !S.rich; save(); closeSheet(); refreshEditor(); toast(S.rich ? '语法高亮已开' : '语法高亮已关'); },
      gutter: () => { S.gutter = !S.gutter; save(); closeSheet(); refreshEditor(); toast(S.gutter ? '行号已开' : '行号已关'); },
      width: () => { closeSheet(); openWidthSheet(); },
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
          E.name = isMd(v) ? v : v + (isSrtName(E.name) ? '.srt' : '.md');
          await saveAsDialog();
        }
      }
    });
    return;
  }
  openRenameSheet({ uri: E.uri, name: E.name, treeUri: E.treeUri, docId: E.docId }, () => {
    renderEditorHead();
    renderTabs();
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
      s: el => {
        S.size = el.getAttribute('data-v'); save(); applyTheme(); closeSheet();
        if (E) { const ta = document.getElementById('ta'); if (ta) ta.style.fontSize = fontSizePx() + 'px'; highlightAll(); syncScroll(); }
        if (E && E.mode !== 'edit') renderPreview();
      }
    }
  });
}

function openWidthSheet() {
  openSheet({
    title: '行宽',
    desc: '手机上主要是左右留白多少',
    body: `<div class="menu">
      <button data-act="w" data-v="narrow"><b>窄</b><span class="tail">两边留白多</span></button>
      <button data-act="w" data-v="normal"><b>中</b><span class="tail">默认</span></button>
      <button data-act="w" data-v="wide"><b>宽</b><span class="tail">一行放更多字</span></button>
    </div>`,
    actions: {
      w: el => { S.width = el.getAttribute('data-v'); save(); applyTheme(); closeSheet(); if (E) { highlightAll(); syncScroll(); } }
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
      t: el => {
        S.theme = el.getAttribute('data-v'); save(); applyTheme(); closeSheet();
        if (E && E.mode !== 'edit') renderPreview();
      }
    }
  });
}

function openHomeMenu() {
  openSheet({
    title: '设置',
    body: `<div class="menu">
      <button data-act="search">${ICON.search}<b>搜索文件夹内容</b><small>在已连接文件夹里全文搜索</small></button>
      ${!S.folder && S.recent.length ? `<button data-act="recentsel">${ICON.history}<b>管理最近打开</b><span class="tail">${S.recent.length} 项</span></button>` : ''}
      ${S.folder ? `<button data-act="foldermenu">${ICON.folder}<b>文件夹</b><span class="tail">${esc(S.folder.name)}</span></button>` : ''}
      <button data-act="theme">${resolveDark() ? ICON.moon : ICON.sun}<b>主题</b><span class="tail">${S.theme === 'auto' ? '跟随系统' : S.theme === 'dark' ? '深色' : '浅色'}</span></button>
      <button data-act="size">${ICON.edit}<b>正文字号</b><span class="tail">${S.size === 's' ? '小' : S.size === 'l' ? '大' : '中'}</span></button>
      <button data-act="width">${ICON.width}<b>行宽</b><span class="tail">${S.width === 'narrow' ? '窄' : S.width === 'wide' ? '宽' : '中'}</span></button>
      <button data-act="rich">${ICON.code}<b>语法高亮</b><span class="tail">${S.rich ? '开' : '关'}</span></button>
      <button data-act="gutter">${ICON.toc}<b>行号</b><span class="tail">${S.gutter ? '开' : '关'}</span></button>
      <button data-act="sort">${ICON.toc}<b>排序</b><span class="tail">${S.sort === 'name' ? '按文件名' : '按修改时间'}</span></button>
      <button data-act="open">${ICON.file}<b>打开单个文件</b></button>
      <button data-act="about">${ICON.empty}<b>关于</b><span class="tail">v1.2</span></button>
    </div>`,
    actions: {
      search: () => { closeSheet(); openSearchSheet(); },
      recentsel: () => { closeSheet(); setTimeout(() => enterHomeSelect(), 60); },
      foldermenu: () => { closeSheet(); folderMenu(); },
      theme: () => { closeSheet(); openThemeSheet(); },
      size: () => { closeSheet(); openSizeSheet(); },
      width: () => { closeSheet(); openWidthSheet(); },
      rich: () => { S.rich = !S.rich; save(); closeSheet(); renderHome(); toast(S.rich ? '语法高亮已开' : '语法高亮已关'); },
      gutter: () => { S.gutter = !S.gutter; save(); closeSheet(); renderHome(); toast(S.gutter ? '行号已开' : '行号已关'); },
      sort: () => { S.sort = S.sort === 'name' ? 'mtime' : 'name'; save(); closeSheet(); renderHome(); },
      open: () => { closeSheet(); chooseFile(); },
      about: () => { closeSheet(); openAbout(); }
    }
  });
}

/* ================= 版本历史 ================= */
async function openHistory() {
  if (!E || !E.uri) { toast('先保存一次，才有历史'); return; }
  const items = await listSnapshots();
  const body = items.length
    ? `<div class="hist">${items.map(s => `<button class="hrow" data-act="one" data-id="${s.id}">
         <b>${fmtFull(s.at)}</b><span>${fmtSize(s.size)} · ${fmtRel(s.at)}</span>${ICON.chev}</button>`).join('')}</div>`
    : `<div class="toc"><div class="none">还没有快照。保存几次之后，这里会自动留下最近 20 个版本。</div></div>`;
  openSheet({
    title: '版本历史',
    desc: items.length ? '每次保存后留一份，最多 20 个、合计 2MB' : '',
    body,
    foot: items.length ? `<button class="btn ghost" data-act="clear">清空历史</button><button class="btn pri" data-act="c">关闭</button>` : `<button class="btn pri" data-act="c">关闭</button>`,
    actions: {
      c: closeSheet,
      clear: async () => {
        closeSheet();
        try { await call('snapshotClear', { key: snapKey() }); toast('历史已清空'); } catch (e) { }
      },
      one: async el => {
        const id = el.getAttribute('data-id');
        closeSheet();
        setTimeout(() => previewSnapshot(id), 80);
      }
    }
  });
}

async function previewSnapshot(id) {
  try {
    const r = await call('snapshotRead', { key: snapKey(), id });
    openSheet({
      title: '这一版',
      desc: fmtFull(r.at) + ' · ' + fmtSize((r.text || '').length),
      body: `<pre class="snap">${esc((r.text || '').slice(0, 4000))}${(r.text || '').length > 4000 ? '\n\n…后面还有 ' + ((r.text || '').length - 4000) + ' 字' : ''}</pre>`,
      foot: `<button class="btn ghost" data-act="c">返回</button><button class="btn pri" data-act="r">恢复这一版</button>`,
      actions: {
        c: () => { closeSheet(); setTimeout(openHistory, 60); },
        r: () => {
          closeSheet();
          if (!E) return;
          undoCommit();
          E.text = r.text || '';
          E.dirty = true;
          refreshEditor();
          undoPush(true);
          toast('已放回编辑区，确认后点保存', 3200);
        }
      }
    });
  } catch (e) {
    toast('读不出来：' + (e.message || e));
  }
}

/* ================= 插图 ================= */
function openImageSheet() {
  openSheet({
    title: '插入图片',
    desc: hasAssetsTarget() ? '会存到同目录的 assets/ 里' : '需要先把这篇放进一个文件夹',
    body: `<div class="menu">
      <button data-act="pick">${ICON.image}<b>从相册选一张</b><small>复制进 assets/，插入相对路径</small></button>
      <button data-act="paste">${ICON.copy}<b>用剪贴板</b><small>在正文里长按，选「粘贴」即可</small></button>
    </div>
    <p class="hint">图片按 assets/img-日期-时间.png 命名，和 md 放在一起。整个文件夹拷到电脑上，图片路径照样能用。</p>`,
    actions: {
      pick: () => { closeSheet(); pickImageForDoc(); },
      paste: () => { closeSheet(); const ta = document.getElementById('ta'); if (ta) { ta.focus(); toast('在光标处长按，选「粘贴」', 2600); } }
    }
  });
}

/* ================= 目录内搜索 ================= */
let SEARCH_SEQ = 0;

function openSearchSheet() {
  const hasFolder = !!S.folder;
  openSheet({
    title: '搜索',
    desc: hasFolder ? '在当前文件夹里全文搜索' : '连一个文件夹才能搜目录',
    body: `<div class="field" style="margin-top:4px">
        <input id="fsInput" placeholder="输入关键词" autocapitalize="off" autocomplete="off">
      </div>
      <div id="fsResult" class="fsr"><div class="none">输入后自动搜，最多列 40 篇</div></div>`,
    foot: `<button class="btn ghost" data-act="c">关闭</button>`,
    onMount: () => {
      const i = document.getElementById('fsInput');
      if (!i) return;
      i.focus();
      let t = null;
      i.addEventListener('input', () => {
        clearTimeout(t);
        const q = i.value.trim();
        t = setTimeout(() => runFolderSearch(q), 380);
      });
    },
    actions: { c: closeSheet }
  });
}

async function runFolderSearch(q) {
  const box = document.getElementById('fsResult');
  if (!box) return;
  if (!q) { box.innerHTML = '<div class="none">输入后自动搜，最多列 40 篇</div>'; return; }
  if (!S.folder) { box.innerHTML = '<div class="none">还没连文件夹</div>'; return; }
  const seq = ++SEARCH_SEQ;
  box.innerHTML = '<div class="none">正在搜…</div>';
  const res = await searchFolderAll(q);
  if (seq !== SEARCH_SEQ || !document.getElementById('fsResult')) return;
  if (!res.length) { box.innerHTML = '<div class="none">没找到「' + esc(q) + '」</div>'; return; }
  box.innerHTML = res.map((r, i) => `<div class="srow" data-act="go" data-i="${i}">
      <div class="sname">${esc(baseName(r.name))}<span>${r.hits.length} 处</span></div>
      ${r.hits.slice(0, 2).map(h => `<div class="shit"><i>${h.line}</i>${esc(h.text)}</div>`).join('')}
    </div>`).join('');
  const acts = {
    go: async el => {
      const r = res[+el.getAttribute('data-i')];
      closeSheet();
      await openFile({ uri: r.uri, name: r.name, treeUri: r.treeUri, docId: r.docId, parentId: r.parentId });
      const line = (r.hits[0] && r.hits[0].line ? r.hits[0].line - 1 : 0);
      setTimeout(() => gotoLine(line), 260);
      setTimeout(() => openFind(), 420);
      setTimeout(() => {
        const fi = document.getElementById('findInput');
        if (fi) { fi.value = q; findScan(q); }
      }, 520);
    }
  };
  // 结果行复用 sheet 的 data-act 机制
  SHEET_ACTIONS.go = acts.go;
}

/* ================= 关于 ================= */
function openAbout() {
  openSheet({
    title: 'Markdown 笔记',
    desc: 'v1.2 · 纯离线',
    body: `<div style="font-size:13.5px;line-height:1.75;color:var(--ink2);padding:4px 0 10px">
      <p style="margin:0 0 10px">手机上写 md 的小工具。文件存在你自己的文件夹里，App 不联网、不上传、不收集任何东西。</p>
      <p style="margin:0 0 10px"><b style="color:var(--ink)">编辑</b>：高亮、行号、当前行、撤销重做、查找替换、三档视图（编辑/分屏/预览）。</p>
      <p style="margin:0 0 10px"><b style="color:var(--ink)">文件</b>：目录树、新建、改名、删除、移动、副本、收藏、多标签、最近打开多选移除。</p>
      <p style="margin:0 0 10px"><b style="color:var(--ink)">字幕</b>：.srt 文件按字幕编辑与预览，时间码校验，保留原编码（UTF-8 / BOM / GBK）写回。</p>
      <p style="margin:0 0 10px"><b style="color:var(--ink)">兜底</b>：草稿恢复、每次保存前的上一版备份、最近 20 个版本快照。</p>
      <p style="margin:0"><b style="color:var(--ink)">注意</b>：预览里的本地图片受安卓 WebView 限制，可能显示成空白；导出 HTML 后在电脑上打开就正常了。</p>
    </div>`,
    foot: `<button class="btn pri" data-act="ok">知道了</button>`,
    actions: { ok: closeSheet }
  });
}
