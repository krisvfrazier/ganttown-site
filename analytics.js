// Checkout clicks measure intent. Confirm completed payments in Stripe.
(function () {
  'use strict';
  const id = 'G-E3KC9J6758';
  const checkout = 'buy.stripe.com';
  const key = 'ganttown.excludeVisits';
  const command = location.hash;
  const preferences = ['#exclude-visits', '#include-visits'];
  window.addEventListener('hashchange', function () {
    if (preferences.includes(location.hash)) location.reload();
  });
  const change = preferences.includes(command);
  let excluded = command === '#exclude-visits';
  try {
    if (change) {
      if (excluded) localStorage.setItem(key, '1');
      else localStorage.removeItem(key);
    }
    excluded = localStorage.getItem(key) === '1';
  } catch {
    if (change) {
      alert('Browser storage unavailable. Your preference could not be saved.');
      return;
    }
  }
  if (change) {
    history.replaceState(null, '', location.pathname + location.search);
    alert(excluded ? 'Analytics excluded on this browser for ganttown.com. Reload other open tabs.' :
      'Analytics re-enabled on this browser for ganttown.com.');
  }
  if (excluded || location.hostname !== 'ganttown.com') return;

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', id);
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  document.head.appendChild(tag);

  // Add a reference only for an existing Analytics session. Keep the
  // original URL intact when the tag is blocked, late or excluded.
  let visitor, session;
  function reference(link) {
    const url = new URL(link.href);
    url.searchParams.delete('client_reference_id');
    try {
      if (localStorage.getItem(key) !== '1' && !navigator.globalPrivacyControl &&
          /^\d{1,16}\.\d{1,16}$/.test(visitor) && /^[1-9]\d{8,11}$/.test(session)) {
        url.searchParams.set('client_reference_id', 'ga1_' + visitor.replace('.', '_') + '_' + session);
      }
    } catch { /* keep checkout working without attribution */ }
    if (link.href !== url.href) {
      link.href = url.href;
      const tagged = link.href;
      url.searchParams.delete('client_reference_id');
      setTimeout(() => { if (link.href === tagged) link.href = url.href; }, 0);
    }
  }
  // The hosted checkout may apply discounts or tax. This is the displayed list price.
  document.querySelectorAll('a.plan-cta').forEach(function (link) {
    const tier = link.dataset.tier;
    const price = Number(link.dataset.price);
    if (link.protocol !== "https:" || link.hostname !== checkout || !tier || !(price > 0)) return;
    link.addEventListener('click', function () {
      reference(link);
      gtag('event', 'begin_checkout', {
        currency: 'USD', value: price,
        items: [{ item_name: 'GanttOWN ' + tier, item_variant: tier, price, quantity: 1 }]
      });
    });
  });

  if (document.querySelector('a.plan-cta') && !navigator.globalPrivacyControl) {
    function refresh() {
      gtag('get', id, 'client_id', value => { visitor = String(value); });
      gtag('get', id, 'session_id', value => { session = String(value); });
    }
    refresh();
    window.addEventListener('pageshow', refresh);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refresh();
    });
  }

  // Leave page attribution to GA4's built-in landing-page and session dimensions.
  document.querySelectorAll('a[href="/#pricing"], a[href="#pricing"]').forEach(function (link) {
    link.addEventListener('click', function () {
      gtag('event', 'pricing_link_click', { page_path: location.pathname });
    });
  });
  if (document.currentScript.hasAttribute('data-meta-pixel')) {
    const fbq = window.fbq = window._fbq = function () {
      if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments);
      else fbq.queue.push(arguments);
    };
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = '2.0';
    fbq.queue = [];
    const pixel = document.createElement('script');
    pixel.async = true;
    pixel.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(pixel);
    fbq('init', '1946957405988758');
    fbq('track', 'PageView');
  }
})();
