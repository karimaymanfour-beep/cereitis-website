/** Small site-wide behaviours: mobile menu and copy-to-clipboard buttons. */

// Mobile menu
const toggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
const menu = document.getElementById('mobile-menu');

function setMenu(open: boolean) {
  if (!toggle || !menu) return;
  menu.hidden = !open;
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', (open ? toggle.dataset.labelClose : toggle.dataset.labelOpen) ?? '');
  toggle.querySelector('[data-menu-icon="open"]')?.toggleAttribute('hidden', open);
  toggle.querySelector('[data-menu-icon="close"]')?.toggleAttribute('hidden', !open);
}

toggle?.addEventListener('click', () => setMenu(Boolean(menu?.hidden)));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu && !menu.hidden) {
    setMenu(false);
    toggle?.focus();
  }
});
window.matchMedia('(min-width: 64rem)').addEventListener('change', (e) => {
  if (e.matches) setMenu(false);
});

// Copy buttons: <button data-copy="text"> or <button data-copy-from="#element-id">
document.querySelectorAll<HTMLButtonElement>('[data-copy], [data-copy-from]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const from = btn.dataset.copyFrom ? document.querySelector(btn.dataset.copyFrom) : null;
    const text = btn.dataset.copy === 'url' ? window.location.href : (btn.dataset.copy ?? from?.textContent?.trim() ?? '');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    const label = btn.querySelector('[data-copy-label]');
    const done = btn.dataset.copiedText;
    if (label && done) {
      const original = label.textContent;
      label.textContent = done;
      setTimeout(() => (label.textContent = original), 2000);
    }
  });
});
