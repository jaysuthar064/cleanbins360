/* Clean Bins 360 — theme.js */
(function () {
  'use strict';

  // ---- Carousels (services, reviews, generic) ----
  function step(track) { return Math.max(track.clientWidth * 0.8, 240); }
  document.querySelectorAll('[data-carousel]').forEach(function (c) {
    var track = c.querySelector('.carousel__track');
    if (!track) return;
    var prev = c.querySelector('.carousel__btn--prev');
    var next = c.querySelector('.carousel__btn--next');
    if (prev) prev.addEventListener('click', function () { track.scrollBy({ left: -step(track), behavior: 'smooth' }); });
    if (next) next.addEventListener('click', function () { track.scrollBy({ left: step(track), behavior: 'smooth' }); });
  });

  // ---- Hero auto-rotate ----
  document.querySelectorAll('[data-hero]').forEach(function (h) {
    var track = h.querySelector('.carousel__track');
    var slides = h.querySelectorAll('.carousel__slide');
    if (!track || slides.length < 2) return;
    var i = 0;
    var timer = setInterval(rotate, 6000);
    function rotate() {
      i = (i + 1) % slides.length;
      track.scrollTo({ left: slides[i].offsetLeft - track.offsetLeft, behavior: 'smooth' });
    }
    h.addEventListener('mouseenter', function () { clearInterval(timer); });
    h.addEventListener('mouseleave', function () { timer = setInterval(rotate, 6000); });
  });

  // ---- Mobile nav toggle ----
  var navToggle = document.querySelector('.nav-toggle');
  if (navToggle) {
    navToggle.addEventListener('click', function () {
      var nav = document.querySelector('.site-nav');
      if (nav) nav.classList.toggle('is-open');
    });
  }
})();
