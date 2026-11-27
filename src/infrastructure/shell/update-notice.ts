import { t } from '@src/infrastructure/i18n';

export function updateNoticeText(blocked: boolean, current: string, next: string) {
  return blocked
    ? t(
        'update.blocked',
        'Automatic reload stopped because extension versions do not match (running: {current}, installed file: {next}). Reload Refined PrUn JP in Chrome Extensions, then reload this page. Restore matching versions before continuing.',
        { current, next },
      )
    : t('update.reloading', 'Reloading Refined PrUn JP in 3 seconds…');
}

export function showUpdateNotice(blocked: boolean, current: string, next: string) {
  const text = updateNoticeText(blocked, current, next);
  console.warn(text);
  document.getElementById('refined-prun-jp-update-notice')?.remove();
  const notice = document.createElement('aside');
  notice.id = 'refined-prun-jp-update-notice';
  notice.setAttribute('role', 'status');
  notice.style.cssText =
    'position:fixed;bottom:12px;right:12px;z-index:2147483647;max-width:min(420px,90vw);max-height:40vh;overflow:auto;padding:12px;background:#292929;color:#ddd;border:1px solid #f0ad4e;font:14px sans-serif;white-space:normal;';
  const message = document.createElement('p');
  message.textContent = text;
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = t('update.dismiss', 'Close');
  close.addEventListener('click', () => notice.remove());
  notice.append(message, close);
  (document.body ?? document.documentElement).append(notice);
}
