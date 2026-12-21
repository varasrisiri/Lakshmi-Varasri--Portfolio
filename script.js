// ========== Theme toggle ==========
const root = document.documentElement;
document.getElementById("themeToggle").addEventListener("click", () => {
  const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
  root.setAttribute("data-theme", next);
  localStorage.setItem("theme", next);
});

// ========== Mobile menu ==========
const menuBtn = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

function setMenu(open) {
  navLinks.classList.toggle("open", open);
  menuBtn.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}

menuBtn.addEventListener("click", () => setMenu(!navLinks.classList.contains("open")));
navLinks.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

// ========== Nav background on scroll ==========
const nav = document.getElementById("nav");
const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 20);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// ========== Active link highlighting ==========
const links = [...navLinks.querySelectorAll("a")];
const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        links.forEach((l) => l.classList.toggle("active", l.getAttribute("href") === `#${entry.target.id}`));
      }
    });
  },
  { rootMargin: "-45% 0px -50% 0px" }
);
document.querySelectorAll("main section[id]").forEach((s) => sectionObserver.observe(s));

// ========== Reveal on scroll ==========
const revealObserver = new IntersectionObserver(
  (entries, obs) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        obs.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);
document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

// =====================================================
// MOTION GRAPHICS
// =====================================================
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Stagger reveal timing for items in grids/lists ----------
document.querySelectorAll(".skills, .projects, .achievements, .timeline").forEach((group) => {
  group.querySelectorAll(":scope > .reveal").forEach((el, i) => {
    el.style.transitionDelay = `${Math.min(i * 90, 450)}ms`;
  });
});

// ---------- Scroll progress bar ----------
const progressEl = document.getElementById("scrollProgress");
function updateProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  progressEl.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
}
window.addEventListener("scroll", updateProgress, { passive: true });
window.addEventListener("resize", updateProgress);
updateProgress();

// ---------- Count-up numbers in About stats ----------
const countObserver = new IntersectionObserver(
  (entries, obs) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      obs.unobserve(entry.target);
      const el = entry.target;
      const target = parseFloat(el.dataset.count);
      const decimals = parseInt(el.dataset.decimals || "0", 10);
      if (reduceMotion) return;
      const duration = 1400;
      const start = performance.now();
      function frame(now) {
        const t = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = (target * eased).toFixed(decimals);
        if (t < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  },
  { threshold: 0.6 }
);
document.querySelectorAll("[data-count]").forEach((el) => countObserver.observe(el));

// ---------- Cursor spotlight on project cards ----------
document.querySelectorAll(".project").forEach((card) => {
  card.addEventListener("pointermove", (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - r.left}px`);
    card.style.setProperty("--my", `${e.clientY - r.top}px`);
  });
});

// ---------- Neural-network canvas in the hero ----------
(function neuralNet() {
  const canvas = document.getElementById("heroCanvas");
  const hero = document.getElementById("home");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let w = 0, h = 0, dpr = 1;
  let nodes = [];
  let color = "37, 99, 235";
  const mouse = { x: -9999, y: -9999 };
  const LINK = 140;     // max distance for a connection
  const MOUSE_R = 170;  // mouse influence radius
  let running = false;
  let rafId = 0;

  function readColor() {
    // Convert the CSS accent colour (#rrggbb) into "r, g, b"
    const hex = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
    const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex);
    if (m) color = `${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)}`;
  }

  function resize() {
    const rect = hero.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = rect.width;
    h = rect.height;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.max(28, Math.min(90, Math.round((w * h) / 15000)));
    nodes = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 1.6 + 1.2,
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);

    for (const n of nodes) {
      // Gentle push away from the cursor
      const dxm = n.x - mouse.x;
      const dym = n.y - mouse.y;
      const dm = Math.hypot(dxm, dym);
      if (dm < MOUSE_R && dm > 0) {
        const f = (1 - dm / MOUSE_R) * 0.6;
        n.x += (dxm / dm) * f;
        n.y += (dym / dm) * f;
      }

      n.x += n.vx;
      n.y += n.vy;
      if (n.x < 0 || n.x > w) n.vx *= -1;
      if (n.y < 0 || n.y > h) n.vy *= -1;
      n.x = Math.max(0, Math.min(w, n.x));
      n.y = Math.max(0, Math.min(h, n.y));
    }

    // Connections between nearby nodes
    ctx.lineWidth = 1;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < LINK) {
          ctx.strokeStyle = `rgba(${color}, ${(1 - d / LINK) * 0.35})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      // Connections to the cursor
      const dm = Math.hypot(a.x - mouse.x, a.y - mouse.y);
      if (dm < MOUSE_R) {
        ctx.strokeStyle = `rgba(${color}, ${(1 - dm / MOUSE_R) * 0.6})`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.stroke();
      }
    }

    // Nodes
    ctx.fillStyle = `rgba(${color}, 0.8)`;
    for (const n of nodes) {
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function loop() {
    draw();
    if (running) rafId = requestAnimationFrame(loop);
  }
  function start() {
    if (running || reduceMotion) return;
    running = true;
    rafId = requestAnimationFrame(loop);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(rafId);
  }

  readColor();
  resize();
  draw(); // draw once immediately (and as the static image for reduced motion)

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { resize(); draw(); }, 150);
  });

  hero.addEventListener("pointermove", (e) => {
    const r = hero.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
  });
  hero.addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; });

  // Re-read the colour when the theme changes
  new MutationObserver(() => { readColor(); draw(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  // Only animate while the hero is on screen and the tab is visible
  let heroVisible = true;
  new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    heroVisible && !document.hidden ? start() : stop();
  }).observe(hero);
  document.addEventListener("visibilitychange", () => {
    heroVisible && !document.hidden ? start() : stop();
  });
})();

