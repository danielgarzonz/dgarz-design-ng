import { $, $all, FOCUSABLE } from './utils.js';

export function wirePopover(trigger) {
  if (trigger.__dg) return; trigger.__dg = true;
  var id = trigger.getAttribute("data-dg-popover");
  var pop = id ? $(id) : trigger.nextElementSibling;
  if (!pop) return;
  pop.hidden = true;
  pop.__dgTrigger = trigger;
  trigger.setAttribute("aria-haspopup", "dialog");
  trigger.setAttribute("aria-expanded", "false");
  trigger.addEventListener("click", function (e) {
    e.stopPropagation();
    var willOpen = pop.hidden;
    closeAllPopovers();
    pop.hidden = !willOpen;
    trigger.setAttribute("aria-expanded", String(willOpen));
    if (willOpen) { var f = $all(FOCUSABLE, pop)[0]; if (f) f.focus({ preventScroll: true }); }
  });
  document.addEventListener("click", function () { pop.hidden = true; trigger.setAttribute("aria-expanded", "false"); });
  pop.addEventListener("click", function (e) { e.stopPropagation(); });
}

// Hides every open popover and resets its trigger. Returns the trigger of the
// last one it closed (null when none was open), so Escape can focus it.
export function closeAllPopovers() {
  var last = null;
  $all(".dg-popover").forEach(function (p) {
    var wasOpen = !p.hidden;
    p.hidden = true;
    if (p.__dgTrigger) {
      p.__dgTrigger.setAttribute("aria-expanded", "false");
      if (wasOpen) last = p.__dgTrigger;
    }
  });
  return last;
}
