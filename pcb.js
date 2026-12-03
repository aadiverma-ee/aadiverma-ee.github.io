// Cover: draws a jumper wire from the name chip to each project part, and lights it with its part.
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var board = document.getElementById('board'), svg = document.getElementById('wires'), chip = document.getElementById('chip');
  if (!board || !svg || !chip) return;
  var mods = [].slice.call(document.querySelectorAll('.rmod')), thumbs = [].slice.call(document.querySelectorAll('.thumb'));
  var wires = mods.map(function (m) {
    var g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'wire'); g.style.setProperty('--w', m.style.getPropertyValue('--w'));
    ['shade', 'core', 'gloss', 'flow'].forEach(function (c) { var p = document.createElementNS(NS, 'path'); p.setAttribute('class', c); g.appendChild(p); });
    svg.appendChild(g);
    return g;
  });
  // each wire leaves the chip from one of its legs, through a crimped metal ferrule
  var defs = document.createElementNS(NS, 'defs');
  defs.innerHTML = '<linearGradient id="fer-v" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#8a8f95"/><stop offset=".35" stop-color="#f4f5f6"/><stop offset=".6" stop-color="#c5c9cf"/><stop offset="1" stop-color="#70757b"/></linearGradient>' +
                   '<linearGradient id="fer-h" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8a8f95"/><stop offset=".35" stop-color="#f4f5f6"/><stop offset=".6" stop-color="#c5c9cf"/><stop offset="1" stop-color="#70757b"/></linearGradient>';
  svg.insertBefore(defs, svg.firstChild);
  wires.forEach(function (g) {
    var f = document.createElementNS(NS, 'rect'); f.setAttribute('class', 'ferrule'); f.setAttribute('rx', 2); g.appendChild(f);
    var r = document.createElementNS(NS, 'rect'); r.setAttribute('class', 'ferrule-ring'); g.appendChild(r);
  });
  function set(el, o) { for (var k in o) el.setAttribute(k, o[k]); }
  function draw() {
    var b = board.getBoundingClientRect(), c = chip.getBoundingClientRect(), narrow = window.matchMedia('(max-width: 860px)').matches;
    svg.setAttribute('viewBox', '0 0 ' + b.width + ' ' + b.height);
    mods.forEach(function (m, i) {
      var t = m.querySelector('.cap').getBoundingClientRect(), g = wires[i];
      var ex = t.left - b.left + (t.width < 30 ? 10 : 16), ey = t.top - b.top + t.height / 2, d;   // the centre of the left-hand solder pad
      var fer = g.querySelector('.ferrule'), ring = g.querySelector('.ferrule-ring');
      if (narrow) {            // chip above: legs are 6px wide on a 12px pitch from 14px in (see pcb.css); the first four carry the wires
        var sx = c.left - b.left + 14 + 3 + i * 12, tip = c.bottom - b.top + 14, r = 14;
        d = 'M' + sx + ' ' + (tip + 4) + 'V' + (ey - r) + 'Q' + sx + ' ' + ey + ' ' + (sx + r) + ' ' + ey + 'H' + ex;
        set(fer, { x: sx - 4.5, y: tip - 1, width: 9, height: 13, fill: 'url(#fer-v)' });
        set(ring, { x: sx - 4.5, y: tip + 7, width: 9, height: 1.5 });
      } else {                 // chip on the left: legs are 9px tall on a 22px pitch from 22px down; each wire takes the leg nearest its fan-out point
        var want = c.height * (0.26 + 0.16 * i), k = Math.round((want - 26.5) / 22);
        var sy = c.top - b.top + 26.5 + 22 * k, tipx = c.right - b.left + 14, q = (ex - tipx) * 0.55;
        d = 'M' + (tipx + 4) + ' ' + sy + 'C' + (tipx + q) + ' ' + sy + ' ' + (ex - q) + ' ' + ey + ' ' + ex + ' ' + ey;
        set(fer, { x: tipx - 1, y: sy - 5.5, width: 15, height: 11, fill: 'url(#fer-h)' });
        set(ring, { x: tipx + 8, y: sy - 5.5, width: 1.5, height: 11 });
      }
      [].forEach.call(g.querySelectorAll('path'), function (p) { p.setAttribute('d', d); });
    });
  }
  // board traces: from each part's LED round the right-hand edge and up into the legs of that project's chip
  var traces = mods.map(function (m, i) {
    var g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'trace'); g.style.setProperty('--w', m.style.getPropertyValue('--w'));
    g.appendChild(document.createElementNS(NS, 'path')); svg.insertBefore(g, svg.firstChild.nextSibling);
    var th = thumbs[i];
    function on() { g.classList.add('on'); wires[i].classList.add('on'); m.classList.add('on'); if (th) th.classList.add('on'); }
    function off() { g.classList.remove('on'); wires[i].classList.remove('on'); m.classList.remove('on'); if (th) th.classList.remove('on'); }
    [m, th].forEach(function (el) { if (!el) return; el.addEventListener('mouseenter', on); el.addEventListener('mouseleave', off); el.addEventListener('focus', on); el.addEventListener('blur', off); });
    return g;
  });
  function route() {
    var b = board.getBoundingClientRect(), ok = thumbs.length === mods.length && window.innerWidth > 860;
    if (ok) { var top0 = thumbs[0].getBoundingClientRect().top; thumbs.forEach(function (t) { if (Math.abs(t.getBoundingClientRect().top - top0) > 2) ok = false; }); }   // only when the chips sit in one row
    board.classList.toggle('routed', ok);
    traces.forEach(function (g, i) {
      var p = g.firstChild; if (!ok) { p.setAttribute('d', ''); return; }
      var m = mods[i].getBoundingClientRect(), t = thumbs[i].getBoundingClientRect(), last = thumbs[thumbs.length - 1].getBoundingClientRect(), c = 9;
      var sx = m.right - b.left, sy = m.top - b.top + m.height / 2;
      var bx = Math.max(m.right, last.right + 12) - b.left + 16 + (mods.length - 1 - i) * 11;        // the first part takes the outside lane
      var by = t.bottom - b.top + 12 + 14 + (mods.length - 1 - i) * 11;                              // and the lowest channel
      var n = Math.round((t.width / 2 - 26) / 20), tx = t.left - b.left + 26 + n * 20;               // the leg nearest the chip's middle
      p.setAttribute('d', 'M' + sx + ' ' + sy + 'H' + (bx - c) + 'L' + bx + ' ' + (sy + c) + 'V' + (by - c) + 'L' + (bx - c) + ' ' + by + 'H' + (tx + c) + 'L' + tx + ' ' + (by - c) + 'V' + (t.bottom - b.top + 11));
    });
  }
  function drawAll() { route(); draw(); }
  drawAll(); drawAll();   // the second pass settles the layout shift from reserving the trace lane
  window.addEventListener('resize', drawAll);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawAll);
  if (window.ResizeObserver) new ResizeObserver(drawAll).observe(board);
  window.addEventListener('load', drawAll);
})();

