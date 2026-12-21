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

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    hideError();

    var data = new FormData(form);
    var name = (data.get('name') || '').trim();
    if (!name) { showError('Please enter your full name.'); return; }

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
      details:     (data.get('details') || '').trim() || undefined,
      referral:    (data.get('referral') || '').trim() || undefined,
      slotId:      (data.get('slotId')  || '').trim() || undefined,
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
        throw new Error(json.error || 'Server error (' + res.status + ')');
      }

      formView.style.display = 'none';
      successView.style.display = 'block';
      // If they reserved a time, set expectations that it's pending confirmation.
      if (payload.slotId) {
        var successMsg = document.getElementById('success-msg');
        if (successMsg) {
          successMsg.textContent =
            'Thank you — your estimate time is reserved and pending our confirmation. We will reach out shortly to finalize it.';
        }
      }
    } catch (err) {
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

  // #2 — estimate-slot picker. Fetch open slots; let the visitor tentatively
  // reserve one. Hidden for emergencies (they need an immediate response).
  var bookingSection = document.getElementById('booking-section');
  var slotList = document.getElementById('slot-list');
  var slotIdField = document.getElementById('slot-id-field');
  var emergencyBox = form.querySelector('input[name="emergency"]');
  if (!bookingSection || !slotList || !slotIdField) return;

  var selectedBtn = null;

  function clearSelection() {
    selectedBtn = null;
    slotIdField.value = '';
    slotList.querySelectorAll('.slot-btn').forEach(function (b) { b.classList.remove('selected'); });
  }

  function fmtDayLabel(d) {
    return d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  }
  function fmtTime(d) {
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }

  function renderSlots(slots) {
    slotList.innerHTML = '';
    if (!slots.length) { bookingSection.style.display = 'none'; return; }

    // Group by day.
    var byDay = {};
    slots.forEach(function (s) {
      var start = new Date(s.startsAt);
      var key = start.toISOString().slice(0, 10);
      (byDay[key] = byDay[key] || []).push(s);
    });

    Object.keys(byDay).sort().forEach(function (key) {
      var group = document.createElement('div');
      group.className = 'slot-day';
      var heading = document.createElement('p');
      heading.className = 'slot-day-label';
      heading.textContent = fmtDayLabel(new Date(byDay[key][0].startsAt));
      group.appendChild(heading);

      var row = document.createElement('div');
      row.className = 'slot-day-times';
      byDay[key].forEach(function (s) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'slot-btn';
        btn.textContent = fmtTime(new Date(s.startsAt));
        btn.addEventListener('click', function () {
          if (selectedBtn === btn) { clearSelection(); return; }
          slotList.querySelectorAll('.slot-btn').forEach(function (b) { b.classList.remove('selected'); });
          btn.classList.add('selected');
          selectedBtn = btn;
          slotIdField.value = s.id;
        });
        row.appendChild(btn);
      });
      group.appendChild(row);
      slotList.appendChild(group);
    });

    // Respect the emergency toggle's current state.
    syncEmergency();
  }

  function syncEmergency() {
    var isEmergency = emergencyBox && emergencyBox.checked;
    if (isEmergency) {
      bookingSection.style.display = 'none';
      clearSelection();
    } else if (slotList.children.length) {
      bookingSection.style.display = 'block';
    }
  }

  if (emergencyBox) emergencyBox.addEventListener('change', syncEmergency);

  fetch(SLOTS_ENDPOINT + '?companyId=' + encodeURIComponent(COMPANY_ID))
    .then(function (r) { return r.ok ? r.json() : { slots: [] }; })
    .then(function (json) { renderSlots((json && json.slots) || []); })
    .catch(function () { /* availability is optional — never block the form */ });
})();
