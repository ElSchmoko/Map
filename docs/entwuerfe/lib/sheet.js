/* A bottom sheet that follows the finger and rests at snap points.
   var sheet = BX_SHEET(el, { snaps: function () { return [88, 380, 720]; },   visible heights in px, small to large
                              handles: [header], scroller: list,                drag by the header; pull down at the top of the list
                              start: 0, onSnap: function (i, px) {} });
   sheet.to(i, instant) · sheet.index · sheet.px · sheet.refresh() after a resize · sheet.off() / sheet.on() for the wide layout
   The element is laid out at the bottom (position:absolute; left:0; right:0; bottom:0); height and transform are set here.
   Buttons inside a handle stay clickable. Under prefers-reduced-motion it jumps. */
window.BX_SHEET = function (el, opt) {
  var i = opt.start || 0, on = false, H = 0, S = [], drag = null, calm = function () { return matchMedia('(prefers-reduced-motion:reduce)').matches; };
  var place = function (px, anim) { el.style.transition = anim && !calm() ? 'transform .32s cubic-bezier(.22,.8,.24,1)' : 'none'; el.style.transform = 'translate3d(0,' + (H - px) + 'px,0)'; };
  var api = {
    get index() { return i; }, get px() { return S[i] || 0; }, get active() { return on; },
    refresh: function () { if (!on) return; S = opt.snaps(); H = S[S.length - 1]; i = Math.min(i, S.length - 1); el.style.height = H + 'px'; place(S[i], false); },
    to: function (n, instant) { if (!on) return; n = Math.max(0, Math.min(S.length - 1, n)); var changed = n !== i; i = n; place(S[i], !instant); el.dataset.snap = i;
      if (opt.scroller && i < S.length - 1 && opt.resetScroll) opt.scroller.scrollTop = 0; if (changed && opt.onSnap) opt.onSnap(i, S[i]); },
    on: function () { if (on) return; on = true; api.refresh(); el.dataset.snap = i; },
    off: function () { on = false; el.style.height = el.style.transform = el.style.transition = ''; delete el.dataset.snap; }
  };
  function nearest(px, v) {                                    // v: px per ms, up is positive; a flick goes one step on
    if (Math.abs(v) > 0.45) { for (var k = v > 0 ? 0 : S.length - 1; k >= 0 && k < S.length; k += v > 0 ? 1 : -1) if (v > 0 ? S[k] > px - 40 : S[k] < px + 40) return k; return v > 0 ? S.length - 1 : 0; }
    return S.reduce(function (b, s, k) { return Math.abs(s - px) < Math.abs(S[b] - px) ? k : b; }, 0);
  }
  function begin(y, id) { drag = { y: y, id: id, px: S[i], cur: S[i], moved: false, trail: [[performance.now(), y]] }; }
  function move(y) {
    var d = drag.y - y; if (!drag.moved && Math.abs(d) < 6) return false; drag.moved = true;
    var px = drag.px + d, max = S[S.length - 1], min = S[0]; if (px > max) px = max; if (px < min) px = min - (min - px) * 0.25;
    drag.cur = px; place(px, false); drag.trail.push([performance.now(), y]); if (drag.trail.length > 6) drag.trail.shift(); return true;
  }
  function end() {
    var d = drag; drag = null; if (!d || !d.moved) return false; var a = d.trail[0], b = [performance.now(), d.trail[d.trail.length - 1][1]], v = (a[1] - b[1]) / Math.max(16, b[0] - a[0]);
    var n = nearest(d.cur, v), same = n === i; api.to(n); if (same) place(S[i], true);
    var stop = function (e) { e.stopPropagation(); e.preventDefault(); }; el.addEventListener('click', stop, { capture: true, once: true }); setTimeout(function () { el.removeEventListener('click', stop, true); }, 60); return true;
  }
  (opt.handles || []).forEach(function (h) {
    h.style.touchAction = 'none';
    h.addEventListener('pointerdown', function (e) { if (!on || drag || (e.button && e.pointerType === 'mouse')) return; if (e.target.closest && e.target.closest('input,select,textarea,[data-nodrag]')) return; begin(e.clientY, e.pointerId);
      var mv = function (x) { if (drag && x.pointerId === drag.id) move(x.clientY); }, up = function (x) { if (drag && x.pointerId !== drag.id) return; window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); end(); };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); });
  });
  if (opt.scroller) {                                          // the list scrolls only when the sheet is fully open; before that the same swipe moves the sheet
    var s = opt.scroller, y0 = 0;
    s.addEventListener('touchstart', function (e) { if (on && e.touches.length === 1) { y0 = e.touches[0].clientY; } }, { passive: true });
    s.addEventListener('touchmove', function (e) { if (!on || e.touches.length !== 1) return; var y = e.touches[0].clientY;
      if (!drag) { var dy = y - y0; if (Math.abs(dy) < 4) return; if (i === S.length - 1 ? dy > 0 && s.scrollTop <= 0 : dy < 0 || s.scrollTop <= 0) begin(y0, 'touch'); else return; }
      if (e.cancelable) e.preventDefault(); move(y); }, { passive: false });
    var fin = function () { if (drag && drag.id === 'touch') end(); }; s.addEventListener('touchend', fin); s.addEventListener('touchcancel', fin);
  }
  return api;
};
