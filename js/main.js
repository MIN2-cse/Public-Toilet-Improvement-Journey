/* ============================================================
   Smart Toilet Cleaning System — shared site script
   Nav · GSAP motion · counters · compare slider · tilt
   ============================================================ */
(() => {
  "use strict";

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gsap = window.gsap;
  const motionOK = !prefersReduced && !!gsap;

  if (motionOK) {
    document.documentElement.classList.add("gsap");
    if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);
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
    if (nav) nav.classList.toggle("scrolled", y > 8);
    if (toTop) toTop.classList.toggle("show", y > 620);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  if (toTop)
    toTop.addEventListener("click", () =>
      window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" })
    );

  /* ---------- reveal animations ---------- */
  const revealEls = gsap ? Array.from(document.querySelectorAll("[data-reveal]")) : [];
  if (motionOK) {
    revealEls.forEach((el) => {
      gsap.fromTo(
        el,
        { opacity: 0, y: 26 },
        {
          opacity: 1,
          y: 0,
          duration: 0.85,
          ease: "power3.out",
          delay: parseFloat(el.dataset.delay || 0),
          scrollTrigger: window.ScrollTrigger
            ? { trigger: el, start: "top 88%", once: true }
            : undefined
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

  /* ---------- hero intro timeline ---------- */
  const hero = document.querySelector(".hero");
  if (motionOK && hero) {
    const items = hero.querySelectorAll(".hero-badge, .hero h1, .lead, .actions, .hero-stats, .herofoot");
    gsap.from(items, {
      opacity: 0,
      y: 24,
      duration: 0.9,
      ease: "power3.out",
      stagger: 0.09,
      delay: 0.1,
      clearProps: "all"
    });
    const visual = hero.querySelector(".stage3d");
    if (visual)
      gsap.from(visual, { opacity: 0, scale: 0.9, duration: 1.2, ease: "power3.out", delay: 0.2 });
  }

  /* ---------- CSS 3D module: orbit + pointer parallax ---------- */
  const module3d = document.querySelector(".module3d");
  const tiltWrap = document.querySelector(".module-tilt");
  if (motionOK && module3d) {
    gsap.to(module3d, {
      rotateY: "+=360",
      duration: 40,
      repeat: -1,
      ease: "none",
      transformOrigin: "50% 50%"
    });
    gsap.to(module3d.querySelectorAll(".pill3d"), {
      y: (i) => [-6, 6, -4][i % 3],
      duration: 2.4,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
      stagger: 0.3
    });
    if (tiltWrap && !window.matchMedia("(pointer: coarse)").matches) {
      const stage = hero ? hero.querySelector(".stage3d") : null;
      stage?.addEventListener("pointermove", (e) => {
        const r = stage.getBoundingClientRect();
        const dx = (e.clientX - r.left) / r.width - 0.5;
        const dy = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(tiltWrap, {
          rotateX: -dy * 14,
          rotateY: dx * 18,
          duration: 0.6,
          ease: "power2.out",
          transformPerspective: 1000
        });
      });
      stage?.addEventListener("pointerleave", () =>
        gsap.to(tiltWrap, { rotateX: 0, rotateY: 0, duration: 0.8, ease: "power3.out" })
      );
    }
  }

  /* ---------- 3D tilt on cards ---------- */
  if (motionOK && !window.matchMedia("(pointer: coarse)").matches) {
    document.querySelectorAll("[data-tilt]").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const dx = (e.clientX - r.left) / r.width - 0.5;
        const dy = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(card, {
          rotateX: -dy * 7,
          rotateY: dx * 9,
          y: -6,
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
    if (prefersReduced || !gsap) {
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

  const counters = document.querySelectorAll("[data-count]");
  if ("IntersectionObserver" in window) {
    const cio = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            animateCount(e.target);
            cio.unobserve(e.target);
          }
        });
      },
      { threshold: 0.4 }
    );
    counters.forEach((el) => cio.observe(el));
  } else {
    counters.forEach(animateCount);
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

  /* ---------- image fallbacks ---------- */
  document.querySelectorAll("img[data-fallback]").forEach((img) => {
    img.addEventListener("error", function handler() {
      img.removeEventListener("error", handler);
      img.src = img.dataset.fallback;
    });
  });

  /* ---------- year ---------- */
  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = new Date().getFullYear();
  });

  window.ToiletSite = { prefersReduced, motionOK };
})();
