/* Select Club — napojení na CLARIX CRM (sdílené: žádost o přístup, kontakt). */
(() => {
  'use strict';
  // ---- Napojení na CLARIX CRM ----
  // siteKey = klíč webu z CRM (Nastavení → Weby a měření). Bez klíče formulář nic neodešle a řekne to.
  const CRM = {
    origin: 'https://clarix-crm.onrender.com',
    siteKey: 'EJriGtp3Bd0kxIGt',
    formName: 'Žádost o přístup'
  };

  function utm() {
    const q = new URLSearchParams(location.search);
    const u = {};
    ['source', 'medium', 'campaign', 'content', 'term'].forEach((k) => { u[k] = q.get('utm_' + k) || ''; });
    return u;
  }
  CRM.sendLead = async function sendLead(data) {
    if (!CRM.siteKey) throw new Error('not-configured');
    const q = new URLSearchParams(location.search);
    // Souhlas s marketingovými cookies (cookies.js). Meta údaje (_fbp, _fbc, eventID) jen při souhlasu;
    // u odstoupení od smlouvy (direct) se Meta údaje neposílají nikdy.
    const souhlas = !!(window.selectConsent && window.selectConsent.marketingove);
    const cookie = (n) => { const m = document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : ''; };
    const meta = {};
    if (souhlas && !data.direct) {
      if (cookie('_fbp')) meta.fbp = cookie('_fbp');
      if (cookie('_fbc')) meta.fbc = cookie('_fbc');
      if (data.eventId) meta.meta_event_id = data.eventId;
    }
    const body = {
      k: CRM.siteKey,
      name: data.name, email: data.email, phone: data.phone,
      ...(data.consent !== undefined ? { consent: data.consent } : {}),
      formular: data.formular || CRM.formName,
      message: data.message || ('Orientační výše plánované investice: ' + (data.capital || 'neuvedeno')),
      company_website: data.hp,
      souhlas_marketing: souhlas,
      ...meta,
      u: utm(), p: location.pathname, h: location.host,
      lp: location.pathname, rf: document.referrer || '',
      gc: q.get('gclid') || '', fc: q.get('fbclid') || '',
      dv: innerWidth < 768 ? 'm' : innerWidth < 1100 ? 't' : 'd'
    };
    // Když běží měřicí kód, pošle se lead přes něj – CRM ho pak spáruje s návštěvou na webu.
    if (!data.direct && window.clarixTrack && window.clarixTrack.lead) {
      const r = await window.clarixTrack.lead({ name: body.name, email: body.email, phone: body.phone, consent: body.consent,
        formular: body.formular, message: body.message, company_website: body.company_website,
        souhlas_marketing: souhlas, ...meta });
      if (r && r.error) throw new Error(r.error);
      return;
    }
    // text/plain = jednoduchý požadavek bez preflightu; CRM má pro /api/t/* zapnuté CORS, takže odpověď přečteme.
    let res;
    try {
      res = await fetch(CRM.origin + '/api/t/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify(body)
      });
    } catch (e) { throw new Error('network'); }
    let json = null;
    try { json = await res.json(); } catch (e) { /* odpověď bez JSON */ }
    if (!res.ok || !json || json.error || json.ok === false) {
      throw new Error((json && json.error) || ('http-' + res.status));
    }
    return json;
  };
  // Měřicí kód CRM (návštěvy, scroll, kliky, odkud lidé přišli) je analytická technologie –
  // načte ho až cookies.js po souhlasu s analytickými cookies. Poptávky se posílají i bez souhlasu.
  window.loadCrmTracking = () => {
    if (!CRM.siteKey || document.getElementById('crm-t')) return;
    const t = document.createElement('script');
    t.id = 'crm-t'; t.async = true;
    t.src = CRM.origin + '/api/t.js?k=' + encodeURIComponent(CRM.siteKey);
    document.head.appendChild(t);
  };
  window.IC_CRM = CRM;
})();
