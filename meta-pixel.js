/* Select Club — Meta Pixel (datová sada 2179481372931481).
   Načte se AŽ po souhlasu s marketingovými cookies (cookies.js → window.selectConsent / událost select:consent).
   Bez souhlasu se nic nestahuje ani neodesílá. Po odvolání souhlasu se pixel zastaví (fbq consent revoke)
   a cookies.js smaže _fbp/_fbc. Pouze na veřejných stránkách; přihlášeným členům se nenačte.
   Žádné osobní údaje se do pixelu neposílají. */
(() => {
  'use strict';
  const PIXEL_ID = '2179481372931481';
  let loaded = false, revoked = false, member = false, memberChecked = !window.ClubAuth;
  const pending = [];

  const allowed = () => !!(window.selectConsent && window.selectConsent.marketingove) && !member && memberChecked;

  function load() {
    if (loaded) { if (revoked) { window.fbq('consent', 'grant'); revoked = false; } return; }
    loaded = true;
    /* Standardní zavaděč Meta Pixelu */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', PIXEL_ID);
    window.fbq('track', 'PageView');
    pending.splice(0).forEach((a) => window.fbq.apply(null, a));
  }

  function update() {
    if (allowed()) load();
    else if (loaded && !revoked) { window.fbq('consent', 'revoke'); revoked = true; }
  }

  /** Lead po úspěšném odeslání žádosti; eventID kvůli pozdější deduplikaci s Conversions API. */
  window.selectPixelLead = (eventID) => {
    if (!eventID) return;
    const args = ['track', 'Lead', {}, { eventID }];
    if (loaded && !revoked) window.fbq.apply(null, args);
    else if (allowed()) { pending.push(args); load(); }
  };

  document.addEventListener('select:consent', update);
  if (window.ClubAuth) {
    window.ClubAuth.me().then((m) => { member = !!m; }).catch(() => { member = false; })
      .finally(() => { memberChecked = true; update(); });
  } else update();
})();
