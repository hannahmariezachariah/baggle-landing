// Baggle coming-soon page: the shop film plays as you scroll (16 Nov 2026).
//
// The video is stored as its 243 still frames and drawn on a canvas, which
// scrolls far more smoothly than seeking a video:
//   film/x/  2560x1440 (the full 2K film) for large and high-resolution screens
//   film/l/  1920x1080 for smaller screens; phones load every other frame
//   film/p/  720x1080, the middle of the picture, for phones held upright
//            (13 Dec: a third of the download and much lighter to draw, as an
//            upright phone only ever shows the middle of the frame)
// The picture glides towards wherever you have scrolled to instead of jumping,
// so the movement stays smooth even with a mouse wheel.
// When the film reaches its last frame, the sign-up box and the phone fade in
// either side of the bag.
//
// Without JavaScript, or for people who have asked their device for reduced
// motion, none of this runs: the page shows the last frame as a still with the
// sign-up box already in place.
(function () {
  "use strict";
  var FRAMES = 243;
  var FILM_END = 0.82;     // the film finishes at 82% of the scroll...
  var REVEAL_LEN = 0.1;    // ...then the sign-up fades in over the next 10%
  var EASE = 0.14;         // how quickly the picture catches up with the scroll (0-1)

  // Upright phones (13 Dec): a phone only fits the middle of the film, so at
  // the end the camera eases back until the whole bag fits across the screen,
  // and sits it just above the sign-up. The wall and the table are carried on
  // above and below it (by stretching the picture's top and bottom edge), so
  // the screen stays filled with the scene: no bands of colour.
  var BAG_BOTTOM = 880 / 1080;   // where the bag's base is in the last frame
  var END_VIEW = 880;            // how much of the 1920-wide last frame fits across at the end
  var reveal = 0, endImg = null;

  var root = document.documentElement;
  var section = document.getElementById("scrolly");
  var stage = document.getElementById("stage");
  var canvas = document.getElementById("film");
  var final = document.getElementById("final");
  var cue = document.getElementById("cue");
  if (!section || !stage || !canvas || !final) return;

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ctx = canvas.getContext && canvas.getContext("2d", { alpha: false });
  if (reduce || !ctx) return;

  root.classList.add("scrub");
  document.body.classList.remove("no-film");
  final.classList.remove("on");

  // Pick the frame size: the 2K frames when the screen really needs them.
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var phone = window.matchMedia("(pointer: coarse)").matches && Math.min(window.innerWidth, window.innerHeight) < 820;
  function pickDir() {
    var w = window.innerWidth, h = window.innerHeight;
    // the film's own box (on upright phones it is the full screen height)
    var bw = canvas.clientWidth || w, bh = canvas.clientHeight || h;
    if (phone && h > w && bw / bh <= 0.66) return "film/p/";   // upright phone
    var needW = Math.max(w * dpr, h * dpr * 16 / 9);
    return !phone && needW > 2000 ? "film/x/" : "film/l/";
  }
  var dir = pickDir();
  var STEP = phone ? 2 : 1;                 // phones: every other frame (half the download)

  var imgs = new Array(FRAMES);
  var target = 0;      // frame the scroll position asks for (can be fractional)
  var shown = 0;       // frame position currently on screen (eases towards target)
  var drawn = -1;      // index actually painted
  var running = false;

  function usable(i) { return i % STEP === 0 || i === FRAMES - 1; }
  function src(i) { return dir + String(i + 1).padStart(3, "0") + ".webp"; }
  function ready(im) { return im && im.complete && im.naturalWidth > 0; }

  function load(i) {
    if (imgs[i] || !usable(i)) return;
    var im = new Image();
    im.decoding = "async";
    im.onload = function () {
      // Decode ahead of time where the browser allows it, so drawing never stalls.
      if (im.decode) im.decode().catch(function () {});
      if (Math.abs(i - shown) < 8) { drawn = -1; kick(); }
    };
    im.src = src(i);
    imgs[i] = im;
  }

  // First and last frames first, then a rough pass, then the rest, so
  // scrolling works straight away and gets smoother as frames arrive.
  function preload() {
    load(0); load(FRAMES - 1);
    var order = [], seen = {};
    [16, 8, 4, 2, 1].forEach(function (s) {
      for (var i = 0; i < FRAMES; i += s) if (!seen[i] && usable(i)) { seen[i] = 1; order.push(i); }
    });
    var k = 0;
    (function next() {
      for (var n = 0; n < 8 && k < order.length; n++) load(order[k++]);
      if (k < order.length) setTimeout(next, 40);
    })();
  }

  function nearestReady(i) {
    for (var d = 0; d < FRAMES; d++) {
      if (ready(imgs[i - d])) return i - d;
      if (ready(imgs[i + d])) return i + d;
    }
    return -1;
  }

  function size() {
    // The canvas's own box (on upright phones it only fills the top of the screen).
    var w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
      ctx.imageSmoothingQuality = "high";
      drawn = -1;
    }
  }

  function loadEnd() {
    if (dir !== "film/p/" || endImg) return;
    endImg = new Image();
    endImg.decoding = "async";
    endImg.onload = function () { if (reveal > 0) { drawn = -1; kick(); } };
    endImg.src = "film/l/" + String(FRAMES).padStart(3, "0") + ".webp";
  }

  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  // The last frame, eased back so the whole bag shows (upright phones only).
  function paintEnd() {
    var im = endImg, cw = canvas.width, ch = canvas.height;
    var iw = im.naturalWidth, ih = im.naturalHeight;
    var s0 = Math.max(cw / iw, ch / ih);              // how the film looks before
    var left = final.querySelector(".left");
    var formTop = (left ? final.offsetTop + left.offsetTop : ch / dpr) * dpr;
    var s1 = cw / END_VIEW;                           // whole bag across the screen
    s1 = Math.min(s1, (formTop - 30 * dpr) / (ih * BAG_BOTTOM));
    s1 = Math.max(s1, cw / iw);
    var y1 = formTop - 30 * dpr - ih * s1 * BAG_BOTTOM;
    if (y1 < 0) y1 = 0;
    var e = ease(reveal);
    var sc = s0 + (s1 - s0) * e, y = y1 * e;
    var w = iw * sc, h = ih * sc, x = (cw - w) / 2;
    ctx.drawImage(im, x, y, w, h);
    // carry the wall up and the table down by stretching the edge rows
    if (y > 0) ctx.drawImage(im, 0, 0, iw, 1, x, 0, w, Math.ceil(y) + 1);
    if (y + h < ch) ctx.drawImage(im, 0, ih - 1, iw, 1, x, Math.floor(y + h) - 1, w, ch - (y + h) + 2);
  }

  function paint(i) {
    if (reveal > 0 && i >= FRAMES - 1 - STEP && endImg && ready(endImg)) {
      paintEnd();
      drawn = i;
      return;
    }
    var im = imgs[i];
    var cw = canvas.width, ch = canvas.height;
    var s = Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
    var w = im.naturalWidth * s, h = im.naturalHeight * s;
    ctx.drawImage(im, (cw - w) / 2, (ch - h) / 2, w, h);
    drawn = i;
  }

  function progress() {
    var top = section.getBoundingClientRect().top;
    var stick = parseFloat(getComputedStyle(stage).top) || 0;
    var range = section.offsetHeight - stage.offsetHeight;
    return range > 0 ? Math.min(1, Math.max(0, (stick - top) / range)) : 1;
  }

  function readScroll() {
    var p = progress();
    target = Math.min(1, p / FILM_END) * (FRAMES - 1);
    var r = Math.min(1, Math.max(0, (p - FILM_END) / REVEAL_LEN));
    if (dir === "film/p/" && Math.abs(r - reveal) > 0.001) drawn = -1;   // redraw the ease-back
    reveal = r;
    stage.style.setProperty("--reveal", reveal.toFixed(3));
    if (cue) cue.style.opacity = String(Math.max(0, 1 - p * 12));
    var on = reveal > 0.6;
    if (on !== final.classList.contains("on")) final.classList.toggle("on", on);
  }

  // One animation loop that runs only while the picture is still catching up.
  function tick() {
    var diff = target - shown;
    shown = Math.abs(diff) < 0.05 ? target : shown + diff * EASE;
    var i = nearestReady(Math.round(shown));
    if (i >= 0 && i !== drawn) paint(i);
    if (shown !== target || i < 0) { requestAnimationFrame(tick); }
    else { running = false; }
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(tick); } }

  function onScroll() { readScroll(); kick(); }

  // Keyboard users who tab to the email box are taken to the end of the film.
  final.addEventListener("focusin", function () {
    if (final.classList.contains("on")) return;
    var end = section.offsetTop + (section.offsetHeight - stage.offsetHeight) * (FILM_END + REVEAL_LEN);
    window.scrollTo({ top: end, behavior: "smooth" });
  });

  window.addEventListener("scroll", onScroll, { passive: true });
  var lastW = window.innerWidth;
  window.addEventListener("resize", function () {
    // Phones fire "resize" whenever the browser bars slide in and out while
    // scrolling. The film's box no longer changes then (it is sized to the
    // tallest screen), so only redraw when something really changed.
    var before = canvas.width + "x" + canvas.height;
    size();
    var turned = window.innerWidth !== lastW;
    lastW = window.innerWidth;
    if (turned) {
      var d = pickDir();
      if (d !== dir) { dir = d; imgs = new Array(FRAMES); drawn = -1; preload(); loadEnd(); }
    }
    if (turned || before !== canvas.width + "x" + canvas.height) drawn = -1;
    onScroll();
  });
  size();
  preload();
  loadEnd();
  readScroll();
  shown = target;      // start where the page is (e.g. after a reload half way down)
  kick();
})();
