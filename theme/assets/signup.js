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
    ondemand: { per: +root.dataset.ondemandPer, name: 'On Demand', cadence: 'one-time', months: 0 }
  };

  function plan() { var r = form.querySelector('input[name="plan"]:checked'); return r ? r.value : 'quarterly'; }
  function bins() { return parseInt(document.getElementById('bin-count').value, 10) || 2; }

  function priceFor(planKey, n) {
    var p = PRICES[planKey];
    if (planKey === 'ondemand') return p.per * Math.max(n, 2);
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
    if (current === 3) { refreshReview(); refreshSummary(); }
    if (current === 2) { trackLead(); } // reached payment → capture lead for abandoned-cart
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
    if (!el) { el = document.createElement('p'); el.id = 'signup-status'; var nav = steps[3].querySelector('.signup__nav'); nav.parentNode.insertBefore(el, nav); }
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
    cardElement.on('change', function (e) { cardComplete = e.complete; if (e.error) setStatus(e.error.message, 'error'); });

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
    return {
      plan: plan(), bins: bins(), payment_method_id: pmId,
      first_name: fd.get('first_name'), last_name: fd.get('last_name'),
      email: fd.get('email'), phone: fd.get('phone'), password: fd.get('password'),
      service_address: fd.get('service_address'), service_city: fd.get('service_city'), service_zip: fd.get('service_zip'),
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
    stripe.createPaymentMethod({
      type: 'card', card: cardElement,
      billing_details: { name: [fd.get('first_name'), fd.get('last_name')].filter(Boolean).join(' '), email: fd.get('email'), phone: fd.get('phone') }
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
