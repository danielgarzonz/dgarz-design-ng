import { $all } from './utils.js';

// Percentage shown by a bar: its inline width in %, else aria-valuenow or
// data-value written on the track, else its measured share of the track.
function percentOf(bar, wrap) {
  var w = bar.style.width;
  if (/%$/.test(w)) return parseFloat(w) || 0;
  var given = wrap && (wrap.getAttribute('data-value') || wrap.getAttribute('aria-valuenow'));
  if (given != null && given !== '' && !isNaN(+given)) return +given;
  if (wrap && wrap.clientWidth && bar.offsetWidth) return Math.round(bar.offsetWidth / wrap.clientWidth * 100);
  return parseFloat(w) || 0;
}

export function wireProgressBars(ctx) {
  // A second init() must not replay bars that were already wired.
  var bars = $all(".dg-progress-bar", ctx).filter(function (bar) {
    if (bar.__dgProgress) return false;
    bar.__dgProgress = true;
    return true;
  });
  if (!bars.length) return;
  bars.forEach(function (bar) {
    var w = bar.style.width;
    var wrap = bar.closest('.dg-progress');
    var pct = percentOf(bar, wrap);
    if (wrap && !wrap.hasAttribute('role')) {
      wrap.setAttribute('role', 'progressbar');
      wrap.setAttribute('aria-valuemin', '0');
      wrap.setAttribute('aria-valuemax', '100');
      wrap.setAttribute('aria-valuenow', String(pct));
    }
    if (!window.IntersectionObserver || !w || w === "0" || w === "0%") return;
    bar._pgTarget = w;
    bar.style.transition = "none";
    bar.style.width = "0";
  });
  if (!window.IntersectionObserver) return;
  var obs = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var bar = entry.target;
      if (!bar._pgTarget) return;
      requestAnimationFrame(function () { bar.style.transition = ""; bar.style.width = bar._pgTarget; });
      obs.unobserve(bar);
    });
  }, { threshold: 0.4 });
  bars.forEach(function (bar) { if (bar._pgTarget) obs.observe(bar); });
}
