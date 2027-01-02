// Small progressive enhancements for the public site.
(function () {
  'use strict';

  // Footer year
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Mark current nav link active if not already marked
  try {
    var path = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    document.querySelectorAll('.site-nav a').forEach(function (a) {
      var href = (a.getAttribute('href') || '').toLowerCase();
      if (href === path && !a.classList.contains('active')) a.classList.add('active');
    });
  } catch (e) { /* noop */ }
})();

// Analytics events (Google Analytics, via the gtag() stub in each page's head).
// Never pass names, emails, phone numbers or addresses. Tracking must never
// break the page, hence the guard.
function track(name, params) {
  try {
    if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
  } catch (e) { /* ignore */ }
}

// Meta (Facebook) pixel. Counts page views, plus a "Lead" once a quote request is
// accepted, which is what the Facebook ads aim for. Automatic form and button
// capture is off, so no names, emails or phone numbers are sent. Live site only.
var META_PIXEL_ID = '1888177748884842';
(function () {
  if (!META_PIXEL_ID || !/(^|\.)boldnorthelectric\.com$/.test(location.hostname)) return;
  var f = window.fbq = function () {
    if (f.callMethod) f.callMethod.apply(f, arguments); else f.queue.push(arguments);
  };
  if (!window._fbq) window._fbq = f;
  f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
  f('set', 'autoConfig', false, META_PIXEL_ID);
  f('init', META_PIXEL_ID);
  f('track', 'PageView');
  function load() {
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(s);
  }
  // Wait until the page has finished loading, so it never slows the page down.
  if (document.readyState === 'complete') load(); else window.addEventListener('load', load);
})();
function trackMeta(name, params) {
  try { if (typeof window.fbq === 'function') window.fbq('track', name, params || {}); } catch (e) { /* ignore */ }
}

// Calls, emails, coupon picks and quote buttons, on every page.
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('a[href]');
  if (!a) return;
  var href = a.getAttribute('href');
  var area = a.closest('header.site-header') ? 'header' : a.closest('footer') ? 'footer' : 'page';
  if (href.indexOf('tel:') === 0) { track('phone_click', { click_area: area }); return; }
  if (href.indexOf('mailto:') === 0) { track('email_click', { click_area: area }); return; }
  if (a.pathname !== '/contact/') return;
  var coupon = new URLSearchParams(a.search).get('coupon');
  if (coupon) track('coupon_click', { coupon_name: coupon, click_area: area });
  else if (a.hash === '#quote-form') track('quote_button_click', { click_area: area });
});

// Correct hash-anchor scroll after full page load.
// The sticky header logo (128px) loads async; if it shifts the layout after
// the browser's initial hash scroll the target ends up out of view.
// Firing scrollIntoView on 'load' guarantees a stable layout.
window.addEventListener('load', function () {
  if (!location.hash) return;
  var el;
  try { el = document.querySelector(location.hash); } catch (e) { return; }
  if (el) el.scrollIntoView();
});

