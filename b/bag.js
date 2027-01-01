// Baggle: a shared bag anyone can open (30 Dec 2026).
// baggle.net/b/?id=<bag id>. Reads the bag from get_public_bag_preview, which
// only returns public bags of public profiles. Everything from the database is
// put on the page as text (textContent), and only https links and pictures are used.
// 1 Jan 2027: gift lists (only bags the owner made a gift list in the app).
// "I'm getting this" on each item, hidden until the
// visitor taps "Buying a present?" so the bag's owner doesn't see spoilers.
// No name is ever shown. This browser keeps a random code so only it can undo.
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

  function rpc(name, body) {
    return fetch(SUPABASE + "/rest/v1/rpc/" + name, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: KEY, Authorization: "Bearer " + KEY },
      body: JSON.stringify(body),
    }).then(function (r) {
      if (!r.ok) throw new Error("status " + r.status);
      return r.json();
    });
  }
  function store(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      localStorage.setItem(k, v);
    } catch (e) {}
    return null;
  }
  function giftToken() {
    var t = store("baggle_gift_code");
    if (t && t.length >= 32) return t;
    var a = new Uint8Array(24);
    crypto.getRandomValues(a);
    t = Array.prototype.map.call(a, function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
    store("baggle_gift_code", t);
    return t;
  }

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    message("This link isn't complete", "Ask your friend to share the bag again.");
    return;
  }

  rpc("get_public_bag_preview", { p_bag: id })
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
      if (typeof bag.description === "string" && bag.description.trim()) main.appendChild(el("p", "desc", bag.description.trim()));
      var n = Number(bag.count) || 0;
      main.appendChild(el("p", "count", n + (n === 1 ? " item" : " items")));
      main.appendChild(cta("Save this bag and get told when anything in it drops in price."));

      var gifting = store("baggle_gifting_" + id) === "1";
      var giftBox = el("div", "gift-intro");
      main.appendChild(giftBox);
      var slots = [];

      var grid = el("div", "grid");
      (bag.items || []).forEach(function (it) {
        var link = https(it.url);
        var card = el("div", "item");
        var a = el(link ? "a" : "div", "item-link");
        if (link) {
          a.href = link;
          a.rel = "noopener nofollow";
          a.target = "_blank";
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
        a.appendChild(p);
        var t = el("div", "txt");
        t.appendChild(el("div", "t", it.title || "An item"));
        if (it.price) t.appendChild(el("div", "pr", it.price));
        if (it.site) t.appendChild(el("div", "site", String(it.site).replace(/^www\./, "")));
        a.appendChild(t);
        card.appendChild(a);
        var slot = el("div", "gift");
        card.appendChild(slot);
        if (typeof it.id === "string") slots.push({ id: it.id, title: it.title || "this", el: slot });
        grid.appendChild(card);
      });

      var taken = {};
      function paint() {
        slots.forEach(function (s) {
          s.el.textContent = "";
          if (!gifting) return;
          var r = taken[s.id];
          if (r && !r.mine) {
            s.el.appendChild(el("span", "gift-badge", "🎁 Someone's getting this"));
            return;
          }
          var b = el("button", r ? "gift-btn mine" : "gift-btn", r ? "🎁 You're getting it · Undo" : "🎁 I'm getting this");
          b.type = "button";
          b.setAttribute("aria-label", r ? "Undo: you're no longer getting " + s.title : "I'm getting " + s.title + ". Others will see someone is, not who.");
          b.onclick = function () { toggle(s, b); };
          s.el.appendChild(b);
        });
      }
      function load() {
        return rpc("get_bag_reservations", { p_bag: id, p_token: giftToken() }).then(function (res) {
          taken = {};
          ((res && res.items) || []).forEach(function (r) { taken[r.item_id] = { mine: !!r.mine }; });
          paint();
        });
      }
      function toggle(s, b) {
        var undo = !!taken[s.id];
        b.disabled = true;
        rpc(undo ? "unreserve_item" : "reserve_item", { p_item: s.id, p_token: giftToken() })
          .then(function (ok) {
            if (!ok && !undo) alert("Someone has just said they're getting this one.");
            return load();
          })
          .catch(function () {
            b.disabled = false;
            alert("That didn't work. Check your connection and try again.");
          });
      }
      function intro() {
        giftBox.textContent = "";
        if (gifting) {
          giftBox.appendChild(el("p", null, "🎁 Tap “I'm getting this” on anything you're buying, so nobody buys it twice. Nobody sees who, and " + bag.owner + " can't see it at all."));
          return;
        }
        giftBox.appendChild(el("p", "gift-title", "🎁 This is a gift list"));
        var b = el("button", "gift-open", "Buying a present? Tap here");
        b.type = "button";
        giftBox.appendChild(b);
        giftBox.appendChild(el("p", null, "See what other people are already getting, so nobody buys the same thing twice. It keeps it a surprise, so don't tap if this is your own bag."));
        b.onclick = function () {
          gifting = true;
          store("baggle_gifting_" + id, "1");
          intro();
          load().catch(function () {});
        };
      }
      if (bag.gift !== true) gifting = false;
      if (bag.gift === true && slots.length) {
        intro();
        if (gifting) load().catch(function () {});
      }
      main.appendChild(grid);
      if (n > (bag.items || []).length) main.appendChild(el("p", "count", "Get Baggle to see all " + n + " items."));
    })
    .catch(function () {
      message("Couldn't load this bag", "Check your connection and try again.");
    });
})();
