/* Select Club — Investiční profil (dotazník pro členy).
   Zadání: „Investiční profily obou investorských klubů“, varianta 01 Investiční klub od 1 mil. Kč.
   Pravidla: jedna odpověď (01–03, 06–08, 10–11), 1–3 odpovědi (04, 05, 09), libovolně mnoho (12–15).
   Odeslané odpovědi se ukládají do CRM (club-auth.js); rozpracované jen jako koncept v prohlížeči. */
(() => {
  'use strict';

  const STORE = 'ic-investicni-profil';
  const card = document.getElementById('q-card');

  const blocks = window.IC_PROFILE.blocks;

  const Auth = window.ClubAuth;
  let answers = {};
  let draft = null;
  try { draft = JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) { draft = null; }
  // Koncept rozpracovaných odpovědí (jen v tomto prohlížeči, po odeslání do CRM se smaže)
  const save = (done) => { try { localStorage.setItem(STORE, JSON.stringify({ answers, done: !!done, updated: new Date().toISOString() })); } catch (e) { /* storage blocked */ } };

  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const arrow = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16M13 5l7 7-7 7"/></svg>';
  const check = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';

  function show(html) {
    card.classList.remove('is-in');
    card.innerHTML = html;
    void card.offsetWidth;
    card.classList.add('is-in');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const h = card.querySelector('h1, h2');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }

  function renderLocked() {
    show(`
      <p class="q-eyebrow">Investiční klub od 1 mil. Kč</p>
      <h1 class="q-title">Investiční preference jsou určeny členům klubu.</h1>
      <p class="q-text">Pro zadání investičních preferencí se nejprve přihlaste do klubu.</p>
      <div class="q-nav"><a class="cta q-next" href="index.html#login">Přejít na přihlášení ${arrow}</a></div>`);
  }

  const allQuestions = blocks.flatMap((b) => b.questions);

  function questionHtml(q) {
    const sel = answers[q.id] || [];
    const inputType = q.type === 'single' ? 'radio' : 'checkbox';
    const opts = q.options.map((o) => `
      <label class="q-opt">
        <input type="${inputType}" name="${q.id}" value="${esc(o)}" ${sel.includes(o) ? 'checked' : ''}>
        <span class="q-box">${check}</span><span class="q-opt-label">${esc(o)}</span>
      </label>`).join('');
    return `
      <fieldset class="q-question" data-q="${q.id}">
        <legend><span class="q-num">${q.id.slice(1)}</span>${esc(q.text)}</legend>
        ${q.hint ? `<p class="q-hint">${esc(q.hint)}</p>` : ''}
        <div class="q-opts">${opts}</div>
        <p class="q-error" role="alert"></p>
      </fieldset>`;
  }

  function countDone() {
    const n = allQuestions.filter((q) => (answers[q.id] || []).length).length;
    const el = card.querySelector('.q-count');
    if (el) el.textContent = `Zodpovězeno ${n} z ${allQuestions.length}`;
    const bar = card.querySelector('.q-bar span');
    if (bar) bar.style.width = `${(n / allQuestions.length) * 100}%`;
  }

  // Vše na jedné stránce: úvod, 15 otázek, odeslání.
  function renderForm() {
    show(`
      <p class="q-eyebrow">Vaše investiční preference</p>
      <h1 class="q-title">Příležitosti, které odpovídají <span class="q-accent">vašim představám.</span></h1>
      <p class="q-text">Každý investor má odlišné cíle, zkušenosti a požadavky na využití svého kapitálu.</p>
      <p class="q-text">Prostřednictvím vašich preferencí nám pomůžete lépe porozumět vašim preferencím, požadovanému horizontu, očekávanému výnosu i přístupu k riziku.</p>
      <p class="q-text">Na základě těchto informací budeme moci cíleněji představovat investiční projekty a jejich podmínky, které odpovídají vašim deklarovaným zájmům.</p>
      <p class="q-motto">Váš kapitál. Vaše preference. Váš výběr.</p>
      <p class="q-small">Vyplnění probíhá jednoduše, výběrem odpovědí. Své preference můžete v budoucnu kdykoli aktualizovat.</p>
      <p class="q-note">Vyplnění přehledu je zcela dobrovolné. Své preference si můžete zaznamenat pro vlastní přehled a pro lepší porozumění Vašim zájmům při využívání klubových služeb. Vyplnění není podmínkou členství a nezavazuje Vás k žádné investici.</p>
      <div class="q-progress q-sticky"><span class="q-count"></span><span class="q-bar"><span></span></span></div>
      <form class="q-form" novalidate>
        ${allQuestions.map(questionHtml).join('')}
        <label class="k-check q-consent"><input type="checkbox" id="q-souhlas"><span>Souhlasím se zpracováním svých dobrovolně uvedených investičních preferencí za účelem jejich evidence a využití v rámci klubových služeb v souladu se <a class="link-inline" href="zasady-ochrany-osobnich-udaju.html" target="_blank" rel="noopener">Zásadami ochrany osobních údajů</a>. Souhlas mohu kdykoliv odvolat bez vlivu na své členství.</span></label>
        <p class="q-error q-consent-err" role="alert"></p>
        <div class="q-nav">
          <button type="submit" class="cta q-next">Uložit preference ${arrow}</button>
        </div>
        <p class="k-status q-submit-status" role="status" aria-live="polite"></p>
      </form>`);
    countDone();
  }

  function renderDone() {
    show(`
      <div class="q-done-icon">${check}</div>
      <p class="q-eyebrow">Investiční preference uloženy</p>
      <h1 class="q-title">Vaše investiční preference jsou uloženy.</h1>
      <p class="q-text">Děkujeme za vyplnění. Vaše odpovědi nám pomohou lépe porozumět vašim preferencím a zaměřit následné představení investičních projektů na relevantní oblasti.</p>
      <p class="q-small">Konkrétní nabídky a jejich podmínky budou posuzovány samostatně.</p>
      <div class="q-nav">
        <button type="button" class="q-prev" data-edit>Upravit odpovědi</button>
        <a class="cta q-next" href="profil.html">Zobrazit můj profil ${arrow}</a>
      </div>`);
  }

  // Výběr odpovědí: limit u „max“, vylučující volba u „multi“.
  card.addEventListener('change', (e) => {
    const input = e.target;
    if (input.id === 'q-souhlas') { const er = card.querySelector('.q-consent-err'); if (er && input.checked) er.textContent = ''; return; }
    if (!input.matches('.q-opt input')) return;
    const fs = input.closest('.q-question');
    const q = blocks.flatMap((b) => b.questions).find((x) => x.id === fs.dataset.q);
    const boxes = Array.from(fs.querySelectorAll('input'));
    if (q.type === 'max' && input.checked && boxes.filter((b) => b.checked).length > q.max) {
      input.checked = false;
      fs.querySelector('.q-error').textContent = `Vyberte maximálně ${({ 2: 'dvě', 3: 'tři' })[q.max] || q.max} možnosti.`;
      return;
    }
    if (q.exclusive && input.checked) {
      if (input.value === q.exclusive) boxes.forEach((b) => { if (b !== input) b.checked = false; });
      else boxes.forEach((b) => { if (b.value === q.exclusive) b.checked = false; });
    }
    answers[q.id] = boxes.filter((b) => b.checked).map((b) => b.value);
    fs.querySelector('.q-error').textContent = '';
    fs.classList.remove('is-missing');
    save(false);
    countDone();
  });

  card.addEventListener('submit', async (e) => {
    const form = e.target.closest('.q-form');
    if (!form) return;
    e.preventDefault();
    let firstMissing = null;
    allQuestions.forEach((q) => {
      const fs = form.querySelector(`[data-q="${q.id}"]`);
      const ok = (answers[q.id] || []).length > 0;
      fs.classList.toggle('is-missing', !ok);
      fs.querySelector('.q-error').textContent = ok ? '' : 'Vyberte prosím odpověď.';
      if (!ok && !firstMissing) firstMissing = fs;
    });
    if (firstMissing) { firstMissing.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    const souhlas = form.querySelector('#q-souhlas');
    const souhlasErr = form.querySelector('.q-consent-err');
    if (!souhlas.checked) { souhlasErr.textContent = 'Pro uložení preferencí je potřeba souhlas se zpracováním.'; souhlas.focus(); souhlas.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    souhlasErr.textContent = '';
    const btn = form.querySelector('button[type=submit]');
    const st = form.querySelector('.q-submit-status');
    btn.disabled = true; st.textContent = 'Ukládám…';
    try {
      await Auth.saveProfile(answers);
      if (!Auth.isDemo()) { try { localStorage.removeItem(STORE); } catch (err) { /* storage blocked */ } }
      renderDone();
    } catch (err) {
      btn.disabled = false;
      st.textContent = err.status === 401
        ? 'Přihlášení vypršelo. Přihlaste se prosím znovu – vaše odpovědi zůstanou uložené v tomto prohlížeči.'
        : 'Profil se nepodařilo uložit. Zkuste to prosím znovu nebo napište na ' + Auth.config.EMAIL + '. Odpovědi zůstávají vyplněné.';
    }
  });

  card.addEventListener('click', (e) => {
    if (e.target.closest('[data-edit]')) { e.preventDefault(); renderForm(); }
  });

  // Start: jen pro přihlášené; odpovědi z CRM, případně novější rozpracovaný koncept z prohlížeče
  (async () => {
    let m = null;
    try { m = await Auth.me(); } catch (e) { m = null; }
    if (!m) { renderLocked(); return; }
    let server = { odpovedi: {}, updated: null };
    try { server = await Auth.getProfile(); } catch (e) { /* profil nejde načíst – začneme konceptem */ }
    const draftNewer = draft && !draft.done && draft.answers && (!server.updated || new Date(draft.updated) > new Date(server.updated));
    answers = draftNewer ? draft.answers : (Object.keys(server.odpovedi || {}).length ? server.odpovedi : ((draft && draft.answers) || {}));
    renderForm();
  })();
})();