// Phone menu
(function () {
  var btn = document.querySelector('.menu-toggle');
  var nav = document.getElementById('site-nav');
  if (!btn || !nav) return;
  function setOpen(open) {
    nav.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
  }
  btn.addEventListener('click', function () { setOpen(!nav.classList.contains('open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('click', function (e) {
    if (!nav.contains(e.target) && !btn.contains(e.target)) setOpen(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('open')) { setOpen(false); btn.focus(); }
  });
})();

// Coupons: [label, last valid day]. Keep in sync with coupons/index.html.
var COUPONS = {
  "ev-charger": ["$100 off - EV charger installation", "2027-03-01"],
  "panel-upgrade": ["$150 off - Electrical panel upgrade", "2027-03-01"],
  "surge-protection": ["$50 off - Whole-home surge protection", "2027-03-01"],
  "generator": ["$75 off - Generator hookup", "2027-03-01"],
  "rewiring": ["$100 off - Old wiring upgrade", "2027-03-01"],
  "hot-tub-garage": ["$75 off - Hot tub or garage circuit", "2027-03-01"],
  "recessed-lighting": ["$75 off - Recessed lighting", "2027-03-01"],
  "outlets-switches": ["$50 off - Outlet and switch replacement", "2027-03-01"],
  "smoke-co-detectors": ["$100 off - Smoke and CO detectors", "2027-10-01"],
  "seniors-military-first-responders": ["$50 or 5% off - Seniors, military and first responders", ""],
  "new-homeowner": ["$100 off - New homeowner repairs", ""],
  "new-homeowner-inspection": ["Free - Electrical inspection after closing", ""]
};
var activeCoupon = '';
var activeCouponSlug = '';

function couponExpired(day) {
  // YYYY-MM-DD in Minnesota time, so an offer lasts through its final day.
  return !!day && new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' }) > day;
}

(function () {
  // Hide expired offers wherever they appear.
  document.querySelectorAll('[data-expires]').forEach(function (el) {
    if (couponExpired(el.getAttribute('data-expires'))) el.hidden = true;
  });

  // Quote form: show the coupon picked on the coupons page.
  var form = document.getElementById('quote-form');
  if (!form) return;
  var slug = new URLSearchParams(location.search).get('coupon') || '';
  var coupon = Object.prototype.hasOwnProperty.call(COUPONS, slug) ? COUPONS[slug] : null;
  if (!coupon || couponExpired(coupon[1])) return;
  activeCoupon = coupon[0];
  activeCouponSlug = slug;

  var note = document.createElement('p');
  note.className = 'coupon-note';
  var text = document.createElement('span');
  text.textContent = 'Coupon added: ' + coupon[0];
  var remove = document.createElement('button');
  remove.type = 'button';
  remove.textContent = 'Remove';
  remove.addEventListener('click', function () { activeCoupon = ''; activeCouponSlug = ''; note.remove(); });
  note.appendChild(text);
  note.appendChild(remove);
  form.querySelector('h2').insertAdjacentElement('afterend', note);
})();

// Quote form submission
var INTAKE_ENDPOINT = 'https://vzwecznvjwlzcaidzgmz.functions.supabase.co/customer-intake';
var COMPANY_ID = '11111111-1111-1111-1111-111111111111';

(function () {
  var form = document.getElementById('quote-form');
  if (!form) return;

  var submitBtn  = document.getElementById('submit-btn');
  var errorMsg   = document.getElementById('error-msg');
  var formView   = document.getElementById('form-view');
  var successView = document.getElementById('success-view');

  function showError(msg) { errorMsg.textContent = msg; errorMsg.style.display = 'block'; }
  function hideError()    { errorMsg.style.display = 'none'; }

  // First time the visitor fills anything in: shows how many start but don't send.
  form.addEventListener('input', function () {
    track('quote_form_start', { coupon_name: activeCouponSlug || 'none' });
  }, { once: true });

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    hideError();

    var data = new FormData(form);
    var name = (data.get('name') || '').trim();
    if (!name) { showError('Please enter your full name.'); return; }
    // Required whenever we have times to offer. If none are open (or they could not
    // load), the request still goes through and we text them times instead.
    var booking = document.getElementById('booking-section');
    var isEmergency = data.get('emergency') === 'yes';
    var askForTime = booking && booking.style.display === 'block';
    if (askForTime && !data.get('slotId')) {
      document.getElementById('slot-error').hidden = false;
      booking.scrollIntoView({ block: 'center' });
      var firstTime = booking.querySelector('.slot-btn');
      if (firstTime) firstTime.focus({ preventScroll: true });
      return;
    }
    if ((askForTime || isEmergency) && !/^1?\d{10}$/.test((data.get('phone') || '').replace(/\D/g, ''))) {
      showError('Please add a 10-digit phone number so we can ' + (isEmergency ? 'reach you.' : 'confirm your estimate appointment.'));
      form.querySelector('input[name="phone"]').focus();
      return;
    }

    var payload = {
      companyId:   COMPANY_ID,
      name:        name,
      email:       (data.get('email')   || '').trim() || undefined,
      phone:       (data.get('phone')   || '').trim() || undefined,
      street:      (data.get('address') || '').trim() || undefined,
      city:        (data.get('city')    || '').trim() || undefined,
      state:       (data.get('state')   || '').trim() || undefined,
      postalCode:  (data.get('zip')     || '').trim() || undefined,
      isEmergency: data.get('emergency') === 'yes',
      details:     ((activeCoupon ? 'Coupon: ' + activeCoupon + '\n\n' : '') +
                    (data.get('details') || '').trim()).trim() || undefined,
      referral:    (data.get('referral') || '').trim() || undefined,
      tech:        rememberedTech() || undefined,
      slotId:      (data.get('slotId')  || '').trim() || undefined,
      newsletter:  data.get('newsletter') === 'yes',
    };

    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting…';

    try {
      var res = await fetch(INTAKE_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      var json = await res.json().catch(function () { return {}; });

      if (!res.ok) {
        // The time may have gone while they were typing: show what's open now.
        if (res.status === 409) document.dispatchEvent(new Event('bne:slots-changed'));
        throw new Error(json.error || 'Server error (' + res.status + ')');
      }

      formView.style.display = 'none';
      successView.style.display = 'block';

      // Count a lead only once the request is accepted. No personal details are sent.
      track('generate_lead', {
        form_name: 'website_quote_form',
        lead_type: payload.isEmergency ? 'emergency' : 'standard',
        coupon_name: activeCouponSlug || 'none',
        booked_time: payload.slotId ? 'yes' : 'no'
      });
      trackMeta('Lead', { content_name: activeCouponSlug || 'website_quote_form' });

      // A picked time is held, but not final until we confirm it.
      if (payload.isEmergency) {
        document.getElementById('success-msg').textContent =
          'Thank you! We got your emergency request and will get ahold of you as soon as possible.';
      } else if (payload.slotId) {
        var picked = document.getElementById('slot-picked-time');
        document.getElementById('success-msg').textContent = 'Thank you! You requested ' +
          'an estimate appointment for ' + picked.textContent + '. We\u2019ll confirm shortly.';
      }
      successView.scrollIntoView({ block: 'center' });
    } catch (err) {
      track('quote_form_error');
      showError((err && err.message) || 'Something went wrong. Please try again.');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Send request';
    }
  });
})();

// #1 — Referral capture. This runs on EVERY page so a ?referral=... (or
// ?utm_source=...) that lands on the homepage is remembered and still applied
// when the visitor later reaches the contact form on another page. Without
// this, the param is lost as soon as they navigate away from the landing page.
var REFERRAL_KEY = 'bne_referral';
(function () {
  try {
    var p = new URLSearchParams(location.search);
    var ref = p.get('referral') || p.get('utm_source');
    if (ref) localStorage.setItem(REFERRAL_KEY, ref.slice(0, 120));
  } catch (e) { /* private mode / no storage — noop */ }
})();

// A tech's own link: ?tech=logan on any page. Remembered like the referral above,
// so it still counts if the visitor looks around before filling in the form.
var TECH_KEY = 'bne_tech';
var linkTech = (new URLSearchParams(location.search).get('tech') || '').trim().slice(0, 80);
if (linkTech) { try { localStorage.setItem(TECH_KEY, linkTech); } catch (e) { /* no storage */ } }
function rememberedTech() {
  if (linkTech) return linkTech;
  try { return localStorage.getItem(TECH_KEY) || ''; } catch (e) { return ''; }
}

// Estimate-slot picker.
var SLOTS_ENDPOINT = 'https://vzwecznvjwlzcaidzgmz.functions.supabase.co/list-estimate-slots';

(function () {
  var form = document.getElementById('quote-form');
  if (!form) return;

  // Fill the hidden referral field from the current URL, falling back to the
  // value remembered from an earlier page.
  try {
    var params = new URLSearchParams(location.search);
    var referral = params.get('referral') || params.get('utm_source') || '';
    if (!referral) { try { referral = localStorage.getItem(REFERRAL_KEY) || ''; } catch (e) { referral = ''; } }
    var referralField = document.getElementById('referral-field');
    if (referralField && referral) referralField.value = referral.slice(0, 120);
  } catch (e) { /* noop */ }

  // #2: estimate appointment time picker. Required, except for emergencies (they
  // need an immediate response) or when no times are open. The server holds the time when the form is sent.
  var section = document.getElementById('booking-section');
  var dayRow = document.getElementById('slot-days');
  var timeRow = document.getElementById('slot-times');
  var pickedNote = document.getElementById('slot-picked');
  var pickedTime = document.getElementById('slot-picked-time');
  var slotIdField = document.getElementById('slot-id-field');
  var phoneInput = form.querySelector('input[name="phone"]');
  var slotError = document.getElementById('slot-error');
  var emergencyBox = form.querySelector('input[name="emergency"]');
  if (!section || !dayRow || !timeRow || !slotIdField) return;

  var TZ = 'America/Chicago'; // visits are in Minnesota, wherever the visitor is
  var slots = [];
  var openDay = '';

  function fmt(iso, opts) {
    opts.timeZone = TZ;
    return new Date(iso).toLocaleString('en-US', opts);
  }
  function dayOf(slot) { return new Date(slot.startsAt).toLocaleDateString('en-CA', { timeZone: TZ }); }
  function timeRange(slot) {
    var t = { hour: 'numeric', minute: '2-digit' };
    return fmt(slot.startsAt, t) + ' \u2013 ' + fmt(slot.endsAt, t);
  }

  function pick(slot) {
    slotIdField.value = slot ? slot.id : '';
    slotError.hidden = true;
    pickedNote.hidden = !slot;
    if (slot) pickedTime.textContent = fmt(slot.startsAt, { weekday: 'long', month: 'short', day: 'numeric' }) + ', ' + timeRange(slot);
    render();
  }

  function button(className, pressed, onClick) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = className;
    b.setAttribute('aria-pressed', String(pressed));
    b.addEventListener('click', onClick);
    return b;
  }

  function render() {
    var days = [];
    slots.forEach(function (s) { if (days.indexOf(dayOf(s)) < 0) days.push(dayOf(s)); });
    if (days.indexOf(openDay) < 0) openDay = days[0] || '';

    var focusDay = dayRow.contains(document.activeElement);
    var focusTime = timeRow.contains(document.activeElement) && document.activeElement.dataset.id;
    dayRow.textContent = '';
    timeRow.textContent = '';
    days.forEach(function (day) {
      var first = slots.filter(function (s) { return dayOf(s) === day; })[0];
      var b = button('slot-day', day === openDay, function () { openDay = day; render(); });
      var weekday = document.createElement('span');
      weekday.textContent = fmt(first.startsAt, { weekday: 'short' });
      b.appendChild(weekday);
      b.appendChild(document.createTextNode(' ' + fmt(first.startsAt, { month: 'short', day: 'numeric' })));
      dayRow.appendChild(b);
      if (focusDay && day === openDay) b.focus({ preventScroll: true });
    });
    slots.forEach(function (s) {
      if (dayOf(s) !== openDay) return;
      var chosen = slotIdField.value === s.id;
      var b = button('slot-btn', chosen, function () { pick(s); });
      b.dataset.id = s.id;
      b.textContent = timeRange(s);
      timeRow.appendChild(b);
      if (focusTime === s.id) b.focus({ preventScroll: true });
    });
    var emergency = !!(emergencyBox && emergencyBox.checked);
    var offer = slots.length > 0 && !emergency;
    section.style.display = offer ? 'block' : 'none';
    phoneInput.required = offer || emergency; // we need a number to confirm or to call right away
  }

  function load() {
    return fetch(SLOTS_ENDPOINT + '?companyId=' + encodeURIComponent(COMPANY_ID))
      .then(function (r) { return r.ok ? r.json() : { slots: [] }; })
      .then(function (json) {
        slots = (json && json.slots) || [];
        // Keep their pick if it is still open.
        if (slotIdField.value && !slots.some(function (s) { return s.id === slotIdField.value; })) pick(null);
        else render();
      })
      .catch(function () { /* could not load times: never block the form */ });
  }

  if (emergencyBox) emergencyBox.addEventListener('change', function () { pick(null); });
  document.addEventListener('bne:slots-changed', load);
  load();
})();
