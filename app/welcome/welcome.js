// Baggle: where "Confirm your email" links land (1 Jan 2027).
// Supabase adds the result to the address. We only look at whether it
// worked; we never keep the sign-in here (that happens in the app).
(function () {
  var all = (location.hash || "").replace(/^#/, "") + "&" + (location.search || "").replace(/^\?/, "");
  var p = new URLSearchParams(all);
  var failed = p.get("error") || p.get("error_code") || p.get("error_description");
  // Remove the one-time codes from the address bar and history.
  try { history.replaceState(null, "", location.pathname); } catch (e) {}
  if (failed) {
    document.getElementById("ok").hidden = true;
    document.getElementById("bad").hidden = false;
    var t = document.getElementById("tick");
    t.textContent = "!";
    t.className = "tick bad";
    document.title = "Link expired · Baggle";
  }
  document.getElementById("open").addEventListener("click", function () {
    window.baggleOpenApp("");
  });
})();
