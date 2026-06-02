/* =====================================================
   SkillConnect — router, views & handlers
   ===================================================== */
(function () {
  "use strict";

  const app = document.getElementById("app");
  const topnav = document.getElementById("topnav");
  const toastEl = document.getElementById("toast");
  const modalRoot = document.getElementById("modalRoot");

  Store.seedIfEmpty();

  /* ---------- helpers ---------- */
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function toast(msg, type = "ok") {
    toastEl.textContent = msg;
    toastEl.className = "toast toast--show toast--" + type;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => (toastEl.className = "toast"), 2600);
  }

  function go(hash) { location.hash = hash; }

  function initials(name) {
    return (name || "?").trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  }

  function closeModal() { modalRoot.hidden = true; modalRoot.innerHTML = ""; }
  function openModal(html) {
    modalRoot.innerHTML = `<div class="modal__backdrop" data-close></div><div class="modal">${html}</div>`;
    modalRoot.hidden = false;
  }
  modalRoot.addEventListener("click", (e) => {
    if (e.target.dataset.close !== undefined || e.target.id === "modalCancel") closeModal();
  });

  /* ---------- chrome / nav ---------- */
  function renderNav() {
    const me = Store.currentUser();
    const link = (href, label) => `<a href="${href}" data-nav="${href}">${label}</a>`;
    if (me) {
      topnav.innerHTML =
        link("#/home", "Home") +
        link("#/find", "Find Users") +
        link("#/add-skills", "Add Skills") +
        link("#/requests", "Requests") +
        link("#/profile", "Profile") +
        `<div class="notif" id="notifWrap">
           <button class="notif__btn" id="notifBtn" aria-label="Notifications">🔔<span class="notif__badge" id="notifBadge" hidden>0</span></button>
           <div class="notif__panel" id="notifPanel" hidden></div>
         </div>` +
        `<a href="#/logout" class="btn btn--ghost btn--sm">Logout</a>`;
      wireNotif(me);
    } else {
      topnav.innerHTML =
        link("#/home", "Home") +
        `<a href="#/auth" class="btn btn--primary btn--sm">Login / Register</a>`;
    }
    const cur = location.hash || "#/home";
    topnav.querySelectorAll("[data-nav]").forEach((a) =>
      a.classList.toggle("is-active", a.getAttribute("href") === cur)
    );
  }

  /* ---- Notifications UI ---- */
  function wireNotif(me) {
    const btn = document.getElementById("notifBtn");
    const panel = document.getElementById("notifPanel");
    const badge = document.getElementById("notifBadge");
    if (!btn) return;
    const count = Store.unreadCount(me.id);
    if (count > 0) { badge.textContent = count > 9 ? "9+" : String(count); badge.hidden = false; }
    else badge.hidden = true;

    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const opening = panel.hidden;
      panel.hidden = !opening;
      if (opening) fillNotif(me, panel);
    });
    panel.addEventListener("click", (e) => {
      const item = e.target.closest("[data-href]");
      if (item) { panel.hidden = true; go(item.dataset.href); }
    });
  }
  function fillNotif(me, panel) {
    const items = Store.notifications(me.id);
    panel.innerHTML =
      `<div class="notif__head">Notifications</div>` +
      (items.length
        ? items.slice(0, 12).map((n) =>
            `<button class="notif__item ${n.read ? "" : "is-unread"}" data-href="${n.href}">
               <span class="notif__ic">${n.icon}</span><span>${esc(n.text)}</span></button>`).join("")
        : `<div class="notif__empty">You're all caught up 🎉</div>`);
    Store.markRead(me.id, items.map((n) => n.id));
    const badge = document.getElementById("notifBadge");
    if (badge) badge.hidden = true;
  }
  // close the panel on outside click (installed once)
  document.addEventListener("click", (e) => {
    const wrap = document.getElementById("notifWrap");
    const panel = document.getElementById("notifPanel");
    if (panel && !panel.hidden && wrap && !wrap.contains(e.target)) panel.hidden = true;
  });

  // mobile menu
  document.getElementById("hamburger").addEventListener("click", () =>
    topnav.classList.toggle("is-open"));
  topnav.addEventListener("click", (e) => {
    if (e.target.tagName === "A") topnav.classList.remove("is-open");
  });

  // reset demo data
  document.getElementById("resetBtn").addEventListener("click", () => {
    if (confirm("Reset all SkillConnect demo data? This clears users, skills and requests.")) {
      Store.resetAll();
      Store.logout();
      toast("Demo data reset.");
      go("#/home");
      route();
    }
  });

  /* ---------- auth guard ---------- */
  function requireAuth() {
    if (!Store.currentUser()) {
      toast("Please log in first.", "warn");
      go("#/auth");
      return false;
    }
    return true;
  }

  /* =====================================================
     VIEWS
     ===================================================== */

  /* ----- Home ----- */
  function viewHome() {
    const me = Store.currentUser();
    const totalUsers = Store.getUsers().length;
    const totalSkills = Store.getSkills().length;
    app.innerHTML = `
      <section class="hero">
        <div class="hero__text">
          <span class="pill">Teach · Learn · Connect</span>
          <h1>Swap skills with people<br>who want exactly what <em>you</em> offer.</h1>
          <p class="lead">List what you can teach and what you want to learn. SkillConnect finds the perfect match and lets you send a swap request — no money, just knowledge.</p>
          <div class="hero__cta">
            ${me
              ? `<a href="#/find" class="btn btn--primary btn--lg">Find your match</a>
                 <a href="#/add-skills" class="btn btn--ghost btn--lg">Add skills</a>`
              : `<a href="#/auth" class="btn btn--primary btn--lg">Get started — it's free</a>
                 <a href="#/find" class="btn btn--ghost btn--lg">Browse users</a>`}
          </div>
          <div class="stat-row">
            <div><b>${totalUsers}</b><span>Members</span></div>
            <div><b>${totalSkills}</b><span>Skills</span></div>
            <div><b>1-for-1</b><span>Fair swaps</span></div>
          </div>
        </div>
        <div class="hero__art">
          <div class="swap-card">
            <div class="swap-card__row"><span class="ava ava--a">S</span><div><b>Samriddhi</b><small>teaches Canva · wants Excel</small></div></div>
            <div class="swap-card__arrow">⇄</div>
            <div class="swap-card__row"><span class="ava ava--b">S</span><div><b>Sanvi</b><small>teaches Excel · wants Canva</small></div></div>
            <div class="swap-card__match">Perfect swap ✓</div>
          </div>
        </div>
      </section>

      <section class="how">
        <h2>How it works</h2>
        <div class="how__grid">
          <div class="how__step"><span class="how__n">1</span><h3>Create a profile</h3><p>Sign up in seconds and tell people a little about you.</p></div>
          <div class="how__step"><span class="how__n">2</span><h3>Add your skills</h3><p>List what you can <b>teach</b> and what you want to <b>learn</b>.</p></div>
          <div class="how__step"><span class="how__n">3</span><h3>Find a match</h3><p>We highlight people who want what you offer — and offer what you want.</p></div>
          <div class="how__step"><span class="how__n">4</span><h3>Send a swap</h3><p>Request a swap; they accept and you start learning together.</p></div>
        </div>
      </section>`;
  }

  /* ----- Auth (Login / Register) ----- */
  function viewAuth() {
    if (Store.currentUser()) { go("#/profile"); return; }
    app.innerHTML = `
      <section class="auth">
        <div class="auth__tabs">
          <button class="auth__tab is-active" data-tab="login">Login</button>
          <button class="auth__tab" data-tab="register">Register</button>
        </div>

        <form class="auth__form" id="loginForm">
          <h2>Welcome back</h2>
          <label>Email<input type="email" name="email" required placeholder="you@example.com"></label>
          <label>Password<input type="password" name="password" required placeholder="••••••••"></label>
          <button class="btn btn--primary btn--block" type="submit">Login</button>
          <p class="muted small">Try the demo: <b>samriddhi@demo.com</b> / <b>demo123</b></p>
        </form>

        <form class="auth__form" id="registerForm" hidden>
          <h2>Create your account</h2>
          <label>Full name<input name="name" required placeholder="Your name"></label>
          <label>Email<input type="email" name="email" required placeholder="you@example.com"></label>
          <label>Password<input type="password" name="password" required minlength="4" placeholder="At least 4 characters"></label>
          <label>Location <span class="muted small">(optional)</span><input name="location" placeholder="City"></label>
          <label>Short bio <span class="muted small">(optional)</span><textarea name="bio" rows="2" placeholder="One line about you"></textarea></label>
          <button class="btn btn--primary btn--block" type="submit">Create account</button>
        </form>
      </section>`;

    const tabs = app.querySelectorAll(".auth__tab");
    const loginForm = app.querySelector("#loginForm");
    const registerForm = app.querySelector("#registerForm");
    tabs.forEach((t) => t.addEventListener("click", () => {
      tabs.forEach((x) => x.classList.remove("is-active"));
      t.classList.add("is-active");
      const isLogin = t.dataset.tab === "login";
      loginForm.hidden = !isLogin;
      registerForm.hidden = isLogin;
    }));

    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const f = new FormData(loginForm);
      try {
        const u = Store.login(f.get("email"), f.get("password"));
        toast(`Welcome back, ${u.name}!`);
        go("#/profile");
      } catch (err) { toast(err.message, "warn"); }
    });

    registerForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const f = new FormData(registerForm);
      try {
        const u = Store.registerUser({
          name: f.get("name"), email: f.get("email"), password: f.get("password"),
          location: f.get("location"), bio: f.get("bio"),
        });
        Store.login(u.email, f.get("password"));
        toast("Account created — let's add some skills!");
        go("#/add-skills");
      } catch (err) { toast(err.message, "warn"); }
    });
  }

  /* ----- Profile ----- */
  function viewProfile() {
    if (!requireAuth()) return;
    const me = Store.currentUser();
    const teach = Store.getUserSkillsByType(me.id, "teach");
    const learn = Store.getUserSkillsByType(me.id, "learn");
    const { incoming, outgoing } = Store.swapsFor(me.id);
    const pendingIn = incoming.filter((s) => s.status === "pending").length;

    const tagList = (rows, cls) => rows.length
      ? rows.map((r) => `<span class="tag tag--${cls}">${esc(r.skill.name)}${cls === "teach" && r.level ? ` <small class="lvl-badge">${esc(r.level)}</small>` : ""}</span>`).join("")
      : `<span class="muted small">None yet</span>`;

    app.innerHTML = `
      <section class="profile">
        <div class="profile__head">
          <span class="ava ava--lg">${initials(me.name)}</span>
          <div>
            <h1>${esc(me.name)}</h1>
            <p class="muted">${esc(me.email)}${me.location ? " · " + esc(me.location) : ""}</p>
            ${me.bio ? `<p class="bio">${esc(me.bio)}</p>` : ""}
          </div>
          <button class="btn btn--ghost btn--sm" id="editBtn">Edit profile</button>
        </div>

        <div class="cards2">
          <div class="card">
            <div class="card__head"><h3>✋ I can teach</h3><a href="#/add-skills" class="link-btn">＋ Add</a></div>
            <div class="tags">${tagList(teach, "teach")}</div>
          </div>
          <div class="card">
            <div class="card__head"><h3>🎯 I want to learn</h3><a href="#/add-skills" class="link-btn">＋ Add</a></div>
            <div class="tags">${tagList(learn, "learn")}</div>
          </div>
        </div>

        <div class="card">
          <div class="card__head"><h3>🔁 My swap activity</h3><a href="#/requests" class="link-btn">View all</a></div>
          <div class="mini-stats">
            <div><b>${pendingIn}</b><span>Pending incoming</span></div>
            <div><b>${outgoing.length}</b><span>Requests sent</span></div>
            <div><b>${incoming.length + outgoing.length}</b><span>Total swaps</span></div>
          </div>
        </div>
      </section>`;

    app.querySelector("#editBtn").addEventListener("click", () => openEditProfile(me));
  }

  function openEditProfile(me) {
    openModal(`
      <h3>Edit profile</h3>
      <form id="editForm" class="auth__form auth__form--bare">
        <label>Full name<input name="name" value="${esc(me.name)}" required></label>
        <label>Location<input name="location" value="${esc(me.location)}"></label>
        <label>Short bio<textarea name="bio" rows="3">${esc(me.bio)}</textarea></label>
        <div class="modal__actions modal__actions--split">
          <button type="button" class="btn btn--danger" id="deleteAcct">Delete account</button>
          <span class="spacer"></span>
          <button type="button" class="btn btn--ghost" id="modalCancel">Cancel</button>
          <button type="submit" class="btn btn--primary">Save</button>
        </div>
      </form>`);
    modalRoot.querySelector("#editForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      Store.updateUser(me.id, { name: f.get("name").trim(), location: f.get("location").trim(), bio: f.get("bio").trim() });
      closeModal(); toast("Profile updated."); renderNav(); viewProfile();
    });
    modalRoot.querySelector("#deleteAcct").addEventListener("click", () => {
      if (confirm("Delete your account? This permanently removes your profile, skills, swaps and messages. This cannot be undone.")) {
        Store.deleteUser(me.id);
        closeModal(); toast("Account deleted."); renderNav(); go("#/home"); route();
      }
    });
  }

  /* ----- Add Skills ----- */
  function viewAddSkills() {
    if (!requireAuth()) return;
    const me = Store.currentUser();
    const skills = Store.getSkills().slice().sort((a, b) => a.name.localeCompare(b.name));
    const options = skills.map((s) => `<option value="${esc(s.name)}">`).join("");

    const levelOptions = (sel) =>
      Store.LEVELS.map((l) => `<option ${l === sel ? "selected" : ""}>${l}</option>`).join("");

    const renderRows = (type) => {
      const rows = Store.getUserSkillsByType(me.id, type);
      if (!rows.length) return `<span class="muted small">Nothing yet — add one above.</span>`;
      return rows.map((r) => {
        if (type === "teach") {
          return `<span class="tag tag--teach tag--withlvl">${esc(r.skill.name)}
            <select class="tag__lvl" data-level-row="${r.id}" title="Proficiency">${levelOptions(r.level)}</select>
            <button class="tag__x" data-remove="${r.id}" title="Remove">×</button></span>`;
        }
        return `<span class="tag tag--learn">${esc(r.skill.name)}<button class="tag__x" data-remove="${r.id}" title="Remove">×</button></span>`;
      }).join("");
    };

    app.innerHTML = `
      <section class="addskills">
        <header class="page-head">
          <h1>Add your skills</h1>
          <p class="muted">List what you can teach and what you'd like to learn. Pick from the list or type your own.</p>
        </header>

        <datalist id="skillList">${options}</datalist>

        <div class="cards2">
          <div class="card">
            <div class="card__head"><h3>✋ I can teach</h3></div>
            <form class="addrow" data-type="teach">
              <input list="skillList" name="skill" placeholder="e.g. Canva" required>
              <select name="level" class="lvl-select" title="Your level">${levelOptions("Intermediate")}</select>
              <button class="btn btn--primary" type="submit">Add</button>
            </form>
            <div class="tags" id="teachTags">${renderRows("teach")}</div>
          </div>

          <div class="card">
            <div class="card__head"><h3>🎯 I want to learn</h3></div>
            <form class="addrow" data-type="learn">
              <input list="skillList" name="skill" placeholder="e.g. Power BI" required>
              <button class="btn btn--accent" type="submit">Add</button>
            </form>
            <div class="tags" id="learnTags">${renderRows("learn")}</div>
          </div>
        </div>

        <div class="addskills__foot">
          <a href="#/find" class="btn btn--primary btn--lg">Find matches →</a>
        </div>
      </section>`;

    const refresh = () => {
      app.querySelector("#teachTags").innerHTML = renderRows("teach");
      app.querySelector("#learnTags").innerHTML = renderRows("learn");
    };

    app.querySelectorAll(".addrow").forEach((form) =>
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const type = form.dataset.type;
        const val = form.skill.value.trim();
        if (!val) return;
        const cat = (Store.getSkills().find((s) => s.name.toLowerCase() === val.toLowerCase()) || {}).category || "Other";
        const level = form.level ? form.level.value : null;
        const added = Store.addUserSkill(me.id, val, type, cat, level);
        form.reset();
        toast(added ? `Added “${val}”.` : `“${val}” is already in your list.`, added ? "ok" : "warn");
        refresh();
      })
    );

    const section = app.querySelector(".addskills");
    // remove a skill (delegated on the freshly-rendered section → no listener stacking)
    section.addEventListener("click", (e) => {
      const id = e.target.dataset.remove;
      if (!id) return;
      Store.removeUserSkill(id);
      refresh();
      toast("Removed.");
    });
    // change proficiency level on a teach skill
    section.addEventListener("change", (e) => {
      const id = e.target.dataset.levelRow;
      if (!id) return;
      Store.updateUserSkillLevel(id, e.target.value);
      toast("Level updated.");
    });
  }

  /* ----- Find Users ----- */
  function viewFind() {
    const me = Store.currentUser();
    app.innerHTML = `
      <section class="find">
        <header class="page-head">
          <h1>Find users</h1>
          <p class="muted">${me ? "People are ranked by how well they match your skills." : "Log in and add skills to see your matches highlighted."}</p>
          <input id="searchBox" class="search" type="search" placeholder="Search by name or skill…">
        </header>
        <div id="userList" class="user-grid"></div>
      </section>`;

    const listEl = app.querySelector("#userList");
    const searchBox = app.querySelector("#searchBox");

    function cardFor(u) {
      const teach = Store.getUserSkillsByType(u.id, "teach");
      const learn = Store.getUserSkillsByType(u.id, "learn");
      let badge = "";
      let m = { level: "none" };
      if (me && u.id !== me.id) {
        m = Store.matchInfo(me.id, u.id);
        if (m.level === "perfect") badge = `<span class="match match--perfect">★ Perfect swap</span>`;
        else if (m.level === "partial") badge = `<span class="match match--partial">◐ Partial match</span>`;
      }
      const tags = (rows, cls) => rows.length
        ? rows.map((r) => `<span class="tag tag--${cls} tag--sm">${esc(r.skill.name)}${cls === "teach" && r.level ? ` <small class="lvl-badge">${esc(r.level)}</small>` : ""}</span>`).join("")
        : `<span class="muted small">—</span>`;

      const canRequest = me && u.id !== me.id;
      return `
        <article class="user-card ${m.level === "perfect" ? "user-card--perfect" : ""}">
          <div class="user-card__top">
            <span class="ava">${initials(u.name)}</span>
            <div><b>${esc(u.name)}</b><small class="muted">${esc(u.location || "—")}</small></div>
            ${badge}
          </div>
          <div class="user-card__row"><span class="lbl lbl--teach">Teaches</span><div class="tags">${tags(teach, "teach")}</div></div>
          <div class="user-card__row"><span class="lbl lbl--learn">Wants</span><div class="tags">${tags(learn, "learn")}</div></div>
          ${canRequest
            ? `<button class="btn btn--primary btn--block btn--sm" data-swap="${u.id}">Send swap request</button>`
            : (me ? `<span class="muted small center">This is you</span>` : `<a href="#/auth" class="btn btn--ghost btn--block btn--sm">Login to connect</a>`)}
        </article>`;
    }

    function render(filter = "") {
      const q = filter.trim().toLowerCase();
      let users = Store.getUsers();

      // rank by match level when logged in
      const rank = { perfect: 0, partial: 1, none: 2 };
      if (me) {
        users = users.slice().sort((a, b) => {
          if (a.id === me.id) return 1; if (b.id === me.id) return -1;
          return rank[Store.matchInfo(me.id, a.id).level] - rank[Store.matchInfo(me.id, b.id).level];
        });
      }
      if (q) {
        users = users.filter((u) => {
          if (u.name.toLowerCase().includes(q) || (u.location || "").toLowerCase().includes(q)) return true;
          const all = [...Store.getUserSkillsByType(u.id, "teach"), ...Store.getUserSkillsByType(u.id, "learn")];
          return all.some((r) => r.skill.name.toLowerCase().includes(q));
        });
      }
      listEl.innerHTML = users.length
        ? users.map(cardFor).join("")
        : `<p class="empty">No users found${q ? ` for “${esc(filter)}”` : ""}.</p>`;
    }

    searchBox.addEventListener("input", () => render(searchBox.value));
    listEl.addEventListener("click", (e) => {
      const toId = e.target.dataset.swap;
      if (toId) openSwapModal(toId);
    });
    render();
  }

  /* ----- Swap request modal ----- */
  function openSwapModal(toUserId) {
    if (!requireAuth()) return;
    const me = Store.currentUser();
    const them = Store.getUserById(toUserId);
    const myTeach = Store.getUserSkillsByType(me.id, "teach");
    const theirTeach = Store.getUserSkillsByType(toUserId, "teach");
    const m = Store.matchInfo(me.id, toUserId);

    if (!myTeach.length) {
      toast("Add a skill you can teach first.", "warn");
      go("#/add-skills"); return;
    }
    if (!theirTeach.length) { toast(`${them.name} hasn't listed anything to teach yet.`, "warn"); return; }

    const opt = (rows, preferIds) => rows.map((r) =>
      `<option value="${r.skill.id}" ${preferIds.includes(r.skill.id) ? "selected" : ""}>${esc(r.skill.name)}</option>`).join("");

    openModal(`
      <h3>Swap request to ${esc(them.name)}</h3>
      <form id="swapForm" class="auth__form auth__form--bare">
        <label>You teach them
          <select name="offer">${opt(myTeach, m.iCanTeachThem)}</select>
        </label>
        <label>They teach you
          <select name="want">${opt(theirTeach, m.theyCanTeachMe)}</select>
        </label>
        <div class="modal__actions">
          <button type="button" class="btn btn--ghost" id="modalCancel">Cancel</button>
          <button type="submit" class="btn btn--primary">Send request</button>
        </div>
      </form>`);

    modalRoot.querySelector("#swapForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      Store.createSwap({
        fromUserId: me.id, toUserId,
        offerSkillId: f.get("offer"), wantSkillId: f.get("want"),
      });
      closeModal();
      toast(`Swap request sent to ${them.name}!`);
    });
  }

  /* ----- Swap Requests ----- */
  function viewRequests() {
    if (!requireAuth()) return;
    const me = Store.currentUser();
    const { incoming, outgoing } = Store.swapsFor(me.id);

    const statusPill = (s) => `<span class="status status--${s}">${s}</span>`;

    const incomingRow = (s) => {
      const from = Store.getUserById(s.fromUserId);
      return `<div class="req">
        <div class="req__people"><span class="ava ava--sm">${initials(from?.name)}</span><b>${esc(from?.name || "User")}</b> wants to swap</div>
        <div class="req__deal">
          <span class="tag tag--teach tag--sm">They give: ${esc(Store.skillName(s.offerSkillId))}</span>
          <span class="req__arrow">⇄</span>
          <span class="tag tag--learn tag--sm">You give: ${esc(Store.skillName(s.wantSkillId))}</span>
        </div>
        <div class="req__foot">
          ${s.status === "pending"
            ? `<button class="btn btn--primary btn--sm" data-accept="${s.id}">Accept</button>
               <button class="btn btn--ghost btn--sm" data-reject="${s.id}">Reject</button>`
            : `${statusPill(s.status)}${s.status === "accepted" ? ` <a class="btn btn--accent btn--sm" href="#/chat/${s.id}">💬 Message</a>` : ""}`}
        </div>
      </div>`;
    };

    const outgoingRow = (s) => {
      const to = Store.getUserById(s.toUserId);
      return `<div class="req">
        <div class="req__people"><span class="ava ava--sm">${initials(to?.name)}</span>To <b>${esc(to?.name || "User")}</b></div>
        <div class="req__deal">
          <span class="tag tag--teach tag--sm">You give: ${esc(Store.skillName(s.offerSkillId))}</span>
          <span class="req__arrow">⇄</span>
          <span class="tag tag--learn tag--sm">They give: ${esc(Store.skillName(s.wantSkillId))}</span>
        </div>
        <div class="req__foot">${statusPill(s.status)}${s.status === "accepted" ? ` <a class="btn btn--accent btn--sm" href="#/chat/${s.id}">💬 Message</a>` : ""}</div>
      </div>`;
    };

    app.innerHTML = `
      <section class="requests">
        <header class="page-head"><h1>Swap requests</h1></header>
        <div class="cards2">
          <div class="card">
            <div class="card__head"><h3>📥 Incoming</h3><span class="muted small">${incoming.length}</span></div>
            ${incoming.length ? incoming.slice().reverse().map(incomingRow).join("") : `<p class="empty">No incoming requests.</p>`}
          </div>
          <div class="card">
            <div class="card__head"><h3>📤 Sent</h3><span class="muted small">${outgoing.length}</span></div>
            ${outgoing.length ? outgoing.slice().reverse().map(outgoingRow).join("") : `<p class="empty">You haven't sent any requests. <a href="#/find">Find users →</a></p>`}
          </div>
        </div>
      </section>`;

    app.querySelector(".requests").addEventListener("click", (e) => {
      const a = e.target.dataset.accept, r = e.target.dataset.reject;
      if (a) { Store.setSwapStatus(a, "accepted"); toast("Swap accepted! 🎉"); viewRequests(); }
      else if (r) { Store.setSwapStatus(r, "rejected"); toast("Request rejected."); viewRequests(); }
    });
  }

  /* ----- Chat (for a swap) ----- */
  function viewChat(swapId) {
    if (!requireAuth()) return;
    const me = Store.currentUser();
    const swap = Store.getSwapById(swapId);
    if (!swap || (swap.fromUserId !== me.id && swap.toUserId !== me.id)) {
      toast("Conversation not found.", "warn"); go("#/requests"); return;
    }
    const otherId = swap.fromUserId === me.id ? swap.toUserId : swap.fromUserId;
    const other = Store.getUserById(otherId);
    const youGive = swap.fromUserId === me.id ? swap.offerSkillId : swap.wantSkillId;
    const theyGive = swap.fromUserId === me.id ? swap.wantSkillId : swap.offerSkillId;

    const bubbles = () => {
      const msgs = Store.messagesForSwap(swapId);
      if (!msgs.length) return `<p class="empty">No messages yet. Say hi 👋</p>`;
      return msgs.map((m) => {
        const mine = m.fromUserId === me.id;
        let t = ""; try { t = new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); } catch {}
        return `<div class="bubble ${mine ? "bubble--me" : ""}"><p>${esc(m.body)}</p><time>${t}</time></div>`;
      }).join("");
    };

    app.innerHTML = `
      <section class="chat">
        <header class="chat__head">
          <a href="#/requests" class="link-btn chat__back">← Back</a>
          <span class="ava ava--sm">${initials(other?.name)}</span>
          <div class="chat__who">
            <b>${esc(other?.name || "User")}</b>
            <small class="muted">You give ${esc(Store.skillName(youGive))} · They give ${esc(Store.skillName(theyGive))}</small>
          </div>
          ${swap.status !== "accepted" ? `<span class="status status--${swap.status}">${swap.status}</span>` : ""}
        </header>
        <div class="chat__body" id="chatBody">${bubbles()}</div>
        <form class="chat__compose" id="chatForm">
          <input name="msg" placeholder="Type a message…" autocomplete="off" required>
          <button class="btn btn--primary" type="submit">Send</button>
        </form>
      </section>`;

    const body = app.querySelector("#chatBody");
    body.scrollTop = body.scrollHeight;
    app.querySelector("#chatForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = e.target.msg;
      if (!inp.value.trim()) return;
      Store.addMessage(swapId, me.id, inp.value);
      inp.value = "";
      body.innerHTML = bubbles();
      body.scrollTop = body.scrollHeight;
    });
  }

  /* =====================================================
     ROUTER
     ===================================================== */
  const routes = {
    "/home": viewHome,
    "/auth": viewAuth,
    "/profile": viewProfile,
    "/add-skills": viewAddSkills,
    "/find": viewFind,
    "/requests": viewRequests,
  };

  function route() {
    const path = (location.hash || "#/home").slice(1);
    if (path === "/logout") {
      Store.logout(); toast("Logged out."); renderNav(); go("#/home"); return;
    }
    window.scrollTo(0, 0);
    if (path.startsWith("/chat/")) {
      viewChat(decodeURIComponent(path.slice(6)));
      renderNav();
      return;
    }
    const view = routes[path] || viewHome;
    view();
    renderNav();
  }

  window.addEventListener("hashchange", route);
  // Scripts load at end of <body>, so #app/#topnav already exist — init now.
  renderNav();
  route();
})();