// ========== Contact form ==========
// Messages are delivered to your Gmail by Web3Forms (free, no server needed).
// 1. Go to https://web3forms.com, enter lakshmivarasri@gmail.com, click "Create Access Key".
// 2. Copy the key from the email they send you and paste it between the quotes below.
// Until a key is added, the form opens a pre-filled Gmail draft in a new tab instead.
const WEB3FORMS_KEY = "";
const CONTACT_EMAIL = "lakshmivarasri@gmail.com";

const form = document.getElementById("contactForm");
const statusEl = document.getElementById("formStatus");
const submitBtn = form.querySelector('button[type="submit"]');

function setStatus(msg, type) {
  statusEl.textContent = msg;
  statusEl.className = `form__status ${type || ""}`;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  let valid = true;

  form.querySelectorAll(".field input, .field textarea").forEach((field) => {
    const ok = field.value.trim() !== "" && field.checkValidity();
    field.closest(".field").classList.toggle("invalid", !ok);
    if (!ok) valid = false;
  });

  if (!valid) {
    setStatus("Please fill in all fields with a valid email.", "error");
    return;
  }

  const name = form.elements.name.value.trim();
  const email = form.elements.email.value.trim();
  const message = form.elements.message.value.trim();

  // Fallback: no key yet, so open a Gmail draft addressed to you
  if (!WEB3FORMS_KEY) {
    const url =
      "https://mail.google.com/mail/?view=cm&fs=1" +
      `&to=${encodeURIComponent(CONTACT_EMAIL)}` +
      `&su=${encodeURIComponent(`Portfolio contact from ${name}`)}` +
      `&body=${encodeURIComponent(`${message}\n\n— ${name} (${email})`)}`;
    window.open(url, "_blank", "noopener");
    setStatus("A Gmail draft opened in a new tab. Press Send there to deliver your message.", "success");
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "Sending…";
  setStatus("", "");

  try {
    const res = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: WEB3FORMS_KEY,
        subject: `New portfolio message from ${name}`,
        from_name: "Portfolio Contact Form",
        name,
        email,
        message,
        botcheck: form.elements.botcheck.checked,
      }),
    });
    const data = await res.json().catch(() => ({}));

    if (res.ok && data.success) {
      setStatus("Thanks! Your message was sent. I'll reply soon.", "success");
      form.reset();
    } else {
      setStatus(data.message || "Sorry, the message could not be sent. Please email me directly.", "error");
    }
  } catch {
    setStatus("Network error. Please check your connection or email me directly.", "error");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Send message";
  }
});

// ========== Footer year ==========
document.getElementById("year").textContent = new Date().getFullYear();