// Project pages: light the side-menu pin for the section on screen.
(function () {
  var links = [].slice.call(document.querySelectorAll('.rail a'));
  if (!links.length || !('IntersectionObserver' in window)) return;
  var byId = {}, rail = document.querySelector('.rail');
  links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
  function light(id) {
    links.forEach(function (a) { a.removeAttribute('aria-current'); });
    var a = byId[id]; if (!a) return;
    a.setAttribute('aria-current', 'true');
    if (rail.scrollWidth > rail.clientWidth) rail.scrollTo({ left: a.offsetLeft - 12, behavior: 'smooth' });   // the phone strip keeps the lit pin in view
  }
  var seen = {};
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { seen[e.target.id] = e.isIntersecting; });
    for (var i = 0; i < links.length; i++) { var id = links[i].getAttribute('href').slice(1); if (seen[id]) { light(id); return; } }
  }, { rootMargin: '-25% 0px -60% 0px' });
  Object.keys(byId).forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
})();

// Looping clips: play only while on screen; with reduced motion, show controls instead of autoplay.
(function () {
  var vids = [].slice.call(document.querySelectorAll('.fig video:not([data-drive-video])'));
  if (!vids.length) return;
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  vids.forEach(function (v) {
    v.muted = true;
    if (still) { v.removeAttribute('autoplay'); v.pause(); v.controls = true; return; }
    if (!('IntersectionObserver' in window)) { v.controls = true; return; }
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () { v.controls = true; }); }
        else v.pause();
      });
    }, { rootMargin: '200px 0px' }).observe(v);
  });
})();

