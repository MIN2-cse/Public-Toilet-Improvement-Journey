/* ============================================================
   Smart Toilet Cleaning System — shared site script
   Cinematic intro · nav · GSAP motion · interactions
   No inline handlers, no third-party scripts.
   ============================================================ */
(() => {
  "use strict";

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gsap = window.gsap;
  const st = window.ScrollTrigger;
  const motionOK = !prefersReduced && !!gsap;

  if (motionOK) {
    document.documentElement.classList.add("gsap");
    if (st) gsap.registerPlugin(st);
  } else {
    document.documentElement.classList.add("no-motion");
  }

  /* ---------- mobile nav ---------- */
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");
  if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    navLinks.querySelectorAll("a").forEach((a) =>
      a.addEventListener("click", () => {
        navLinks.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      })
    );
  }

  /* ---------- scroll helpers ---------- */
  const progress = document.getElementById("scrollProgress");
  const nav = document.getElementById("siteNav");
  const toTop = document.getElementById("toTop");

  function onScroll() {
    const y = window.scrollY || document.documentElement.scrollTop;
    const h = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.width = (h > 0 ? (y / h) * 100 : 0) + "%";
    if (nav) nav.classList.toggle("scrolled", y > 40);
    if (toTop) toTop.classList.toggle("show", y > 620);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  if (toTop)
    toTop.addEventListener("click", () =>
      window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" })
    );

  /* ---------- reveal animations ---------- */
  if (motionOK) {
    document.querySelectorAll("[data-reveal]").forEach((el) => {
      gsap.fromTo(
        el,
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          ease: "power3.out",
          delay: parseFloat(el.dataset.delay || 0),
          scrollTrigger: st ? { trigger: el, start: "top 88%", once: true } : undefined
        }
      );
    });
  } else if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));
  } else {
    document.querySelectorAll("[data-reveal]").forEach((el) => el.classList.add("in"));
  }

  /* ---------- idea page: the decision rule, live ---------- */
  const ideaStage = document.getElementById("ideaStage");
  const ruleOut = document.getElementById("ruleOut");
  if (ideaStage && ruleOut) {
    const state = { person: false, door: true, water: true };
    const layer = (name) => ideaStage.querySelector('[data-layer="' + name + '"]');
    const layers = { sense: layer("sense"), decide: layer("decide"), clean: layer("clean") };

    const paintRule = () => {
      ideaStage.querySelectorAll(".sw").forEach((btn) => {
        const on = Boolean(state[btn.dataset.rule]);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        const word = btn.querySelector("em");
        if (word) word.textContent = on ? "Yes" : "No";
      });

      const spray = !state.person && state.door && state.water;
      let reason = "nobody is inside and the tank has water, so the timed wash may run.";
      if (state.person) reason = "someone is inside, so the valve stays closed until the room is empty.";
      else if (!state.door) reason = "the door is open, so the room may not be empty yet.";
      else if (!state.water) reason = "the tank is low, so the pump is blocked to avoid a dry run.";

      ruleOut.className = "rule-out " + (spray ? "is-spray" : "is-hold");
      ruleOut.innerHTML = "<b>" + (spray ? "Spray" : "Hold") + "</b> &mdash; " + reason;

      if (layers.sense) layers.sense.classList.add("is-active");
      if (layers.decide) {
        layers.decide.classList.toggle("is-active", spray);
        layers.decide.classList.toggle("is-held", !spray);
      }
      if (layers.clean) {
        layers.clean.classList.toggle("is-active", spray);
        layers.clean.classList.toggle("is-held", false);
      }
    };

    ideaStage.querySelectorAll(".sw").forEach((btn) => {
      btn.addEventListener("click", () => {
        state[btn.dataset.rule] = !state[btn.dataset.rule];
        paintRule();
      });
    });

    paintRule();
  }

  /* ---------- heading mask reveal ---------- */
  if (motionOK && st) {
    document.querySelectorAll(".section h2, .page-hero h1").forEach((h) => {
      if (h.hasAttribute("data-reveal")) return;
      gsap.from(h, {
        clipPath: "inset(0 0 100% 0)",
        y: 20,
        duration: 1,
        ease: "power3.out",
        scrollTrigger: { trigger: h, start: "top 88%", once: true }
      });
    });
  }

  /* ---------- parallax ---------- */
  if (motionOK && st) {
    document.querySelectorAll(".team-photo, .photo-frame, .fieldcompare, .scene-shell").forEach((el) => {
      gsap.to(el, {
        yPercent: -5,
        ease: "none",
        scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true }
      });
    });
  }

  /* ---------- spotlight cursor glow on cards ---------- */
  const spotEls = document.querySelectorAll(".card, .session-card, .person, .panel, .stat, .insight, .step, .workflow-step");
  if (!window.matchMedia("(pointer: coarse)").matches) {
    spotEls.forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", e.clientX - r.left + "px");
        el.style.setProperty("--my", e.clientY - r.top + "px");
      });
    });
  }

  /* ---------- 3D tilt ---------- */
  if (motionOK && !window.matchMedia("(pointer: coarse)").matches) {
    document.querySelectorAll("[data-tilt]").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const dx = (e.clientX - r.left) / r.width - 0.5;
        const dy = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(card, {
          rotateX: -dy * 4,
          rotateY: dx * 5,
          y: -4,
          transformPerspective: 900,
          duration: 0.4,
          ease: "power2.out"
        });
      });
      card.addEventListener("pointerleave", () =>
        gsap.to(card, { rotateX: 0, rotateY: 0, y: 0, duration: 0.6, ease: "power3.out" })
      );
    });
  }

  /* ---------- animated counters ---------- */
  function animateCount(el) {
    const target = parseInt(el.dataset.count, 10) || 0;
    const final = target.toLocaleString("en-IN");
    if (!motionOK) {
      el.textContent = final;
      return;
    }
    const state = { v: 0 };
    gsap.to(state, {
      v: target,
      duration: 1.5,
      ease: "power2.out",
      onUpdate: () => {
        el.textContent = Math.round(state.v).toLocaleString("en-IN");
      },
      onComplete: () => {
        el.textContent = final;
      }
    });
  }
  // The final numbers already sit in the HTML. We only animate them once a real
  // visitor interacts, so crawlers, link previews and no-JS readers always see
  // the true values instead of a mid-animation frame.
  const counters = document.querySelectorAll("[data-count]");
  const queued = new Set();
  let engaged = false;

  function runCounters() {
    queued.forEach((el) => animateCount(el));
    queued.clear();
  }

  if ("IntersectionObserver" in window) {
    const cio = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          cio.unobserve(e.target);
          if (engaged) animateCount(e.target);
          else queued.add(e.target);
        });
      },
      { threshold: 0.4 }
    );
    counters.forEach((el) => cio.observe(el));
  }

  if (motionOK) {
    const engage = () => {
      if (engaged) return;
      engaged = true;
      runCounters();
    };
    ["pointermove", "scroll", "touchstart", "keydown", "wheel"].forEach((ev) =>
      window.addEventListener(ev, engage, { once: true, passive: true })
    );
  }

  /* ---------- progress bars ---------- */
  const bars = document.querySelectorAll(".bar");
  if ("IntersectionObserver" in window) {
    const bio = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            bio.unobserve(e.target);
          }
        });
      },
      { threshold: 0.4 }
    );
    bars.forEach((el) => bio.observe(el));
  } else {
    bars.forEach((el) => el.classList.add("in"));
  }

  /* ---------- diagram line-draw ---------- */
  const diagram = document.querySelector(".diagram-svg");
  if (motionOK && st && diagram) {
    const strokable = Array.from(diagram.querySelectorAll("path, line, polyline, circle, rect")).filter(
      (el) => (el.getAttribute("fill") || "none") === "none" && (el.getAttribute("stroke") || "none") !== "none"
    );
    strokable.forEach((el) => {
      if (typeof el.getTotalLength !== "function") return;
      const len = el.getTotalLength();
      if (!len) return;
      gsap.set(el, { strokeDasharray: len, strokeDashoffset: len });
    });
    gsap.to(strokable, {
      strokeDashoffset: 0,
      duration: 1.5,
      stagger: 0.012,
      ease: "power2.out",
      scrollTrigger: { trigger: diagram, start: "top 82%", once: true }
    });
    const filled = Array.from(diagram.querySelectorAll("rect, circle, path")).filter(
      (el) => (el.getAttribute("fill") || "none") !== "none"
    );
    gsap.from(filled, {
      opacity: 0,
      duration: 0.9,
      stagger: 0.01,
      scrollTrigger: { trigger: diagram, start: "top 82%", once: true }
    });
  }

  /* ---------- before / after compare slider ---------- */
  const slider = document.getElementById("slider");
  const cleanImg = document.getElementById("cleanImg");
  const compare = document.getElementById("compare");
  const handle = document.getElementById("compareHandle");
  if (slider && cleanImg) {
    const updateCompare = () => {
      cleanImg.style.clipPath = `inset(0 0 0 ${slider.value}%)`;
      if (handle) handle.style.left = slider.value + "%";
    };
    slider.addEventListener("input", updateCompare);
    updateCompare();

    if (!prefersReduced) {
      let hinted = false;
      const hint = window.setInterval(() => {
        if (hinted) return;
        slider.value = Math.round(50 + Math.sin(Date.now() / 600) * 10);
        updateCompare();
      }, 50);
      const stopHint = () => {
        hinted = true;
        window.clearInterval(hint);
      };
      slider.addEventListener("pointerdown", stopHint, { once: true });
      slider.addEventListener("keydown", stopHint, { once: true });
      window.setTimeout(() => {
        hinted = true;
        window.clearInterval(hint);
      }, 6000);
    }

    if (compare) {
      let dragging = false;
      const move = (e) => {
        const r = compare.getBoundingClientRect();
        const pct = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100));
        slider.value = Math.round(pct);
        updateCompare();
      };
      compare.addEventListener("pointerdown", (e) => {
        if (e.target === slider) return;
        dragging = true;
        compare.setPointerCapture(e.pointerId);
        move(e);
      });
      compare.addEventListener("pointermove", (e) => {
        if (dragging) move(e);
      });
      compare.addEventListener("pointerup", () => (dragging = false));
      compare.addEventListener("pointercancel", () => (dragging = false));
    }
  }

  /* ---------- image fallbacks (no inline handlers) ---------- */
  document.querySelectorAll("img[data-fallback]").forEach((img) => {
    const swap = () => {
      const fb = img.dataset.fallback;
      if (fb && !img.src.endsWith(fb)) img.src = fb;
    };
    img.addEventListener("error", swap, { once: true });
    if (img.complete && img.naturalWidth === 0) swap();
  });

  /* ---------- page transition veil ---------- */
  const veil = document.getElementById("pageVeil");
  if (veil) {
    window.addEventListener("pageshow", () => veil.classList.remove("show"));
    document.addEventListener("click", (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest("a");
      if (!a) return;
      const href = a.getAttribute("href");
      if (!href || a.target === "_blank" || a.hasAttribute("download")) return;
      if (href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
      if (/^[a-z]+:/i.test(href) || !/\.html($|[?#])/.test(href)) return;
      if (prefersReduced) return;
      e.preventDefault();
      veil.classList.add("show");
      window.setTimeout(() => {
        window.location.href = href;
      }, 260);
    });
  }

  /* ---------- year ---------- */
  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = new Date().getFullYear();
  });

  window.ToiletSite = { prefersReduced, motionOK };
})();
