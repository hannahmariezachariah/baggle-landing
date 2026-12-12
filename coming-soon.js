// Coming-soon page: adds an email to the waitlist table.
// Same Supabase project and public key as home.js. Row Level Security lets
// anyone add an email but nobody read the list from the website.
(function () {
  const db = supabase.createClient(
    "https://wndqubtncxtbninmojpx.supabase.co",
    "sb_publishable_vfYfD-LtUoJEbjkvhEdckg_PbAEr-PJ",
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
  );
  const $ = (id) => document.getElementById(id);
  const form = $("waitForm"), input = $("waitEmail"), btn = $("waitBtn"), status = $("waitStatus");
  // 4 Dec 2026: which link people came from, e.g. baggle.net/?src=tiktok.
  // Only short lower-case codes (letters, numbers, dashes) are kept.
  // utm_source works too, for ad links that add it automatically.
  const campaign = (() => {
    try {
      const q = new URLSearchParams(location.search);
      const raw = (q.get("src") || q.get("utm_source") || "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40);
      return raw || null;
    } catch (_) { return null; }
  })();
  function say(msg, kind) {
    status.textContent = msg || "";
    status.className = "status" + (kind ? " " + kind : "");
  }
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = input.value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254) {
      say("Please enter a valid email address.", "error");
      input.focus();
      return;
    }
    btn.disabled = true;
    say("");
    let { error } = await db.from("waitlist").insert(campaign ? { email, source: "website", campaign } : { email, source: "website" });
    // If the campaign column isn't set up yet, still add the email without it.
    if (error && campaign && error.code !== "23505") {
      ({ error } = await db.from("waitlist").insert({ email, source: "website" }));
    }
    btn.disabled = false;
    // 23505 = already on the list, which counts as success.
    if (error && error.code !== "23505") {
      say("Sorry, that didn't work. Please try again.", "error");
      return;
    }
    input.value = "";
    say("You're on the list. We'll email you when we launch.", "ok");
    if (navigator.vibrate) { try { navigator.vibrate(12); } catch (_) {} }
  });
})();