// Corn-run player: plays the recorded clip, shows the logged drum speeds in step with it,
// and lets the pad or the arrow keys replay one move. It never talks to the real rover.
(function () {
  var box = document.querySelector('[data-drive]'), dataEl = document.getElementById('corn-run');
  if (!box || !dataEl) return;
  var v = box.querySelector('video'), D;
  try { D = JSON.parse(dataEl.textContent); } catch (e) { return; }
  if (!v || !D || !D.seg) return;
  var tag = box.querySelector('[data-tag]'), outL = box.querySelector('[data-l]'), outR = box.querySelector('[data-r]'), hint = box.querySelector('[data-hint]');
  var btns = [].slice.call(box.querySelectorAll('[data-move]')), whole = box.querySelector('[data-whole]'), screen = box.querySelector('.drive__screen');
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var move = null, stopAt = 0, armed = false, held = still, raf = 0;
  var KEYS = { ArrowUp: 'fwd', ArrowDown: 'back', ArrowLeft: 'left', ArrowRight: 'right' };
  v.controls = false; v.muted = true;
  function segAt(t) { for (var i = 0; i < D.seg.length; i++) if (t >= D.seg[i].a && t < D.seg[i].b) return D.seg[i]; return null; }
  function paint() {
    var t = v.currentTime || 0, s = segAt(t), i = Math.max(0, Math.min(D.rpm.length - 1, Math.round(t / D.dt)));
    if (move && s && s.k !== move) s = null;      // while one move replays, never flash a neighbouring move's label
    if (tag) tag.textContent = s ? s.label : 'Stopped';
    box.setAttribute('data-state', s ? s.k : 'stop');
    if (outL) outL.textContent = D.rpm[i][0];
    if (outR) outR.textContent = D.rpm[i][1];
    btns.forEach(function (b) { b.classList.toggle('on', !!s && b.getAttribute('data-move') === s.k); });
  }
  function tick() {
    paint();
    if (move && v.currentTime >= stopAt) { v.pause(); try { v.currentTime = stopAt; } catch (e) {} return; }   // settle on the move's last frame
    if (!v.paused) raf = requestAnimationFrame(tick);
  }
  function go() { var p = v.play(); if (p && p.catch) p.catch(function () { v.controls = true; }); }
  function play(k) {
    var s = null; D.seg.forEach(function (x) { if (x.k === k) s = x; });
    if (!s) return;
    move = k; held = true; v.loop = false; stopAt = s.play[1];
    try { v.currentTime = s.play[0]; } catch (e) {}
    go();
  }
  function playAll(fromStart) { move = null; held = false; v.loop = true; if (fromStart) { try { v.currentTime = 0; } catch (e) {} } go(); }
  function arm(on) {
    armed = on; box.classList.toggle('armed', on);
    if (hint) hint.textContent = on ? 'Arrow keys replay each move. Esc lets go.' : 'Click here, then use the arrow keys.';
  }
  v.addEventListener('play', function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); });
  v.addEventListener('pause', paint); v.addEventListener('seeked', paint); v.addEventListener('loadedmetadata', paint);
  btns.forEach(function (b) { b.addEventListener('click', function () { play(b.getAttribute('data-move')); }); });
  if (whole) whole.addEventListener('click', function () { playAll(true); });
  if (screen) screen.addEventListener('click', function () { if (v.paused) { if (move) playAll(false); else { held = false; go(); } } else { held = true; v.pause(); } });
  box.addEventListener('pointerdown', function () { arm(true); });
  box.addEventListener('focusin', function () { arm(true); });
  document.addEventListener('pointerdown', function (e) { if (armed && !box.contains(e.target)) arm(false); });
  document.addEventListener('keydown', function (e) {
    if (!armed || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') { arm(false); if (document.activeElement && box.contains(document.activeElement)) document.activeElement.blur(); return; }
    var k = KEYS[e.key]; if (!k) return;
    e.preventDefault(); play(k);
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { if (!held) go(); }
        else { v.pause(); if (armed) arm(false); }
      });
    }, { threshold: 0.35 }).observe(box);
  } else v.controls = true;
  paint();
})();

