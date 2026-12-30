// Baggle analytics: your private page (30 Dec 2026). baggle.net/admin
// You sign in with your Baggle account. The page only shows anything if the
// database's admin_dashboard() says your account is on the admin list, so a
// stranger who finds this page sees nothing. Nothing here is public: the
// numbers come straight from the database each time you open or refresh it.
(function () {
  var SUPABASE = "https://wndqubtncxtbninmojpx.supabase.co";
  var KEY = "sb_publishable_vfYfD-LtUoJEbjkvhEdckg_PbAEr-PJ";
  var app = document.getElementById("app");
  var TK = "baggle.admin.session";
  var data = null;
  var userFilter = "";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function num(n) { return Number(n || 0).toLocaleString("en-GB"); }
  function day(iso) { if (!iso) return ""; var d = new Date(iso); return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "2-digit" }); }
  function getSession() { try { return JSON.parse(sessionStorage.getItem(TK) || "null"); } catch (e) { return null; } }
  function setSession(s) { try { if (s) sessionStorage.setItem(TK, JSON.stringify(s)); else sessionStorage.removeItem(TK); } catch (e) {} }

  async function auth(body, grant) {
    var r = await fetch(SUPABASE + "/auth/v1/token?grant_type=" + grant, { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    var j = await r.json().catch(function () { return {}; });
    if (!r.ok || !j.access_token) throw new Error(j.error_description || j.msg || "Sign-in failed");
    var s = { access: j.access_token, refresh: j.refresh_token, expires: Date.now() + (j.expires_in || 3600) * 1000 - 60000 };
    setSession(s);
    return s;
  }
  async function token() {
    var s = getSession();
    if (!s) return null;
    if (Date.now() < s.expires) return s.access;
    try { return (await auth({ refresh_token: s.refresh }, "refresh_token")).access; } catch (e) { setSession(null); return null; }
  }

  function showLogin(msg) {
    app.innerHTML =
      '<form class="login" id="lf"><h1>Baggle analytics</h1><p class="top">Sign in with your Baggle account. Only accounts on the admin list can see anything here.</p>' +
      '<label>Email<input type="email" id="em" autocomplete="username" required></label>' +
      '<label>Password<input type="password" id="pw" autocomplete="current-password" required></label>' +
      (msg ? '<p class="err" role="alert">' + esc(msg) + "</p>" : "") +
      '<button class="pinkb" type="submit">Sign in</button></form>';
    document.getElementById("lf").addEventListener("submit", async function (e) {
      e.preventDefault();
      var b = e.target.querySelector("button");
      b.disabled = true; b.textContent = "Signing in…";
      try {
        await auth({ email: document.getElementById("em").value.trim(), password: document.getElementById("pw").value }, "password");
        load();
      } catch (err) {
        showLogin("That email and password didn't work.");
      }
    });
  }

  async function load() {
    var t = await token();
    if (!t) return showLogin();
    app.innerHTML = '<p style="padding:24px">Loading your numbers…</p>';
    var r = await fetch(SUPABASE + "/rest/v1/rpc/admin_dashboard", { method: "POST", headers: { apikey: KEY, Authorization: "Bearer " + t, "Content-Type": "application/json" }, body: "{}" });
    if (r.status === 401) { setSession(null); return showLogin(); }
    var j = await r.json().catch(function () { return null; });
    if (!r.ok || !j) {
      var m = j && j.message && /Not allowed/.test(j.message) ? "This account isn't on the admin list." : "Couldn't load the numbers. Try again.";
      return showLogin(m);
    }
    data = j;
    render();
  }

  function cols(rows, colour) {
    var max = Math.max.apply(null, rows.map(function (r) { return r.n; }).concat([1]));
    return '<div class="cols">' + rows.map(function (r) {
      return '<div style="height:' + Math.max(1, (r.n / max) * 100) + "%;" + (colour ? "background:" + colour : "") + '" data-t="' + esc(day(r.day) + ": " + r.n) + '"></div>';
    }).join("") + '</div><div class="axis"><span>' + esc(day(rows[0] && rows[0].day)) + "</span><span>Today</span></div>";
  }
  function bars(rows, label, valueKey, pink) {
    if (!rows.length) return '<p class="top">Nothing yet.</p>';
    var max = Math.max.apply(null, rows.map(function (r) { return r[valueKey]; }).concat([1]));
    return '<div class="bars">' + rows.map(function (r) {
      return '<div class="bar"><span>' + esc(r[label]) + '</span><i class="' + (pink ? "p" : "") + '" style="width:' + Math.max(2, (r[valueKey] / max) * 100) + '%"></i><em>' + num(r[valueKey]) + "</em></div>";
    }).join("") + "</div>";
  }
  function tile(n, label, hi) { return '<div class="tile' + (hi ? " hi" : "") + '"><b>' + num(n) + "</b><span>" + esc(label) + "</span></div>"; }

  function csv(rows, headers) {
    var lines = [headers.map(function (h) { return h[0]; }).join(",")];
    rows.forEach(function (r) {
      lines.push(headers.map(function (h) { var v = typeof h[1] === "function" ? h[1](r) : r[h[1]]; v = v == null ? "" : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(","));
    });
    return lines.join("\n");
  }
  function download(name, text) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
    a.download = name;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  function shopReport(s) {
    var top = (s.top || []).map(function (t, i) { return (i + 1) + ". " + t.title + " (" + t.n + ")"; }).join("\n");
    return "Hi " + s.shop + " team,\n\nHere's your Baggle round-up for the last 30 days.\n\n" +
      "Items of yours saved into Baggle bags: " + s.d30 + " (" + s.d7 + " in the last 7 days)\n" +
      (s.bought ? "Marked as bought by Baggle users: " + s.bought + "\n" : "") +
      (top ? "\nMost saved:\n" + top + "\n" : "") +
      "\nThese are totals only; we never share who saved what.\n\nBest wishes,\nHannah\nBaggle";
  }

  function render() {
    var d = data, T = d.totals;
    var users = (d.users_list || []).filter(function (u) {
      if (!userFilter) return true;
      var q = userFilter.toLowerCase();
      return (u.name || "").toLowerCase().indexOf(q) >= 0 || (u.email || "").toLowerCase().indexOf(q) >= 0 || (u.country || "").toLowerCase().indexOf(q) >= 0;
    });
    app.innerHTML =
      '<header><h1>Baggle analytics</h1><small>Updated ' + esc(new Date(d.generated_at).toLocaleString("en-GB", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" })) + '</small>' +
      '<button class="light" id="rf">Refresh</button><button class="ghost" id="so">Sign out</button></header><main>' +
      '<div class="tiles">' + tile(T.users, "people on Baggle", true) + tile(T.users_today, "joined today") + tile(T.users_7d, "joined this week") + tile(T.active_7d, "saved something this week") +
        tile(T.items, "items saved") + tile(T.items_7d, "saved this week") + tile(T.bought, "marked as bought") + tile(T.waitlist, "on the waitlist") + "</div>" +
      '<div class="grid2"><section><h2>New people each day</h2><p class="sub">Last 30 days</p>' + cols(d.signups_daily || []) + "</section>" +
        '<section><h2>Items saved each day</h2><p class="sub">Last 30 days</p>' + cols(d.saves_daily || [], "#3C0C5A") + "</section></div>" +
      '<div class="grid2"><section><h2>Where people are</h2><p class="sub">Country given at sign-up</p>' + bars(d.countries || [], "country", "n") + "</section>" +
        '<section><h2>Ages</h2><p class="sub">From date of birth at sign-up</p>' + bars(d.ages || [], "band", "n", true) + "</section></div>" +
      '<div class="grid2"><section><h2>Engagement</h2><p class="sub">All time unless it says otherwise</p>' + bars([
          { k: "Bags", n: T.bags }, { k: "Shared bags", n: T.shared_bags }, { k: "Follows", n: T.follows }, { k: "Likes", n: T.likes }, { k: "Comments", n: T.comments },
          { k: "Bags sent to friends", n: T.bags_sent }, { k: "Bought (30 days)", n: T.bought_30d }, { k: "Public profiles", n: T.public_profiles }], "k", "n") + "</section>" +
        '<section><h2>Phones, waitlist and checks</h2><p class="sub">Phones = people with notifications on</p>' + bars([
          { k: "iPhone", n: T.iphones }, { k: "Android", n: T.androids }, { k: "Waitlist this week", n: T.waitlist_7d },
          { k: "Compare searches this month (limit 230)", n: T.compare_searches_month }, { k: "Reports to review (30 days)", n: T.reports_30d }], "k", "n", true) +
          '<h2 style="margin-top:16px">Waitlist by link</h2>' + bars(d.waitlist_sources || [], "source", "n") + "</section></div>" +
      '<section><h2>Shop report</h2><p class="sub">How many of each shop\'s items were saved. Copy a shop\'s round-up to email them (totals only, never who saved what).</p>' +
        '<div class="tools"><button class="outline" id="shopcsv">Download as a spreadsheet</button></div><div class="scroll"><table><thead><tr><th>Shop</th><th class="n">7 days</th><th class="n">30 days</th><th class="n">All time</th><th class="n">Bought</th><th>Most saved (30 days)</th><th></th></tr></thead><tbody>' +
        (d.shops || []).map(function (s, i) {
          return "<tr><td><b>" + esc(s.shop) + '</b></td><td class="n">' + num(s.d7) + '</td><td class="n">' + num(s.d30) + '</td><td class="n">' + num(s.all) + '</td><td class="n">' + num(s.bought) + "</td><td class=\"top\">" +
            (s.top || []).slice(0, 3).map(function (t) { return esc(t.title) + " (" + t.n + ")"; }).join("<br>") + '</td><td><button class="outline" data-copy="' + i + '">Copy round-up</button></td></tr>';
        }).join("") + "</tbody></table></div></section>" +
      '<section><h2>People</h2><p class="sub">Newest first (up to 500). Personal details: keep this page to yourself.</p><div class="tools"><input type="search" id="uf" placeholder="Search name, email or country" value="' + esc(userFilter) + '" style="max-width:340px"><button class="outline" id="ucsv">Download as a spreadsheet</button></div>' +
        '<div class="scroll"><table><thead><tr><th>Name</th><th>Email</th><th>Joined</th><th>Country</th><th class="n">Bags</th><th class="n">Items</th><th class="n">Bought</th><th>Last saved</th><th>Profile</th></tr></thead><tbody>' +
        users.map(function (u) {
          return "<tr><td>" + esc(u.name || "–") + "</td><td>" + esc(u.email) + "</td><td>" + esc(day(u.joined)) + "</td><td>" + esc(u.country || "–") + '</td><td class="n">' + num(u.bags) + '</td><td class="n">' + num(u.items) + '</td><td class="n">' + num(u.bought) + "</td><td>" + esc(day(u.last_saved) || "–") + "</td><td>" + (u.public ? "Public" : "Private") + "</td></tr>";
        }).join("") + "</tbody></table></div></section>" +
      '<section class="ideas"><h2>Coming next</h2><ul><li>Pre-orders and downloads: App Store Connect → Analytics, and Google Play Console → Statistics (Apple and Google keep these).</li><li>How many people come back each week.</li><li>A weekly email of this page to you.</li></ul></section>' +
      "</main>";

    document.getElementById("rf").onclick = load;
    document.getElementById("so").onclick = function () { setSession(null); data = null; showLogin(); };
    var uf = document.getElementById("uf");
    uf.oninput = function () { userFilter = uf.value; var pos = uf.selectionStart; render(); var n = document.getElementById("uf"); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} };
    document.getElementById("ucsv").onclick = function () {
      download("baggle-people.csv", csv(d.users_list || [], [["Name", "name"], ["Email", "email"], ["Joined", function (u) { return u.joined ? u.joined.slice(0, 10) : ""; }], ["Country", "country"], ["Bags", "bags"], ["Items", "items"], ["Bought", "bought"], ["Last saved", function (u) { return u.last_saved ? u.last_saved.slice(0, 10) : ""; }], ["Public", function (u) { return u.public ? "yes" : "no"; }]]));
    };
    document.getElementById("shopcsv").onclick = function () {
      download("baggle-shops.csv", csv(d.shops || [], [["Shop", "shop"], ["Saved 7 days", "d7"], ["Saved 30 days", "d30"], ["Saved all time", "all"], ["Bought", "bought"], ["Most saved (30 days)", function (s) { return (s.top || []).map(function (t) { return t.title + " (" + t.n + ")"; }).join("; "); }]]));
    };
    app.querySelectorAll("[data-copy]").forEach(function (b) {
      b.onclick = async function () {
        var s = d.shops[Number(b.getAttribute("data-copy"))];
        try { await navigator.clipboard.writeText(shopReport(s)); b.textContent = "Copied ✓"; } catch (e) { window.prompt("Copy this round-up:", shopReport(s)); }
        setTimeout(function () { b.textContent = "Copy round-up"; }, 2500);
      };
    });
  }

  load();
})();
