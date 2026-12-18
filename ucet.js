/* Select Club — účet člena: registrace z pozvánky, zapomenuté heslo, nové heslo, Můj účet.
   Stránku určuje <body data-page="registrace|zapomenute|nove-heslo|ucet">. Volání jdou přes club-auth.js. */
(() => {
  'use strict';

  const Auth = window.ClubAuth;
  const card = document.getElementById('q-card');
  const page = document.body.dataset.page;
  const t = new URLSearchParams(location.search).get('t') || '';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const arrow = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16M13 5l7 7-7 7"/></svg>';
  const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/;
  const MAIL = Auth.config.EMAIL;

  function show(html) {
    card.classList.remove('is-in');
    card.innerHTML = html;
    void card.offsetWidth;
    card.classList.add('is-in');
    const h = card.querySelector('h1');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }
  const head = (eyebrow, title, text) => `<p class="q-eyebrow">${eyebrow}</p><h1 class="q-title">${title}</h1>${text ? `<p class="q-text">${text}</p>` : ''}`;
  const field = (id, label, type, ac, extra = '') => `<div class="k-field"><label for="${id}">${label}</label><input id="${id}" name="${id}" type="${type}" autocomplete="${ac}" maxlength="200" ${extra}><small data-error-for="${id}" aria-live="polite"></small></div>`;
  const pwFields = (a = 'Nové heslo', b = 'Nové heslo znovu') => `<div class="k-row">${field('pw1', a, 'password', 'new-password', 'required minlength="10"')}${field('pw2', b, 'password', 'new-password', 'required')}</div><p class="q-small k-hint">Heslo musí mít aspoň 10 znaků. Doporučujeme kombinaci slov, čísel a znaků.</p>`;
  const status = '<p class="k-status" id="k-status" role="status" aria-live="polite"></p>';
  const linkBroken = (msg) => show(head('Select Club', 'Odkaz už neplatí', `${esc(msg || 'Odkaz je neplatný nebo mu vypršela platnost.')} Napište nám prosím na <a class="link-inline" href="mailto:${MAIL}">${MAIL}</a> a pošleme vám nový.`) + `<div class="q-nav"><a class="q-prev" href="index.html">Zpět na web</a></div>`);

  function setErr(form, id, msg) {
    const el = form.querySelector('#' + id); const out = form.querySelector(`[data-error-for="${id}"]`);
    if (el) el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (out) out.textContent = msg || '';
    return msg ? el : null;
  }
  function busy(form, on, text) {
    const b = form.querySelector('button[type=submit]'); if (b) b.disabled = on;
    form.querySelector('#k-status').textContent = text || '';
  }
  document.addEventListener('input', (e) => {
    if (e.target.getAttribute && e.target.getAttribute('aria-invalid') === 'true') {
      e.target.setAttribute('aria-invalid', 'false');
      const out = document.querySelector(`[data-error-for="${e.target.id}"]`); if (out) out.textContent = '';
    }
  });
  const checkPw = (form) => {
    const msg = Auth.passwordProblem(form.pw1.value, form.pw2.value);
    return setErr(form, msg === 'Hesla se neshodují.' ? 'pw2' : 'pw1', msg) && (msg ? form[msg === 'Hesla se neshodují.' ? 'pw2' : 'pw1'] : null);
  };

  // ---- Registrace z pozvánky ----
  async function registrace() {
    if (!t) { linkBroken('Odkaz z pozvánky není úplný.'); return; }
    let inv;
    try { inv = await Auth.invite(t); } catch (e) { if (e.status === 0) { show(head('Select Club', 'Server je nedostupný', `${esc(e.message)}`)); return; } linkBroken(e.message); return; }
    show(head('Vítejte v Select Clubu', 'Nastavte si přístup', 'Vaše žádost o členství byla schválena. Nastavte si heslo, kterým se budete přihlašovat do klubu.') + `
      <form class="k-form" id="reg-form" novalidate>
        <div class="k-row">
          <div class="k-field"><label>Jméno</label><input type="text" value="${esc(inv.jmeno || '')}" readonly></div>
          <div class="k-field"><label for="reg-email">E-mail (přihlašovací jméno)</label><input id="reg-email" type="email" autocomplete="username" value="${esc(inv.email || '')}" readonly></div>
        </div>
        ${pwFields('Heslo', 'Heslo znovu')}
        <label class="k-check"><input type="checkbox" id="reg-consent"><span>Souhlasím s <a class="link-inline" href="podminky-pouzivani-a-clenstvi.html" target="_blank" rel="noopener">Podmínkami používání a členství</a> a beru na vědomí <a class="link-inline" href="zasady-ochrany-osobnich-udaju.html" target="_blank" rel="noopener">Zásady ochrany osobních údajů</a>.</span></label>
        <small class="k-check-err" data-error-for="reg-consent" aria-live="polite"></small>
        <div class="q-nav"><button type="submit" class="cta q-next">Dokončit registraci ${arrow}</button></div>
        ${status}
      </form>`);
    const form = card.querySelector('#reg-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const bad = checkPw(form) || setErr(form, 'reg-consent', form.querySelector('#reg-consent').checked ? '' : 'Pro dokončení registrace je potřeba souhlas s Podmínkami používání a členství.');
      if (bad) { bad.focus(); return; }
      busy(form, true, 'Ukládám…');
      try {
        await Auth.register(t, form.pw1.value, true);
        show(head('Registrace dokončena', 'Jste členem Select Clubu.', 'Vaše heslo je nastavené a jste přihlášeni. Doporučujeme začít doplněním svých investičních preferencí.') +
          `<div class="q-nav"><a class="q-prev" href="index.html">Vstoupit do klubu</a><a class="cta q-next" href="dotaznik.html">Doplnit své preference ${arrow}</a></div>`);
      } catch (err) {
        if (err.status === 404 || err.status === 410) { linkBroken(err.message); return; }
        busy(form, false, err.message);
      }
    });
  }

  // ---- Zapomenuté heslo ----
  function zapomenute() {
    show(head('Select Club', 'Zapomenuté heslo', 'Zadejte e-mail, kterým se přihlašujete. Pošleme vám odkaz pro nastavení nového hesla.') + `
      <form class="k-form" id="fg-form" novalidate>
        ${field('fg-email', 'E-mail', 'email', 'username', 'required maxlength="254" placeholder="jmeno@domena.cz"')}
        <div class="q-nav"><a class="q-prev" href="index.html#login">Zpět na přihlášení</a><button type="submit" class="cta q-next">Poslat odkaz ${arrow}</button></div>
        ${status}
      </form>`);
    const form = card.querySelector('#fg-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = form['fg-email'].value.trim();
      const bad = setErr(form, 'fg-email', EMAIL_RE.test(v) ? '' : 'Zadejte celý e-mail ve tvaru jmeno@domena.cz.');
      if (bad) { bad.focus(); return; }
      busy(form, true, 'Odesílám…');
      try {
        await Auth.forgot(v);
        show(head('Select Club', 'Zkontrolujte e-mail', `Pokud u nás účet s adresou <strong>${esc(v)}</strong> existuje, poslali jsme na ni odkaz pro nastavení nového hesla. Odkaz platí 1 hodinu. Nepřišel? Zkontrolujte složku hromadné pošty nebo spam.`) +
          `<div class="q-nav"><a class="q-prev" href="index.html#login">Zpět na přihlášení</a></div>`);
      } catch (err) {
        busy(form, false, err.message);
      }
    });
  }

  // ---- Nové heslo (z odkazu v e-mailu) ----
  function noveHeslo() {
    if (!t) { linkBroken('Odkaz pro nastavení hesla není úplný.'); return; }
    show(head('Select Club', 'Nastavte si nové heslo', '') + `
      <form class="k-form" id="rs-form" novalidate>
        ${pwFields()}
        <div class="q-nav"><button type="submit" class="cta q-next">Uložit nové heslo ${arrow}</button></div>
        ${status}
      </form>`);
    const form = card.querySelector('#rs-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const bad = checkPw(form); if (bad) { bad.focus(); return; }
      busy(form, true, 'Ukládám…');
      try {
        await Auth.reset(t, form.pw1.value);
        show(head('Select Club', 'Heslo je změněné', 'Nové heslo je nastavené. Z bezpečnosti jsme vás odhlásili na všech zařízeních – přihlaste se prosím znovu.') +
          `<div class="q-nav"><a class="cta q-next" href="index.html#login">Přihlásit se ${arrow}</a></div>`);
      } catch (err) {
        if (err.status === 410 || err.status === 404) { linkBroken(err.message); return; }
        busy(form, false, err.message);
      }
    });
  }

  // ---- Můj účet ----
  async function ucet() {
    let me = null;
    try { me = await Auth.me(); } catch (e) { me = null; }
    if (!me) {
      show(head('Select Club', 'Můj účet je dostupný členům klubu.', 'Pro zobrazení účtu se nejprve přihlaste do klubu.') +
        `<div class="q-nav"><a class="cta q-next" href="index.html#login">Přejít na přihlášení ${arrow}</a></div>`);
      return;
    }
    show(head('Select Club', 'Můj účet', '') + `
      <dl class="p-list u-list">
        <div class="p-row"><dt>Jméno</dt><dd>${esc(me.jmeno || '')}</dd></div>
        <div class="p-row"><dt>E-mail (přihlašovací jméno)</dt><dd>${esc(me.email || '')}</dd></div>
        <div class="p-row"><dt>Investiční preference</dt><dd><a class="link-inline" href="profil.html">Zobrazit</a> · <a class="link-inline" href="dotaznik.html">Upravit</a></dd></div>
      </dl>
      <p class="q-small">Změnu jména nebo e-mailu vyřídíme na <a class="link-inline" href="mailto:${MAIL}">${MAIL}</a>.</p>
      <form class="k-form" id="pw-form" novalidate>
        <fieldset class="k-pref"><legend>Změna hesla</legend>
          <div class="k-form u-pw">
            ${field('pw0', 'Současné heslo', 'password', 'current-password', 'required')}
            ${pwFields()}
          </div>
        </fieldset>
        <div class="q-nav"><button type="button" class="q-prev" data-logout>Odhlásit se</button><button type="submit" class="cta q-next">Změnit heslo ${arrow}</button></div>
        ${status}
      </form>`);
    const form = card.querySelector('#pw-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const bad = setErr(form, 'pw0', form.pw0.value ? '' : 'Zadejte současné heslo.') || checkPw(form);
      if (bad) { bad.focus(); return; }
      busy(form, true, 'Ukládám…');
      try {
        await Auth.change(form.pw0.value, form.pw1.value);
        form.reset(); busy(form, false, 'Heslo bylo změněno.');
      } catch (err) {
        if (err.status === 401) { location.href = 'index.html#login'; return; }
        busy(form, false, err.message);
      }
    });
    card.querySelector('[data-logout]').addEventListener('click', () => {
      Auth.logout().catch(() => {}).finally(() => { location.href = 'index.html'; });
    });
  }

  ({ registrace, zapomenute, 'nove-heslo': noveHeslo, ucet })[page]();
})();