// Product page: a statement whose words light up as it scrolls in, and the parts scene.
// Parts scene: a picture beside two short lists. Hovering a list item lights its marker. If the frames load,
// the picture comes apart as the page scrolls from the first list to the second; if not, two still pictures show the same thing.
(function () {
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var jobs = [], queued = false;
  function run() { queued = false; for (var i = 0; i < jobs.length; i++) jobs[i](); }
  function kick() { if (!queued) { queued = true; requestAnimationFrame(run); } }
  function watch(fn) { jobs.push(fn); if (jobs.length === 1) { addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick); } fn(); }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  var say = document.querySelector('[data-reveal]');
  if (say && !still) {
    var wds = [].slice.call(say.querySelectorAll('.wd')), lit = -1;
    say.classList.add('rv');
    watch(function () {
      var r = say.getBoundingClientRect(), vh = innerHeight;
      var n = Math.round(clamp((vh * 0.9 - r.top) / (vh * 0.45 + r.height * 0.5)) * wds.length);
      if (n === lit) return;
      lit = n;
      for (var i = 0; i < wds.length; i++) wds[i].classList.toggle('on', i < n);
    });
  }

  var root = document.querySelector('[data-parts]'), dataEl = document.getElementById('parts-data');
  if (!root || !dataEl) return;
  // hover, focus or tap a list item (or a marker) to light the pair
  function hot(k, on) { [].forEach.call(root.querySelectorAll('[data-k="' + k + '"]'), function (e) { e.classList.toggle('hot', on); }); }
  [].forEach.call(root.querySelectorAll('.plist [data-k]'), function (li) {
    var k = li.getAttribute('data-k');
    li.addEventListener('pointerenter', function () { hot(k, true); });
    li.addEventListener('pointerleave', function () { hot(k, false); });
    li.addEventListener('focus', function () { hot(k, true); });
    li.addEventListener('blur', function () { hot(k, false); });
  });

  if (still || !window.fetch) return;
  if (navigator.connection && navigator.connection.saveData) return;      // data-saver on: keep the still pictures, skip the frames
  var D; try { D = JSON.parse(dataEl.textContent); } catch (e) { return; }
  var stage = root.querySelector('.parts__stage'), listA = root.querySelector('.plist--a'), listB = root.querySelector('.plist--b');
  var dotsA = root.querySelector('.parts__stage .dots[data-set="a"]'), dotsB = root.querySelector('.parts__stage .dots[data-set="b"]');
  if (!stage || !listA || !listB || !dotsA || !dotsB) return;
  function below() { return root.getBoundingClientRect().top > innerHeight; }
  function load() {
    fetch(root.getAttribute('data-src')).then(function (r) { if (!r.ok) throw new Error('frames'); return r.text(); }).then(function (txt) {
      var lines = txt.split('\n');
      if (lines.length < D.n) return;
      var imgs = lines.slice(0, D.n).map(function (l) { var im = new Image(); im.decoding = 'async'; im.src = 'data:image/webp;base64,' + l; return im; });
      var go = function () {
        if (below()) { live(imgs); return; }
        // the visitor is already here: switching layout now would move the page under them, so wait until the scene is below the window again
        var later = function () { if (below()) { removeEventListener('scroll', later); live(imgs); } };
        addEventListener('scroll', later, { passive: true });
      };
      if (imgs[0].decode) imgs[0].decode().then(go, go); else imgs[0].onload = go;
    }).catch(function () {});
  }
  function live(imgs) {
    var cv = document.createElement('canvas'); cv.width = D.w; cv.height = D.h; cv.setAttribute('aria-hidden', 'true');
    stage.insertBefore(cv, dotsA);
    dotsB.hidden = false;
    root.classList.add('parts--live');
    var ctx = cv.getContext('2d'), cur = -1, last = D.n - 1;
    function place(ol, keys, f) {
      keys.forEach(function (k, i) {
        var tr = D.tracks[k], j = tr.length === D.split ? Math.min(f, D.split - 1) : Math.max(0, Math.min(f - D.split, tr.length - 1)), li = ol.children[i];
        li.style.left = tr[j][0] / 10 + '%'; li.style.top = tr[j][1] / 10 + '%';
      });
    }
    watch(function () {
      var ra = listA.getBoundingClientRect(), rb = listB.getBoundingClientRect();
      if (rb.bottom < -400 || ra.top > innerHeight + 400) return;
      // where the reader's eye is: the middle of the window beside the picture, lower down when the picture sits above the lists
      var side = stage.getBoundingClientRect().right < ra.left + 4, line = side ? innerHeight * 0.5 : innerHeight * 0.72;
      var ca = (ra.top + ra.bottom) / 2, cb = (rb.top + rb.bottom) / 2;
      var p = clamp((line - ca) / (cb - ca)), f = Math.round(p * last);
      if (f !== cur) { var im = imgs[f]; if (im && im.complete && im.naturalWidth) { ctx.drawImage(im, 0, 0, D.w, D.h); cur = f; } }
      var a = cur <= 2, b = cur >= last - 1;
      dotsA.classList.toggle('show', a); dotsB.classList.toggle('show', b);
      if (a) place(dotsA, D.a, cur);
      if (b) place(dotsB, D.b, cur);
      listA.classList.toggle('dim', !a && cur > 6); listB.classList.toggle('dim', !b);
    });
  }
  if (document.readyState === 'complete') setTimeout(load, 500); else addEventListener('load', function () { setTimeout(load, 500); });
})();
