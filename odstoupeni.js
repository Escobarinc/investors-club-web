/* Select Club — Odstoupit od smlouvy: vyplnění → kontrola a potvrzení → odeslání do CRM. */
(() => {
  'use strict';
  const card = document.getElementById('q-card');
  const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const MAIL = '<a class="link-inline" href="mailto:info@selectclub.cz">info@selectclub.cz</a>';
  const d = { name: '', email: '', date: '', address: '', hp: '' };
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const czDate = (iso) => { const p = iso.split('-').map(Number); return p[2] + '. ' + p[1] + '. ' + p[0]; };
  const text = () => 'Oznamuji, že odstupuji od smlouvy o členství v Select Clubu uzavřené dne: ' + (d.date ? czDate(d.date) : 'neuvedeno') + '.\n'
    + 'Jméno a příjmení: ' + d.name + '\n' + (d.address ? 'Adresa: ' + d.address + '\n' : '') + 'Registrovaný e-mail: ' + d.email;
  const box = (t) => '<div class="legal-form w-box">' + esc(t).replace(/\n/g, '<br>') + '</div>';
  const top = () => { window.scrollTo({ top: 0, behavior: 'auto' }); const h = card.querySelector('h1'); h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); };

  function form() {
    card.innerHTML = `
      <p class="q-eyebrow">Select Club</p>
      <h1 class="q-title">Odstoupit od smlouvy</h1>
      <p class="q-text">Do 14 dnů od vzniku členství můžete odstoupit bez udání důvodu a zdarma. Podrobnosti najdete v bodě 7 <a class="link-inline" href="podminky-pouzivani-a-clenstvi.html">Podmínek používání a členství</a>.</p>
      <form id="w-form" class="k-form" novalidate>
        <div class="k-field"><label for="w-name">Jméno a příjmení *</label><input id="w-name" type="text" autocomplete="name" maxlength="120" value="${esc(d.name)}"><small data-error-for="w-name" aria-live="polite"></small></div>
        <div class="k-row">
          <div class="k-field"><label for="w-email">Registrovaný e-mail *</label><input id="w-email" type="email" autocomplete="email" maxlength="254" value="${esc(d.email)}"><small data-error-for="w-email" aria-live="polite"></small></div>
          <div class="k-field"><label for="w-date">Datum vzniku členství</label><input id="w-date" type="date" max="${today}" value="${esc(d.date)}"><small data-error-for="w-date" aria-live="polite"></small></div>
        </div>
        <div class="k-field"><label for="w-address">Adresa</label><input id="w-address" type="text" autocomplete="street-address" maxlength="200" value="${esc(d.address)}"></div>
        <input class="hp" type="text" name="company_website" tabindex="-1" autocomplete="off" aria-hidden="true">
        <div class="q-nav"><button type="submit" class="cta q-next">Pokračovat</button></div>
        <p class="q-small">Oznámení můžete poslat také na ${MAIL} nebo na adresu sídla.</p>
      </form>`;
    const f = card.querySelector('form');
    const v = (id) => f.querySelector('#' + id).value.trim();
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const errs = {
        'w-name': v('w-name').split(/\s+/).length < 2 ? 'Zadejte jméno i příjmení.' : '',
        'w-email': EMAIL_RE.test(v('w-email')) && !v('w-email').includes('..') ? '' : 'Zadejte celý e-mail ve tvaru jmeno@domena.cz.',
        'w-date': v('w-date') > today ? 'Datum nemůže být v budoucnosti.' : ''
      };
      let first = null;
      Object.entries(errs).forEach(([id, msg]) => {
        const el = f.querySelector('#' + id); el.setAttribute('aria-invalid', msg ? 'true' : 'false');
        f.querySelector(`[data-error-for="${id}"]`).textContent = msg; if (msg && !first) first = el;
      });
      if (first) { first.focus(); return; }
      Object.assign(d, { name: v('w-name'), email: v('w-email'), date: v('w-date'), address: v('w-address'), hp: f.company_website.value });
      confirm();
    });
  }

  function confirm() {
    card.innerHTML = `
      <p class="q-eyebrow">Select Club</p>
      <h1 class="q-title">Potvrďte odstoupení</h1>
      <p class="q-text">Zkontrolujte prosím oznámení. Odešle se až po potvrzení.</p>
      ${box(text())}
      <div class="q-nav"><button type="button" class="q-prev" id="w-back">Zpět</button><button type="button" class="cta q-next" id="w-send">Potvrdit odstoupení</button></div>
      <p class="k-status" id="w-status" role="status" aria-live="polite"></p>`;
    top();
    const btn = card.querySelector('#w-send'), st = card.querySelector('#w-status');
    card.querySelector('#w-back').addEventListener('click', form);
    btn.addEventListener('click', async () => {
      btn.disabled = true; st.textContent = 'Odesílám…';
      const when = new Date().toLocaleString('cs-CZ', { dateStyle: 'long', timeStyle: 'medium', timeZone: 'Europe/Prague' });
      const full = text() + '\nOdesláno: ' + when;
      try {
        await window.IC_CRM.sendLead({ name: d.name, email: d.email, phone: '', formular: 'Odstoupení od smlouvy', message: full, hp: d.hp, direct: true });
        card.innerHTML = `
          <p class="q-eyebrow">Select Club</p>
          <h1 class="q-title">Odstoupení jsme přijali</h1>
          <p class="q-text">Uložte si prosím toto potvrzení. Obsah oznámení i čas odeslání Vám potvrdíme také e-mailem.</p>
          ${box(full)}
          <div class="q-nav"><button type="button" class="q-prev" id="w-print">Vytisknout</button><a class="cta q-next" href="index.html">Zpět na web</a></div>`;
        card.querySelector('#w-print').addEventListener('click', () => window.print());
        top();
      } catch (err) {
        btn.disabled = false;
        st.innerHTML = 'Oznámení se nepodařilo odeslat. Zkuste to prosím znovu nebo ho pošlete na ' + MAIL + '.';
      }
    });
  }
  form();
})();
