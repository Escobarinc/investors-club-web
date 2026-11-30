/* Select Club — členské účty (přihlášení, registrace, hesla, investiční profil).
   Režim 'crm': vše jde do CLARIX CRM přes přesměrování na našem webu
     selectclub.cz/crm-api/*  →  clarix-crm.onrender.com/api/*  (pravidlo Rewrite na Renderu),
   takže cookie s přihlášením je „vlastní“ (HttpOnly, nepřečte ji žádný skript) a funguje i v Safari/iPhonu.
   Režim 'demo': dosavadní ukázkové přihlášení v prohlížeči (localStorage), dokud CRM neběží.
   Přepnutí = změna MODE níže (pro lokální test lze přebít localStorage 'club-auth-mode'). */
(() => {
  'use strict';

  const CONFIG = {
    MODE: 'crm',                               // 'crm' | 'demo'
    CLUB: 'select-club',
    BASE: '/crm-api/club/select-club',
    EMAIL: 'info@selectclub.cz'
  };
  try { const m = localStorage.getItem('club-auth-mode'); if (m === 'crm' || m === 'demo') CONFIG.MODE = m; } catch (e) { /* storage blocked */ }

  const DEMO_KEY = 'ic-member';
  const PROFILE_KEY = 'ic-investicni-profil';
  let csrf = '';
  let mePromise = null;

  class ClubError extends Error {
    constructor(message, status) { super(message); this.status = status || 0; }
  }

  const GENERIC = 'Nepodařilo se spojit se serverem. Zkuste to prosím znovu za chvíli.';

  async function api(method, path, body) {
    const headers = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    // Před přihlášením CRM přijme jakoukoli neprázdnou hodnotu, po přihlášení musí jít o csrf z login/register/me.
    if (method !== 'GET') headers['X-CSRF-Token'] = csrf || '1';
    let res;
    try {
      res = await fetch(CONFIG.BASE + path, {
        method, headers, credentials: 'same-origin', cache: 'no-store',
        body: body !== undefined ? JSON.stringify(body) : undefined
      });
    } catch (e) { throw new ClubError(GENERIC, 0); }
    let json = null;
    try { json = await res.json(); } catch (e) { /* bez JSON */ }
    if (json && json.csrf) csrf = json.csrf;
    if (!res.ok || (json && json.error)) {
      throw new ClubError((json && json.error) || (res.status === 401 ? 'Nejste přihlášeni.' : GENERIC), res.status);
    }
    return json || {};
  }

  const demoMember = () => { try { return localStorage.getItem(DEMO_KEY) === '1'; } catch (e) { return false; } };
  const demoSet = (on) => { try { on ? localStorage.setItem(DEMO_KEY, '1') : localStorage.removeItem(DEMO_KEY); } catch (e) { /* storage blocked */ } };
  const demoProfile = () => { try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null'); } catch (e) { return null; } };

  const Auth = {
    config: CONFIG,
    isDemo: () => CONFIG.MODE === 'demo',

    /** Přihlášený člen {jmeno, email, klub}, nebo null. Výsledek se v rámci stránky drží. */
    me(force) {
      if (mePromise && !force) return mePromise;
      if (CONFIG.MODE === 'demo') {
        mePromise = Promise.resolve(demoMember() ? { jmeno: 'Ukázkový člen', email: 'clen@ukazka.cz', klub: CONFIG.CLUB, demo: true } : null);
      } else {
        mePromise = api('GET', '/me').then((r) => (r && r.email ? r : null)).catch((e) => {
          if (e.status === 401 || e.status === 403) return null;
          throw e;
        });
      }
      return mePromise;
    },

    async login(email, heslo) {
      if (CONFIG.MODE === 'demo') { demoSet(true); mePromise = null; return Auth.me(); }
      const r = await api('POST', '/login', { email, heslo });
      mePromise = Promise.resolve(r && r.email ? r : null);
      return mePromise.then((m) => m || Auth.me(true));
    },

    async logout() {
      if (CONFIG.MODE === 'demo') { demoSet(false); mePromise = Promise.resolve(null); return; }
      try { await api('POST', '/logout', {}); } finally { mePromise = Promise.resolve(null); csrf = ''; }
    },

    /** U přihlášeného načte CSRF token z /me, pokud ho stránka ještě nemá (před prvním POST). */
    async ensureCsrf() {
      if (csrf || CONFIG.MODE === 'demo') return;
      try { await Auth.me(); } catch (e) { /* nepřihlášen – postačí '1' */ }
    },

    invite: (t) => api('GET', '/invite?t=' + encodeURIComponent(t)),
    async register(t, heslo, souhlas) {
      const r = await api('POST', '/register', { t, heslo, souhlas_podminky: !!souhlas });
      mePromise = null;
      return r;
    },
    forgot: (email) => api('POST', '/password/forgot', { email }),
    async reset(t, heslo) { const r = await api('POST', '/password/reset', { t, heslo }); mePromise = Promise.resolve(null); csrf = ''; return r; },
    async change(stare, nove) { await Auth.ensureCsrf(); return api('POST', '/password/change', { stare, nove }); },

    /** Investiční profil: {odpovedi: {q01: [...]}, updated: ISO|null} */
    async getProfile() {
      if (CONFIG.MODE === 'demo') {
        const d = demoProfile();
        return { odpovedi: (d && d.answers) || {}, updated: d && d.done ? d.updated : null };
      }
      const r = await api('GET', '/profile');
      return { odpovedi: r.odpovedi || {}, updated: r.updated_at || r.created_at || r.updated || null, verze: r.verze };
    },
    async saveProfile(odpovedi) {
      if (CONFIG.MODE === 'demo') {
        try { localStorage.setItem(PROFILE_KEY, JSON.stringify({ answers: odpovedi, done: true, updated: new Date().toISOString() })); } catch (e) { /* storage blocked */ }
        return { ok: true };
      }
      await Auth.ensureCsrf();
      return api('POST', '/profile', { odpovedi });
    },

    /** Kontrola hesla na webu (stejné pravidlo jako v CRM: aspoň 10 znaků). */
    passwordProblem(p, p2) {
      if (!p || p.length < 10) return 'Heslo musí mít aspoň 10 znaků.';
      if (p.length > 200) return 'Heslo je příliš dlouhé.';
      if (p2 !== undefined && p !== p2) return 'Hesla se neshodují.';
      return '';
    }
  };

  window.ClubAuth = Auth;
})();
