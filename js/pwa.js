/* App instalable (Android/Chrome): registro del service worker y botón "Instalar app" */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(e => console.warn('SW', e)));
}
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredInstall = e;
  $('btnInstall').style.display = '';
});
$('btnInstall').addEventListener('click', async () => {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  await deferredInstall.userChoice;
  deferredInstall = null;
  $('btnInstall').style.display = 'none';
});
window.addEventListener('appinstalled', () => { $('btnInstall').style.display = 'none'; toast('App instalada'); });
