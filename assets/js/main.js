/* =====================================================
   Samriddhi — Executive Portfolio · interactions
   ===================================================== */
(function () {
  "use strict";

  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  /* ---- Year ---- */
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---- Nav: scrolled state + progress bar + active link ---- */
  const nav = $("#nav");
  const progress = $("#scrollProgress");
  const navLinkEls = $$(".nav__links a");
  const sections = navLinkEls
    .map((a) => $(a.getAttribute("href")))
    .filter(Boolean);

  function onScroll() {
    const y = window.scrollY;
    nav.classList.toggle("is-scrolled", y > 40);

    const docH = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.width = (docH > 0 ? (y / docH) * 100 : 0) + "%";

    // active link
    let current = "";
    const mid = y + window.innerHeight * 0.35;
    sections.forEach((sec) => {
      if (sec.offsetTop <= mid) current = "#" + sec.id;
    });
    navLinkEls.forEach((a) =>
      a.classList.toggle("is-active", a.getAttribute("href") === current)
    );
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---- Mobile nav toggle ---- */
  const toggle = $("#navToggle");
  const links = $("#navLinks");
  if (toggle && links) {
    toggle.addEventListener("click", () => {
      const open = links.classList.toggle("is-open");
      nav.classList.toggle("is-menu-open", open);
    });
    links.addEventListener("click", (e) => {
      if (e.target.tagName === "A") {
        links.classList.remove("is-open");
        nav.classList.remove("is-menu-open");
      }
    });
  }

  /* ---- Count-up animation ---- */
  function animateCount(el) {
    const target = parseFloat(el.dataset.count);
    if (isNaN(target)) return;
    const decimals = parseInt(el.dataset.decimals || "0", 10);
    const suffix = el.dataset.suffix || "";
    const prefix = el.dataset.prefix || "";
    const dur = 1600;
    const start = performance.now();

    function tick(now) {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
      const val = target * eased;
      el.textContent = prefix + val.toFixed(decimals) + suffix;
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = prefix + target.toFixed(decimals) + suffix;
    }
    requestAnimationFrame(tick);
  }

  /* ---- Progress rings ---- */
  function animateRing(ring) {
    const fill = $(".metric__fill", ring);
    if (!fill) return;
    const value = parseFloat(ring.dataset.value || "0");
    const r = 52;
    const circ = 2 * Math.PI * r; // ~327
    fill.style.strokeDasharray = circ;
    fill.style.strokeDashoffset = circ - (value / 100) * circ;
  }

  /* ---- CGPA bars ---- */
  function animateBar(bar) {
    bar.style.height = bar.dataset.h || "0";
  }

  /* ---- Skill / matrix bars ---- */
  function animateSkill(fill) {
    fill.style.width = fill.dataset.w || "0";
  }

  /* ---- Proficiency meters (5 dots) ---- */
  function animateMeter(meter) {
    const level = Math.max(0, Math.min(5, parseInt(meter.dataset.level || "0", 10)));
    meter.style.setProperty("--fill", level * 16 + "px"); // 16px per dot
    meter.classList.add("is-on");
  }

  /* ---- Intersection observers ---- */
  const io = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const t = entry.target;

        t.classList.add("is-visible");

        // counters inside
        $$("[data-count]", t).forEach(animateCount);
        if (t.matches("[data-count]")) animateCount(t);

        // rings
        $$(".metric__ring", t).forEach(animateRing);
        if (t.matches(".metric__ring")) animateRing(t);

        // cgpa bars
        $$(".cgpa-bar__fill", t).forEach(animateBar);

        // skill bars
        $$(".skill__fill", t).forEach(animateSkill);

        // matrix bars
        $$(".matrix__bar", t).forEach((b) => b.classList.add("is-animated"));

        // proficiency meters
        $$(".meter", t).forEach(animateMeter);
        if (t.matches(".meter")) animateMeter(t);

        obs.unobserve(t);
      });
    },
    { threshold: 0.18, rootMargin: "0px 0px -40px 0px" }
  );

  $$(".reveal").forEach((el) => io.observe(el));

  // Observe standalone animated elements not wrapped in a .reveal
  $$(".metric__ring, .cgpa-bar__fill, .skill__fill, .matrix__bar").forEach((el) => {
    if (!el.closest(".reveal")) io.observe(el);
  });

  /* ---- Hero stat counters (fire on load, above the fold) ---- */
  window.addEventListener("load", () => {
    $$(".hero__stat-num[data-count]").forEach(animateCount);
  });

  /* ---- Gallery: load images if present, else keep gradient placeholder ---- */
  $$(".gallery-item[data-img]").forEach((item) => {
    const src = item.dataset.img;
    if (!src) return;
    const probe = new Image();
    probe.onload = () => {
      item.style.backgroundImage = "url('" + src + "')";
      item.classList.add("has-img");
    };
    probe.src = src;
  });

  /* ---- Editable placeholder links (gentle prompt) ---- */
  $$('[data-edit]').forEach((el) => {
    el.addEventListener("click", (e) => {
      if (el.getAttribute("href") === "#") {
        e.preventDefault();
        console.info(
          "Tip: replace the placeholder in index.html — data-edit=\"" +
            el.dataset.edit + "\" with the real URL."
        );
      }
    });
  });
})();
