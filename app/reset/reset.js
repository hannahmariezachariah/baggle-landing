// Baggle: where "Reset password" links from the app land (1 Jan 2027).
// The sign-in from the link is kept in memory only for this page, used once
// to save the new password, then signed out. Nothing is stored in the browser.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  function show(id) {
    ["checking", "formBox", "done", "bad"].forEach(function (x) { $(x).hidden = x !== id; });
  }
  var memory = {};
  var client = supabase.createClient("https://wndqubtncxtbninmojpx.supabase.co", "sb_publishable_vfYfD-LtUoJEbjkvhEdckg_PbAEr-PJ", {
    auth: {
      persistSession: true,
      autoRefreshToken: false,
      detectSessionInUrl: true,
      storageKey: "baggle_app_reset",
      storage: {
        getItem: function (k) { return memory[k] || null; },
        setItem: function (k, v) { memory[k] = v; },
        removeItem: function (k) { delete memory[k]; },
      },
    },
  });

  var hash = new URLSearchParams((location.hash || "").replace(/^#/, ""));
  var query = new URLSearchParams(location.search || "");
  var linkFailed = hash.get("error") || query.get("error") || hash.get("error_code") || query.get("error_code");

  async function start() {
    if (linkFailed) return show("bad");
    // Give the library a moment to read the link.
    var session = null;
    for (var i = 0; i < 10 && !session; i++) {
      var r = await client.auth.getSession();
      session = r.data && r.data.session;
      if (!session) await new Promise(function (res) { setTimeout(res, 200); });
    }
    try { history.replaceState(null, "", location.pathname); } catch (e) {}
    if (!session) return show("bad");
    show("formBox");
    $("pw1").focus();
  }

  document.querySelectorAll(".show").forEach(function (b) {
    b.addEventListener("click", function () {
      var input = $(b.getAttribute("data-for"));
      var on = input.type === "password";
      input.type = on ? "text" : "password";
      b.textContent = on ? "Hide" : "Show";
      b.setAttribute("aria-label", on ? "Hide password" : "Show password");
    });
  });

  $("form").addEventListener("submit", async function (e) {
    e.preventDefault();
    var a = $("pw1").value, b = $("pw2").value;
    $("err").textContent = "";
    if (a.length < 8) return ($("err").textContent = "Use at least 8 characters.");
    if (a !== b) return ($("err").textContent = "Those two passwords don't match.");
    $("save").disabled = true;
    $("save").textContent = "Saving…";
    try {
      var r = await client.auth.updateUser({ password: a });
      if (r.error) {
        $("err").textContent = /same|different/i.test(r.error.message)
          ? "That's your current password. Choose a new one."
          : /weak|pwned|leaked/i.test(r.error.message)
            ? "That password is too easy to guess. Try a longer one."
            : "Couldn't save your password. Try again, or ask for a new link in the app.";
        return;
      }
      $("pw1").value = "";
      $("pw2").value = "";
      await client.auth.signOut({ scope: "local" }).catch(function () {});
      show("done");
      $("tick").hidden = false;
      window.baggleOpenApp("");
    } catch (err) {
      $("err").textContent = "Couldn't reach Baggle. Check your connection and try again.";
    } finally {
      $("save").disabled = false;
      $("save").textContent = "Save and open Baggle";
    }
  });
  $("open").addEventListener("click", function () { window.baggleOpenApp(""); });
  $("open2").addEventListener("click", function () { window.baggleOpenApp(""); });
  start();
})();
