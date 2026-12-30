// Baggle: a shared bag anyone can open (30 Dec 2026).
// baggle.net/b/?id=<bag id>. Reads the bag from get_public_bag_preview, which
// only returns public bags of public profiles. Everything from the database is
// put on the page as text (textContent), and only https links and pictures are used.
(function () {
  var SUPABASE = "https://wndqubtncxtbninmojpx.supabase.co";
  var KEY = "sb_publishable_vfYfD-LtUoJEbjkvhEdckg_PbAEr-PJ";
  var APP_STORE = "https://apps.apple.com/app/id6832081871";
  var WAITLIST = "/?src=bag";
  var main = document.getElementById("main");
  var id = new URLSearchParams(location.search).get("id") || "";
  var ua = navigator.userAgent || "";
  var isAndroid = /Android/i.test(ua);
  var isPhone = isAndroid || /iPhone|iPad|iPod/i.test(ua);

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function https(u) {
    if (typeof u !== "string") return null;
    u = u.trim();
    if (u.indexOf("//") === 0) u = "https:" + u;
    if (u.indexOf("http://") === 0) u = "https://" + u.slice(7);
    try {
      var p = new URL(u);
      return p.protocol === "https:" ? p.href : null;
    } catch (e) {
      return null;
    }
  }
  function btn(href, cls, text) {
    var a = el("a", "btn " + cls, text);
    a.href = href;
    return a;
  }
  function cta(lead) {
    var box = el("div", "cta");
    box.appendChild(el("p", null, lead));
    var row = el("div", "btns");
    if (isAndroid) {
      row.appendChild(btn(WAITLIST, "pink", "Join the Android waitlist"));
      row.appendChild(btn(APP_STORE, "line", "On iPhone? Get it on the App Store"));
    } else {
      row.appendChild(btn(APP_STORE, "pink", "Get Baggle on the App Store"));
      row.appendChild(btn(WAITLIST, "line", "On Android? Join the waitlist"));
    }
    if (isPhone && /^[0-9a-f-]{36}$/i.test(id)) row.appendChild(btn("baggle://shared/" + id, "soft", "Already have Baggle? Open in the app"));
    box.appendChild(row);
    return box;
  }
  function message(title, text) {
    main.textContent = "";
    var box = el("div", "msg");
    box.appendChild(el("h1", null, title));
    box.appendChild(el("p", "count", text));
    main.appendChild(box);
    main.appendChild(el("div", null)).style.height = "18px";
    main.appendChild(cta("See it on Baggle, and start your own bags."));
  }

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    message("This link isn't complete", "Ask your friend to share the bag again.");
    return;
  }

  fetch(SUPABASE + "/rest/v1/rpc/get_public_bag_preview", {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: KEY, Authorization: "Bearer " + KEY },
    body: JSON.stringify({ p_bag: id }),
  })
    .then(function (r) {
      if (!r.ok) throw new Error("status " + r.status);
      return r.json();
    })
    .then(function (bag) {
      if (!bag || bag.status === "missing") return message("This bag isn't here any more", "It may have been deleted.");
      if (bag.status !== "ok") return message("This bag is private", "Only people its owner approves can see it on Baggle.");
      document.title = bag.name + " · Baggle";
      main.textContent = "";

      var owner = el("div", "owner");
      var av = el("div", "av");
      var pic = https(bag.avatar);
      if (pic) {
        var img = el("img");
        img.src = pic;
        img.alt = "";
        av.appendChild(img);
      } else {
        av.innerHTML = '<svg width="44" height="44" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="38" r="19" fill="#A8A2BA"/><ellipse cx="50" cy="96" rx="36" ry="28" fill="#A8A2BA"/></svg>';
      }
      owner.appendChild(av);
      owner.appendChild(el("span", null, "A bag by " + bag.owner));
      main.appendChild(owner);
      main.appendChild(el("h1", null, bag.name));
      var n = Number(bag.count) || 0;
      main.appendChild(el("p", "count", n + (n === 1 ? " item" : " items")));
      main.appendChild(cta("Save this bag and get told when anything in it drops in price."));

      var grid = el("div", "grid");
      (bag.items || []).forEach(function (it) {
        var link = https(it.url);
        var card = el(link ? "a" : "div", "item");
        if (link) {
          card.href = link;
          card.rel = "noopener nofollow";
          card.target = "_blank";
        }
        var p = el("div", "pic");
        var src = https(it.image);
        if (src) {
          var im = el("img");
          im.src = src;
          im.alt = it.title || "";
          im.loading = "lazy";
          im.referrerPolicy = "no-referrer";
          im.onerror = function () { im.remove(); };
          p.appendChild(im);
        }
        card.appendChild(p);
        var t = el("div", "txt");
        t.appendChild(el("div", "t", it.title || "An item"));
        if (it.price) t.appendChild(el("div", "pr", it.price));
        if (it.site) t.appendChild(el("div", "site", String(it.site).replace(/^www\./, "")));
        card.appendChild(t);
        grid.appendChild(card);
      });
      main.appendChild(grid);
      if (n > (bag.items || []).length) main.appendChild(el("p", "count", "Get Baggle to see all " + n + " items."));
    })
    .catch(function () {
      message("Couldn't load this bag", "Check your connection and try again.");
    });
})();
