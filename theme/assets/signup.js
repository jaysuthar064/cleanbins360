/* Clean Bins 360 — signup flow (frontend; Stripe payment wires in later) */
(function () {
  'use strict';
  var root = document.querySelector('[data-signup]');
  if (!root) return;

  var form = document.getElementById('signup-form');
  var steps = Array.prototype.slice.call(root.querySelectorAll('.signup__step'));
  var pSteps = Array.prototype.slice.call(root.querySelectorAll('.signup__progress-step'));
  var current = 0;

  // ---- Config from data attributes ----
  var ZIPS = (root.dataset.zips || '').split(',').map(function (z) { return z.trim(); });
  var PRICES = {
    monthly: { base: +root.dataset.monthlyBase, add: +root.dataset.additional, name: 'Monthly Cleaning', cadence: 'monthly', months: 1 },
    quarterly: { base: +root.dataset.quarterlyBase, add: +root.dataset.additional, name: 'Quarterly Cleaning', cadence: 'quarterly', months: 3 },
    ondemand: { base: +root.dataset.ondemandBase, add: +root.dataset.ondemandAdditional, name: 'On Demand', cadence: 'one-time', months: 0 }
  };

  function plan() { var r = form.querySelector('input[name="plan"]:checked'); return r ? r.value : 'quarterly'; }
  function bins() { return parseInt(document.getElementById('bin-count').value, 10) || 2; }

  function priceFor(planKey, n) {
    var p = PRICES[planKey];
    if (planKey === 'ondemand') return p.base + Math.max(0, Math.max(n, 2) - 2) * p.add; // first 2 bins flat, then per-bin
    return n <= 2 ? p.base : p.base + (n - 2) * p.add;
  }

  // ---- Live price on the plan cards (shown for current bin count) ----
  function refreshPlanPrices() {
    var n = bins();
    root.querySelectorAll('[data-plan-price]').forEach(function (el) {
      el.textContent = '$' + priceFor(el.getAttribute('data-plan-price'), n);
    });
  }

  // ---- Summary + billing explanation ----
  function monthName(d) { return ['January','February','March','April','May','June','July','August','September','October','November','December'][d.getMonth()]; }

  function refreshSummary() {
    var pk = plan(), n = bins(), price = priceFor(pk, n);
    root.querySelector('[data-sum-plan]').textContent = PRICES[pk].name;
    root.querySelector('[data-sum-bins]').textContent = n;
    root.querySelector('[data-sum-price]').textContent = '$' + price;

    var note = '', explain = '';
    var today = new Date();
    if (pk === 'ondemand') {
      note = 'One-time service — no recurring billing.';
      explain = 'You’ll be charged $' + price + ' today for a one-time On Demand cleaning of ' + n + ' bin' + (n > 1 ? 's' : '') + '. There is no recurring charge.';
    } else {
      var next = new Date(today.getFullYear(), today.getMonth() + PRICES[pk].months, 1);
      var label = monthName(next) + ' ' + next.getFullYear();
      note = 'Renews ' + PRICES[pk].cadence + '. Future charges on the 1st of the service month.';
      explain = 'You’ll be charged $' + price + ' today for your first service. Your next ' + PRICES[pk].cadence + ' service falls in ' + label + ', and that service will be billed on ' + monthName(next) + ' 1st, ' + next.getFullYear() + '. All future charges occur on the 1st of the month your service takes place.';
    }
    root.querySelector('[data-sum-note]').textContent = note;
    var ex = root.querySelector('[data-billing-explain]'); if (ex) ex.textContent = explain;
  }

  // ---- Review block (step 4) ----
  function refreshReview() {
    var fd = new FormData(form);
    var pk = plan(), n = bins();
    var rows = [
      ['Plan', PRICES[pk].name],
      ['Bins', n],
      ['Name', (fd.get('first_name') || '') + ' ' + (fd.get('last_name') || '')],
      ['Email', fd.get('email') || ''],
      ['Phone', fd.get('phone') || ''],
      ['Service address', [fd.get('service_address'), fd.get('service_city'), fd.get('service_zip')].filter(Boolean).join(', ')],
      ['Trash day', fd.get('trash_day') || ''],
      ['Emptied by', fd.get('emptied_by') || ''],
      ['Today’s charge', '$' + priceFor(pk, n)]
    ];
    var el = root.querySelector('[data-review]');
    if (el) el.innerHTML = rows.map(function (r) {
      return '<div class="summary-row"><span>' + r[0] + '</span><strong>' + (r[1] || '—') + '</strong></div>';
    }).join('');
  }

  // ---- Service-area ZIP check (dropdown of in-area ZIPs) ----
  var zipInput = document.getElementById('service-zip');
  var zipMsg = root.querySelector('[data-zip-msg]');
  if (zipInput) {
    zipInput.addEventListener('change', function () {
      var v = zipInput.value;
      if (!v) { zipMsg.textContent = ''; zipMsg.className = 'zip-msg'; return; }
      if (v === 'other') {
        zipMsg.textContent = 'Sorry, that’s outside our current service area. Call 818-925-BINS — we’re always expanding!';
        zipMsg.className = 'zip-msg zip-msg--warn';
      } else {
        zipMsg.textContent = '✓ Great — we service your area!';
        zipMsg.className = 'zip-msg zip-msg--ok';
      }
    });
  }

  // ---- Billing address toggle ----
  var billingSame = document.getElementById('billing-same');
  var billingBlock = document.getElementById('billing-address');
  if (billingSame && billingBlock) {
    billingSame.addEventListener('change', function () { billingBlock.hidden = billingSame.checked; });
  }

  // ---- Abandoned-cart: capture the lead as soon as we have an email ----
  // (Details + Payment are one step now, so we no longer wait for a step change.)
  var emailField = form.querySelector('input[name="email"]');
  if (emailField) emailField.addEventListener('blur', function () { if (emailField.value) trackLead(); });

  // ---- Google Places (New API) address autocomplete — custom dropdown, optional ----
  var placesReady = false;
  function wirePlacesAutocomplete() {
    if (placesReady) return;
    var P = window.google && google.maps && google.maps.places;
    if (!(P && P.AutocompleteSuggestion && P.AutocompleteSessionToken)) return;
    var street = document.getElementById('service-address');
    var box = document.getElementById('addr-suggestions');
    if (!street || !box) return;
    placesReady = true;

    var token = new P.AutocompleteSessionToken();
    var items = [], activeIdx = -1, timer = null;
    var cityInput = form.querySelector('input[name="service_city"]');

    function close() { box.hidden = true; box.innerHTML = ''; items = []; activeIdx = -1; }

    function fillFrom(place) {
      var comps = place.addressComponents || [];
      function comp(type) {
        for (var k = 0; k < comps.length; k++) { if (comps[k].types.indexOf(type) > -1) return comps[k]; }
        return null;
      }
      var num = comp('street_number'), route = comp('route');
      var city = comp('locality') || comp('sublocality') || comp('postal_town');
      var zip = comp('postal_code');
      if (route) street.value = (num ? num.longText + ' ' : '') + route.longText;
      if (cityInput && city) cityInput.value = city.longText;
      if (zip && zipInput) {
        var z = zip.longText;
        zipInput.value = ZIPS.indexOf(z) > -1 ? z : 'other';
        zipInput.dispatchEvent(new Event('change')); // run our service-area check
      }
    }

    function choose(i) {
      var s = items[i]; if (!s || !s.placePrediction) return;
      var place = s.placePrediction.toPlace();
      place.fetchFields({ fields: ['addressComponents'] }).then(function () {
        fillFrom(place);
        token = new P.AutocompleteSessionToken(); // start a fresh billing session after a pick
        close();
      }).catch(function () { close(); });
    }

    function render(suggestions) {
      items = suggestions || [];
      activeIdx = -1;
      if (!items.length) { close(); return; }
      box.innerHTML = '';
      items.forEach(function (s, i) {
        if (!s.placePrediction) return;
        var el = document.createElement('div');
        el.className = 'addr-suggestions__item';
        el.setAttribute('role', 'option');
        el.textContent = s.placePrediction.text ? s.placePrediction.text.toString() : '';
        el.addEventListener('mousedown', function (e) { e.preventDefault(); choose(i); });
        box.appendChild(el);
      });
      box.hidden = false;
    }

    function fetchSuggest(input) {
      P.AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: input, sessionToken: token, includedRegionCodes: ['us']
      }).then(function (res) { render(res.suggestions); }).catch(function () { close(); });
    }

    street.addEventListener('input', function () {
      var v = street.value.trim();
      if (timer) clearTimeout(timer);
      if (v.length < 3) { close(); return; }
      timer = setTimeout(function () { fetchSuggest(v); }, 220);
    });
    street.addEventListener('keydown', function (e) {
      if (box.hidden) return;
      var n = box.querySelectorAll('.addr-suggestions__item');
      if (e.key === 'ArrowDown') { e.preventDefault(); activeIdx = Math.min(n.length - 1, activeIdx + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); activeIdx = Math.max(0, activeIdx - 1); }
      else if (e.key === 'Enter') { if (activeIdx > -1) { e.preventDefault(); choose(activeIdx); } return; }
      else if (e.key === 'Escape') { close(); return; }
      n.forEach(function (el, idx) { el.classList.toggle('is-active', idx === activeIdx); });
    });
    document.addEventListener('click', function (e) { if (e.target !== street && !box.contains(e.target)) close(); });
  }
  window.cbInitPlaces = wirePlacesAutocomplete;           // Google Maps script calls this when ready
  wirePlacesAutocomplete();                               // in case the library loaded first

  // ---- Bin counter ----
  root.querySelectorAll('[data-bins]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var input = document.getElementById('bin-count');
      var min = plan() === 'ondemand' ? 2 : 1;
      var v = (parseInt(input.value, 10) || 2) + parseInt(btn.getAttribute('data-bins'), 10);
      input.value = Math.max(min, Math.min(8, v));
      refreshPlanPrices(); refreshSummary();
    });
  });
  form.querySelectorAll('input[name="plan"]').forEach(function (r) {
    r.addEventListener('change', function () {
      var input = document.getElementById('bin-count');
      if (plan() === 'ondemand' && (parseInt(input.value, 10) || 2) < 2) input.value = 2;
      refreshPlanPrices(); refreshSummary();
    });
  });

  // ---- Step navigation ----
  var done = false;
  function show(i) {
    if (done || !steps[current]) return;
    steps[current].classList.remove('is-active');
    current = Math.max(0, Math.min(steps.length - 1, i));
    steps[current].classList.add('is-active');
    pSteps.forEach(function (p, idx) { p.classList.toggle('is-active', idx <= current); });
    if (current === 2) { refreshReview(); refreshSummary(); } // review is now the last step
    window.scrollTo({ top: root.offsetTop - 80, behavior: 'smooth' });
  }
  function validateStep(i) {
    var req = steps[i].querySelectorAll('[required]');
    for (var k = 0; k < req.length; k++) {
      if (!req[k].checkValidity()) { req[k].reportValidity(); return false; }
    }
    return true;
  }
  // Each "Continue" pushes a history entry, so the BROWSER Back button (and the in-form Back)
  // returns to the previous step instead of leaving the page to the homepage.
  root.querySelectorAll('[data-next]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!validateStep(current)) return;
      // Leaving the combined Details+Payment step (index 1): require a complete card first.
      if (current === 1 && stripe && cardElement && !cardComplete) {
        var ce = document.getElementById('card-step-error');
        if (ce) { ce.textContent = 'Please enter your card details to continue.'; ce.style.display = 'block'; }
        return;
      }
      var n = Math.min(steps.length - 1, current + 1);
      show(n);
      history.pushState({ cbStep: n }, '', '#step-' + (n + 1));
    });
  });
  root.querySelectorAll('[data-prev]').forEach(function (b) {
    b.addEventListener('click', function () { history.back(); }); // same as browser Back → previous step
  });
  window.addEventListener('popstate', function (e) {
    var s = (e.state && typeof e.state.cbStep === 'number') ? e.state.cbStep : 0;
    show(s);
  });
  history.replaceState({ cbStep: 0 }, '', location.pathname + location.search);

  // ---- Stripe setup ----
  var PK = root.dataset.pk || '';
  var BACKEND = (root.dataset.backend || '').replace(/\/$/, '');
  var stripe, cardElement, paymentRequest, cardComplete = false;

  function setStatus(msg, kind) {
    var el = document.getElementById('signup-status');
    if (!el) { el = document.createElement('p'); el.id = 'signup-status'; var nav = steps[2].querySelector('.signup__nav'); nav.parentNode.insertBefore(el, nav); }
    el.className = kind === 'error' ? 'form-error' : 'form-success';
    el.textContent = msg;
  }

  // ---- Abandoned-cart lead capture (fires when user reaches the payment step) ----
  var leadTracked = false;
  function trackLead() {
    if (!BACKEND || leadTracked) return;
    var fd = new FormData(form);
    var email = fd.get('email');
    if (!email) return;
    leadTracked = true;
    fetch(BACKEND + '/api/track-lead', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, first_name: fd.get('first_name'), plan: plan(), bins: bins() })
    }).catch(function () { leadTracked = false; });
  }

  if (PK && window.Stripe) {
    stripe = Stripe(PK);
    var elements = stripe.elements({ fonts: [{ cssSrc: 'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500&display=swap' }] });
    var style = { base: { fontFamily: 'Poppins, sans-serif', fontSize: '16px', color: '#1a1a1a', '::placeholder': { color: '#9aa3b2' } } };
    cardElement = elements.create('card', { style: style });
    var mount = document.getElementById('card-element');
    if (mount) { mount.innerHTML = ''; cardElement.mount('#card-element'); }
    cardElement.on('change', function (e) {
      cardComplete = e.complete;
      var ce = document.getElementById('card-step-error');
      if (ce) {
        if (e.error) { ce.textContent = e.error.message; ce.style.display = 'block'; }
        else { ce.style.display = 'none'; }
      }
    });

    // Apple Pay / Google Pay
    paymentRequest = stripe.paymentRequest({
      country: 'US', currency: 'usd',
      total: { label: 'Clean Bins 360 — first service', amount: priceFor(plan(), bins()) * 100 },
      requestPayerName: true, requestPayerEmail: true
    });
    var prEl = elements.create('paymentRequestButton', { paymentRequest: paymentRequest });
    paymentRequest.canMakePayment().then(function (result) {
      if (result) { prEl.mount('#payment-request-button'); }
      else { var c = document.getElementById('payment-request-button'); if (c) c.style.display = 'none'; }
    });
    paymentRequest.on('paymentmethod', function (ev) {
      submitToBackend(ev.paymentMethod.id, ev);
    });
  }

  function gatherData(pmId) {
    var fd = new FormData(form);
    var bsame = document.getElementById('billing-same');
    return {
      plan: plan(), bins: bins(), payment_method_id: pmId,
      first_name: fd.get('first_name'), last_name: fd.get('last_name'),
      email: fd.get('email'), phone: fd.get('phone'), password: fd.get('password'),
      service_address: fd.get('service_address'), service_city: fd.get('service_city'), service_zip: fd.get('service_zip'),
      billing_same: !bsame || bsame.checked,
      billing_address: fd.get('billing_address') || '', billing_city: fd.get('billing_city') || '', billing_zip: fd.get('billing_zip') || '',
      trash_day: fd.get('trash_day'), emptied_by: fd.get('emptied_by'), how_heard: fd.get('how_heard'),
      gate_code: fd.get('gate_code'), instructions: fd.get('instructions'), promo_code: fd.get('promo_code')
    };
  }

  function showSuccess(data) {
    done = true;
    var box = root.querySelector('.signup__form');
    box.innerHTML = '<div class="signup__done"><h2>You’re all set! 🎉</h2>' +
      '<p>Thanks for signing up with Clean Bins 360. A confirmation is on its way to your email, and we’ll schedule your first service shortly.</p>' +
      '<a class="btn btn--primary" href="/">Back to Home</a></div>';
    window.scrollTo({ top: root.offsetTop - 80, behavior: 'smooth' });
  }

  function submitToBackend(pmId, prEvent) {
    if (!BACKEND) { setStatus('Payment backend not configured yet (add the Vercel URL in theme settings).', 'error'); if (prEvent) prEvent.complete('fail'); return; }
    var btn = document.getElementById('signup-submit');
    if (btn) { btn.disabled = true; btn.textContent = 'Processing…'; }
    setStatus('Processing your payment…', 'ok');

    fetch(BACKEND + '/api/create-subscription', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(gatherData(pmId))
    }).then(function (r) { return r.json(); }).then(function (data) {
      if (data.error) { if (prEvent) prEvent.complete('fail'); setStatus(data.error, 'error'); if (btn) { btn.disabled = false; btn.innerHTML = 'Complete Sign Up <span class="arrow">&rarr;</span>'; } return; }
      if (prEvent) prEvent.complete('success');
      if (data.requiresAction && data.clientSecret) {
        stripe.confirmCardPayment(data.clientSecret).then(function (res) {
          if (res.error) { setStatus(res.error.message, 'error'); if (btn) { btn.disabled = false; btn.innerHTML = 'Complete Sign Up <span class="arrow">&rarr;</span>'; } }
          else { showSuccess(data); }
        });
        return;
      }
      showSuccess(data);
    }).catch(function () {
      if (prEvent) prEvent.complete('fail');
      setStatus('Network error — please try again.', 'error');
      if (btn) { btn.disabled = false; btn.innerHTML = 'Complete Sign Up <span class="arrow">&rarr;</span>'; }
    });
  }

  // ---- Submit ----
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var agree = document.getElementById('agree');
    if (agree && !agree.checked) { agree.reportValidity(); return; }
    if (!stripe || !cardElement) { setStatus('Payment is not configured yet. Add your Stripe key + backend URL in theme settings.', 'error'); return; }
    if (!cardComplete) { setStatus('Please enter your card details.', 'error'); return; }
    var fd = new FormData(form);
    setStatus('Securing your card…', 'ok');
    var bsame = document.getElementById('billing-same');
    var bAddr = (!bsame || bsame.checked)
      ? { line1: fd.get('service_address') || '', city: fd.get('service_city') || '', postal_code: fd.get('service_zip') || '', country: 'US' }
      : { line1: fd.get('billing_address') || '', city: fd.get('billing_city') || '', postal_code: fd.get('billing_zip') || '', country: 'US' };
    stripe.createPaymentMethod({
      type: 'card', card: cardElement,
      billing_details: { name: [fd.get('first_name'), fd.get('last_name')].filter(Boolean).join(' '), email: fd.get('email'), phone: fd.get('phone'), address: bAddr }
    }).then(function (res) {
      if (res.error) { setStatus(res.error.message, 'error'); return; }
      submitToBackend(res.paymentMethod.id, null);
    });
  });

  // keep Apple/Google Pay total in sync
  var _origSummary = refreshSummary;
  refreshSummary = function () { _origSummary(); if (paymentRequest) { try { paymentRequest.update({ total: { label: 'Clean Bins 360 — first service', amount: priceFor(plan(), bins()) * 100 } }); } catch (e) {} } };

  // init
  refreshPlanPrices();
  refreshSummary();
})();
