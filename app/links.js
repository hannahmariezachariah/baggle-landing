// Baggle: "Open Baggle" buttons on pages people reach from emails (1 Jan 2027).
// Tries the app (baggle://). If the phone doesn't have it, shows where to get it.
(function () {
  var ua = navigator.userAgent || "";
  var isAndroid = /Android/i.test(ua);
  window.baggleGetLink = function () {
    return isAndroid
      ? { href: "/?src=app-email", text: "Join the Android waitlist" }
      : { href: "https://apps.apple.com/app/id6832081871", text: "Get it on the App Store" };
  };
  window.baggleOpenApp = function (path) {
    var started = Date.now();
    var hidden = false;
    function onHide() { if (document.hidden) hidden = true; }
    document.addEventListener("visibilitychange", onHide);
    location.href = "baggle://" + (path || "");
    setTimeout(function () {
      document.removeEventListener("visibilitychange", onHide);
      // Still here after a moment: the app probably isn't installed.
      if (!hidden && Date.now() - started < 4000) {
        var get = document.getElementById("getApp");
        if (get) get.hidden = false;
      }
    }, 1600);
  };
  document.addEventListener("DOMContentLoaded", function () {
    var a = document.getElementById("getAppLink");
    if (a) {
      var g = window.baggleGetLink();
      a.href = g.href;
      a.textContent = g.text;
    }
  });
})();
