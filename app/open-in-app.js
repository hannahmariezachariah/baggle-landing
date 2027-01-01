// Baggle: on phones, offer the app once (1 Jan 2027).
// A sheet slides up: "Baggle is better in the app" with Open in the Baggle app
// / Carry on in the browser. Shown once per browser. Not on computers.
(function () {
  var ua = navigator.userAgent || "";
  var isAndroid = /Android/i.test(ua);
  var isPhone = isAndroid || /iPhone|iPod/i.test(ua);
  if (!isPhone) return;
  // data-android="no" on the script tag: skip Android (the homepage, where
  // Android people join the waitlist because the app isn't out there yet).
  var me = document.currentScript;
  if (isAndroid && me && me.getAttribute("data-android") === "no") return;
  var KEY = "baggle_app_prompt_v1";
  try {
    if (localStorage.getItem(KEY)) return;
  } catch (e) {
    return; // private mode etc.: don't nag
  }
  if (/[?&]src=app/.test(location.search)) return;

  function remember() {
    try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {}
  }

  var css =
    ".bgl-dim{position:fixed;inset:0;background:rgba(36,24,58,.45);z-index:2147483000;opacity:0;transition:opacity .25s}" +
    ".bgl-dim.on{opacity:1}" +
    ".bgl-sheet{position:fixed;left:0;right:0;bottom:0;z-index:2147483001;background:#fff;border-radius:26px 26px 0 0;padding:14px 22px calc(26px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center;font-family:Figtree,system-ui,-apple-system,sans-serif;color:#24183A;transform:translateY(100%);transition:transform .32s cubic-bezier(.2,.9,.3,1);box-shadow:0 -10px 40px rgba(36,24,58,.25);max-width:560px;margin:0 auto}" +
    ".bgl-sheet.on{transform:none}" +
    ".bgl-grab{width:44px;height:5px;border-radius:3px;background:#DDD5E2;margin-bottom:6px}" +
    ".bgl-sheet img{width:64px;height:64px;border-radius:16px;box-shadow:0 6px 16px rgba(60,12,90,.18)}" +
    ".bgl-sheet h2{margin:2px 0 0;font-size:22px;line-height:1.15;font-weight:800}" +
    ".bgl-sheet p{margin:0;color:#6E6680;font-size:15px;line-height:1.45}" +
    ".bgl-btn{display:flex;align-items:center;justify-content:center;width:100%;min-height:52px;border-radius:999px;font:800 17px Figtree,system-ui,sans-serif;border:0;cursor:pointer;text-decoration:none}" +
    ".bgl-btn.solid{background:#3C0C5A;color:#fff}" +
    ".bgl-btn.line{background:#fff;color:#3C0C5A;border:2px solid #3C0C5A}" +
    ".bgl-get{font-size:14px;color:#6E6680}.bgl-get a{color:#3C0C5A;font-weight:700}" +
    "@media (prefers-reduced-motion:reduce){.bgl-dim,.bgl-sheet{transition:none}}";

  function show() {
    var style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);

    var dim = document.createElement("div");
    dim.className = "bgl-dim";
    var sheet = document.createElement("div");
    sheet.className = "bgl-sheet";
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    sheet.setAttribute("aria-labelledby", "bgl-title");
    sheet.innerHTML =
      '<div class="bgl-grab" aria-hidden="true"></div>' +
      '<img src="/brand/apple-touch-icon.png" alt="">' +
      '<h2 id="bgl-title">Baggle is better in the app</h2>' +
      "<p>Save from any shop, get price-drop alerts and see your bags in one tap.</p>" +
      '<button type="button" class="bgl-btn solid" id="bgl-open">Open in the Baggle app</button>' +
      '<button type="button" class="bgl-btn line" id="bgl-stay">Carry on in the browser</button>' +
      '<p class="bgl-get" id="bgl-get" hidden>Don\'t have it yet? <a id="bgl-get-link"></a></p>';
    document.body.appendChild(dim);
    document.body.appendChild(sheet);
    var link = sheet.querySelector("#bgl-get-link");
    link.href = isAndroid ? "/?src=app-prompt#waitlist" : "https://apps.apple.com/app/id6832081871";
    link.textContent = isAndroid ? "Join the Android waitlist" : "Get it on the App Store";

    var before = document.activeElement;
    requestAnimationFrame(function () {
      dim.classList.add("on");
      sheet.classList.add("on");
      sheet.querySelector("#bgl-open").focus();
    });

    function close() {
      remember();
      dim.classList.remove("on");
      sheet.classList.remove("on");
      setTimeout(function () {
        dim.remove();
        sheet.remove();
        style.remove();
        if (before && before.focus) before.focus();
      }, 320);
      document.removeEventListener("keydown", onKey);
    }
    function onKey(e) {
      if (e.key === "Escape") close();
    }
    document.addEventListener("keydown", onKey);
    dim.addEventListener("click", close);
    sheet.querySelector("#bgl-stay").addEventListener("click", close);
    sheet.querySelector("#bgl-open").addEventListener("click", function () {
      remember();
      var hidden = false;
      var onHide = function () { if (document.hidden) hidden = true; };
      document.addEventListener("visibilitychange", onHide);
      location.href = "baggle://";
      setTimeout(function () {
        document.removeEventListener("visibilitychange", onHide);
        if (!hidden) sheet.querySelector("#bgl-get").hidden = false;
      }, 1600);
    });
  }

  function later() { setTimeout(show, 1200); }
  if (document.readyState === "complete") later();
  else window.addEventListener("load", later);
})();
