  // Same Supabase project and the same session storage key as the dashboard
  // (web-dashboard/dashboard.js), so logging in here carries straight over to
  // /dashboard/ -- they're both on baggle.net. This is the public "anon" key,
  // safe in a static page because Row Level Security is what protects data.
  const baggleSupabase = supabase.createClient(
    "https://wndqubtncxtbninmojpx.supabase.co",
    "sb_publishable_vfYfD-LtUoJEbjkvhEdckg_PbAEr-PJ",
    { auth: { storageKey: "baggle_dashboard_session_v1", persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }
  );

  const $ = (id) => document.getElementById(id);
  const views = { login: $("viewLogin"), signup: $("viewSignup"), session: $("viewSession") };
  function show(name) {
    Object.keys(views).forEach((k) => { views[k].hidden = k !== name; });
    const first = views[name].querySelector("input");
    if (first && name !== "session") first.focus();
  }
  function setStatus(el, msg, isError) {
    el.textContent = msg || "";
    el.classList.toggle("error", !!isError);
  }

  $("showSignup").addEventListener("click", () => show("signup"));
  $("showLogin").addEventListener("click", () => show("login"));
  if (location.hash === "#signup") show("signup"); else show("login");

  // Already logged in? Offer a way back into the dashboard instead of the form.
  baggleSupabase.auth.getSession().then(({ data }) => {
    if (data && data.session) {
      $("sessionEmail").textContent = data.session.user.email || "";
      show("session");
    }
  }).catch(() => {});

  $("logoutBtn").addEventListener("click", async () => {
    try { await baggleSupabase.auth.signOut(); } catch (e) { console.error(e); }
    show("login");
  });

  // ---- log in ----
  $("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = $("loginStatus"), btn = $("loginBtn");
    const email = $("loginEmail").value.trim(), password = $("loginPassword").value;
    setStatus(status, "");
    if (!email || !password) { setStatus(status, "Enter your email and password.", true); return; }
    btn.disabled = true; const label = btn.textContent; btn.textContent = "Logging in…";
    try {
      const { error } = await baggleSupabase.auth.signInWithPassword({ email, password });
      if (error) { setStatus(status, error.message, true); return; }
      window.location.href = "/dashboard/";
    } catch (err) {
      console.error(err);
      setStatus(status, "Something went wrong. Check your connection and try again.", true);
    } finally {
      btn.disabled = false; btn.textContent = label;
    }
  });

  // ---- forgot password (same email + redirect the dashboard uses) ----
  $("forgotBtn").addEventListener("click", async () => {
    const status = $("loginStatus");
    const email = $("loginEmail").value.trim();
    if (!email) { setStatus(status, "Type your email above first, then tap Forgot password.", true); return; }
    try {
      const { error } = await baggleSupabase.auth.resetPasswordForEmail(email, {
        redirectTo: "https://baggle.net/dashboard/reset-password.html"
      });
      if (error) { setStatus(status, error.message, true); return; }
      setStatus(status, "If that email has an account, a reset link is on its way.");
    } catch (err) {
      console.error(err);
      setStatus(status, "Something went wrong. Check your connection and try again.", true);
    }
  });

  // ---- sign up ----
  $("signupForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = $("signupStatus"), btn = $("signupBtn");
    const first = $("signupFirst").value.trim(), last = $("signupLast").value.trim();
    const email = $("signupEmail").value.trim(), password = $("signupPassword").value;
    setStatus(status, "");
    if (!first || !last) { setStatus(status, "Enter your first and last name.", true); return; }
    if (!email) { setStatus(status, "Enter your email address.", true); return; }
    if (password.length < 8) { setStatus(status, "Password must be at least 8 characters.", true); return; }
    btn.disabled = true; const label = btn.textContent; btn.textContent = "Signing up…";
    try {
      const { data, error } = await baggleSupabase.auth.signUp({
        email, password,
        options: {
          data: { first_name: first, last_name: last, full_name: first + " " + last },
          emailRedirectTo: "https://baggle.net/dashboard/"
        }
      });
      if (error) { setStatus(status, error.message, true); return; }
      if (data.session) { window.location.href = "/dashboard/"; return; }
      $("signupForm").reset();
      setStatus(status, "Check your email to confirm your account, then log in.");
    } catch (err) {
      console.error(err);
      setStatus(status, "Something went wrong. Check your connection and try again.", true);
    } finally {
      btn.disabled = false; btn.textContent = label;
    }
  });


  // ---- app waitlist ----
  // Adds the email to the waitlist table (anyone can add; nobody can read it
  // from the website). An email that's already on the list counts as success.
  const waitForm = $("waitForm");
  if (waitForm) {
    waitForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const status = $("waitStatus");
      const email = $("waitEmail").value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254) {
        setStatus(status, "Please enter a valid email address.", true);
        return;
      }
      $("waitBtn").disabled = true;
      setStatus(status, "");
      const { error } = await baggleSupabase.from("waitlist").insert({ email, source: "website" });
      $("waitBtn").disabled = false;
      if (error && error.code !== "23505") {
        setStatus(status, "Sorry, that didn't work. Please try again.", true);
        return;
      }
      $("waitEmail").value = "";
      setStatus(status, "You're on the list. We'll email you when the app is out.");
    });
  }

// ---------- Show / Hide button on password boxes (4 Dec 2026) ----------
// Lets people check what they typed before logging in, signing up or
// setting a new password. Adds a small "Show" button inside every password
// box on the page; tapping it switches between dots and plain text.
function addShowPasswordButtons(colour, fontSize) {
  document.querySelectorAll('input[type="password"]').forEach(function (input) {
    if (input.dataset.showToggle) return;
    input.dataset.showToggle = "1";
    var cs = window.getComputedStyle(input);
    var wrap = document.createElement("span");
    wrap.style.position = "relative";
    wrap.style.display = "block";
    wrap.style.marginTop = cs.marginTop;
    wrap.style.marginBottom = cs.marginBottom;
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);
    input.style.marginTop = "0";
    input.style.marginBottom = "0";
    input.style.paddingRight = "60px";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "show-password-btn";
    btn.textContent = "Show";
    btn.setAttribute("aria-label", "Show password");
    btn.setAttribute("aria-pressed", "false");
    var s = btn.style;
    s.position = "absolute";
    s.right = "4px";
    s.top = "50%";
    s.transform = "translateY(-50%)";
    s.background = "none";
    s.border = "0";
    s.padding = "4px 8px";
    s.margin = "0";
    s.cursor = "pointer";
    s.fontFamily = "inherit";
    s.fontSize = fontSize || "13px";
    s.fontWeight = "700";
    s.color = colour || "#3D2A5C";
    s.width = "auto";
    btn.addEventListener("click", function () {
      var show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.textContent = show ? "Hide" : "Show";
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
      btn.setAttribute("aria-pressed", show ? "true" : "false");
      input.focus();
    });
    wrap.appendChild(btn);
  });
}
addShowPasswordButtons("#3D2A5C", "13px");
