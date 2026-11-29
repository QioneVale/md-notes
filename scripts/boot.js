/* ============================================================
   启动
   ============================================================ */
load();
applyTheme();
render();
bindSheetActions();

/* 系统主题变化 */
try {
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const on = () => { if (S.theme === 'auto') { applyTheme(); if (VIEW === 'editor' && E && E.mode === 'view') renderPreview(); } };
  if (mq.addEventListener) mq.addEventListener('change', on);
  else if (mq.addListener) mq.addListener(on);
} catch (e) { }

/* 安卓返回键 */
window.__onBack = function () {
  const sheet = document.getElementById('sheet');
  if (sheet && sheet.classList.contains('on')) { closeSheet(); return; }
  if (VIEW === 'editor') { backHome(); return; }
  if (hasNative()) call('exitApp').catch(() => { });
};

/* 离开页面时抢救一次 */
window.addEventListener('pagehide', () => { if (E && E.dirty) saveDraft(); });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    if (E && E.dirty) { saveDraft(); persist(true); }
  }
});

/* 首次进入的提示 */
if (!S.folder && !S.recent.length && hasNative()) {
  setTimeout(() => {
    if (VIEW === 'home' && !S.folder) toast('连一个放笔记的文件夹，就开始用了', 3000);
  }, 900);
}
