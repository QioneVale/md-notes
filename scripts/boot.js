/* ============================================================
   启动
   ============================================================ */
load();

/* 老 WebView 不认 caret-color，透明文字会让光标看不见，直接退回纯文本 */
try {
  if (!window.CSS || typeof CSS.supports !== 'function' || !CSS.supports('caret-color', '#fff')) {
    S.rich = false;
  }
} catch (e) { S.rich = false; }

applyTheme();
render();
bindSheetActions();
bindLongPress();

/* 系统主题变化 */
try {
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const on = () => {
    if (S.theme !== 'auto') return;
    applyTheme();
    if (VIEW === 'editor' && E && E.mode !== 'edit') renderPreview();
  };
  if (mq.addEventListener) mq.addEventListener('change', on);
  else if (mq.addListener) mq.addListener(on);
} catch (e) { }

/* 安卓返回键：返回 true 表示页面已经吃掉这次返回 */
window.__onBack = function () {
  const sheet = document.getElementById('sheet');
  if (sheet && sheet.classList.contains('on')) { closeSheet(); return true; }
  if (VIEW === 'editor') {
    const fb = document.getElementById('findbar');
    if (fb && fb.classList.contains('on')) { closeFind(); return true; }
    backHome(true);
    return true;
  }
  if (typeof HOME_SEL !== 'undefined' && HOME_SEL.on) { exitHomeSelect(); return true; }
  if (inSubDir()) { upDir(); return true; }
  if (hasNative()) call('exitApp').catch(() => { });
  return true;
};

/* 原生在 onPause / onResume 里调 */
window.__onPause = function () {
  if (E && E.dirty) { saveDraftsNow(); persist(true); }
};
window.__onResume = function () {
  checkExternal();
};

/* 前后台切换：走之前存住，回来先看看文件有没有被别人改 */
window.addEventListener('pagehide', () => { if (E && E.dirty) saveDraftsNow(); });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    if (E && E.dirty) { saveDraftsNow(); persist(true); }
  } else {
    setTimeout(() => checkExternal(), 300);
  }
});

/* 首次进入的提示 */
if (!S.folder && !S.recent.length && hasNative()) {
  setTimeout(() => {
    if (VIEW === 'home' && !S.folder) toast('连一个放笔记的文件夹，就开始用了', 3000);
  }, 900);
}
