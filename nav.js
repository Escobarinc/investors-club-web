/* Select Club — hlavička na podstránkách: menu pro členy, Login / Odhlásit, mobilní menu. Vyžaduje club-auth.js. */
(() => {
  'use strict';
  // Stav přihlášení z club-auth.js (CRM / ukázkový režim). Do odpovědi je menu skryté.
  const btn = document.getElementById('sub-login');
  const apply = (member) => {
    document.body.classList.toggle('access-locked', !member);
    document.body.classList.toggle('is-member', member);
    if (!btn) return;
    btn.querySelector('span').textContent = member ? 'Odhlásit' : 'Login';
    btn.setAttribute('href', member ? 'index.html' : 'index.html#login');
    btn.dataset.logout = member ? '1' : '';
  };
  if (btn) btn.addEventListener('click', (e) => {
    if (btn.dataset.logout !== '1') return;
    e.preventDefault();
    window.ClubAuth.logout().catch(() => {}).finally(() => { location.href = 'index.html'; });
  });
  window.ClubAuth.me().then((m) => apply(!!m)).catch(() => apply(false));

  const toggle = document.getElementById('menu-toggle');
  const menu = document.getElementById('main-nav');
  if (toggle && menu) {
    const close = () => { menu.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Otevřít navigaci'); };
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      menu.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Zavřít navigaci' : 'Otevřít navigaci');
    });
    document.addEventListener('click', (e) => { if (!menu.contains(e.target) && !toggle.contains(e.target)) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  }
})();
