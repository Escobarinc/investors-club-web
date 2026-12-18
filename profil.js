/* Select Club — přehled investičního profilu (co člen odpověděl v dotazníku). */
(() => {
  'use strict';

  const { blocks } = window.IC_PROFILE;
  const Auth = window.ClubAuth;
  const card = document.getElementById('q-card');
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const arrow = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16M13 5l7 7-7 7"/></svg>';

  function render(html) {
    card.innerHTML = html;
    card.classList.add('is-in');
  }

  (async () => {
  let me = null;
  try { me = await Auth.me(); } catch (e) { me = null; }
  if (!me) {
    render(`
      <p class="q-eyebrow">Investiční klub od 1 mil. Kč</p>
      <h1 class="q-title">Profil je dostupný členům klubu.</h1>
      <p class="q-text">Pro zobrazení investičních preferencí se nejprve přihlaste do klubu.</p>
      <div class="q-nav"><a class="cta q-next" href="index.html#login">Přejít na přihlášení ${arrow}</a></div>`);
    return;
  }

  let data = null;
  try { data = await Auth.getProfile(); } catch (e) {
    render(`
      <p class="q-eyebrow">Moje investiční preference</p>
      <h1 class="q-title">Profil se nepodařilo načíst.</h1>
      <p class="q-text">Zkuste to prosím za chvíli znovu nebo napište na ${esc(Auth.config.EMAIL)}.</p>
      <div class="q-nav"><a class="q-prev" href="index.html">Zpět do klubu</a></div>`);
    return;
  }
  const answers = (data && data.odpovedi) || {};
  const all = blocks.flatMap((b) => b.questions);
  const answered = all.filter((q) => (answers[q.id] || []).length).length;

  if (!answered) {
    render(`
      <p class="q-eyebrow">Moje investiční preference</p>
      <h1 class="q-title">Profil zatím není vyplněný.</h1>
      <p class="q-text">Doplňte své investiční preference. Pomůže nám představovat vám projekty, které odpovídají vašim cílům a preferencím.</p>
      <div class="q-nav"><a class="cta q-next" href="dotaznik.html">Doplnit své preference ${arrow}</a></div>`);
    return;
  }

  let updated = '';
  if (data.updated) {
    const d = new Date(data.updated);
    if (!isNaN(d)) updated = d.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  const sections = blocks.map((b) => `
    <section class="p-block">
      <h2 class="p-block-title">${esc(b.title)}</h2>
      <dl class="p-list">
        ${b.questions.map((q) => {
          const a = answers[q.id] || [];
          return `
          <div class="p-row">
            <dt><span class="q-num">${q.id.slice(1)}</span>${esc(q.text)}</dt>
            <dd>${a.length ? a.map((x) => `<span class="p-chip">${esc(x)}</span>`).join('') : '<span class="p-empty">Bez odpovědi</span>'}</dd>
          </div>`;
        }).join('')}
      </dl>
    </section>`).join('');

  render(`
    <p class="q-eyebrow">Moje investiční preference</p>
    <h1 class="q-title">Přehled vašich odpovědí</h1>
    <div class="p-meta">
      <span>Zodpovězeno ${answered} z ${all.length}</span>
      ${updated ? `<span>Naposledy upraveno ${esc(updated)}</span>` : ''}
    </div>
    ${sections}
    <div class="q-nav">
      <a class="q-prev" href="index.html">Zpět do klubu</a>
      <a class="cta q-next" href="dotaznik.html">Upravit odpovědi ${arrow}</a>
    </div>`);
  })();
})();
