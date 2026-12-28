(() => {
  "use strict";

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- mobile nav ---------- */
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");
  if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    navLinks.querySelectorAll("a").forEach(a =>
      a.addEventListener("click", () => {
        navLinks.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      })
    );
  }

  /* ---------- scroll: progress bar, nav shadow, back-to-top, active link ---------- */
  const progress = document.getElementById("scrollProgress");
  const nav = document.getElementById("siteNav");
  const toTop = document.getElementById("toTop");
  const sections = ["team", "theme", "field", "insights", "scoping", "ideation", "system"]
    .map(id => document.getElementById(id)).filter(Boolean);
  const navAnchors = navLinks ? Array.from(navLinks.querySelectorAll("a")) : [];

  function onScroll() {
    const y = window.scrollY || document.documentElement.scrollTop;
    const h = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.width = (h > 0 ? (y / h) * 100 : 0) + "%";
    if (nav) nav.classList.toggle("scrolled", y > 8);
    if (toTop) toTop.classList.toggle("show", y > 600);

    let current = null;
    sections.forEach(s => { if (s.getBoundingClientRect().top <= 140) current = s.id; });
    navAnchors.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + current));
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  if (toTop) toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" }));

  /* ---------- reveal on scroll ---------- */
  const revealEls = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window && !prefersReduced) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add("in"));
  }

  /* ---------- animated counters ---------- */
  function animateCount(el) {
    const target = parseInt(el.dataset.count, 10) || 0;
    if (prefersReduced) { el.textContent = target.toLocaleString("en-IN"); return; }
    const dur = 1400, t0 = performance.now();
    function tick(now) {
      const p = Math.min((now - t0) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased).toLocaleString("en-IN");
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  const counters = document.querySelectorAll("[data-count]");
  if ("IntersectionObserver" in window) {
    const cio = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { animateCount(e.target); cio.unobserve(e.target); } });
    }, { threshold: 0.4 });
    counters.forEach(el => cio.observe(el));
  } else {
    counters.forEach(animateCount);
  }

  /* ---------- progress bars ---------- */
  const bars = document.querySelectorAll(".bar");
  if ("IntersectionObserver" in window) {
    const bio = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); bio.unobserve(e.target); } });
    }, { threshold: 0.4 });
    bars.forEach(el => bio.observe(el));
  } else {
    bars.forEach(el => el.classList.add("in"));
  }

  /* ---------- before / after compare slider (drag + keyboard) ---------- */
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

    // Gentle hint animation until the user interacts
    if (!prefersReduced) {
      let hinted = false;
      const hint = setInterval(() => {
        if (hinted) return;
        const v = 50 + Math.sin(Date.now() / 600) * 10;
        slider.value = Math.round(v);
        updateCompare();
      }, 50);
      const stopHint = () => { hinted = true; clearInterval(hint); };
      slider.addEventListener("pointerdown", stopHint, { once: true });
      slider.addEventListener("keydown", stopHint, { once: true });
      setTimeout(() => { hinted = true; clearInterval(hint); }, 6000);
    }

    // Pointer drag on the whole frame for touch/mouse friendliness
    if (compare) {
      let dragging = false;
      compare.addEventListener("pointerdown", e => {
        if (e.target === slider) return;
        dragging = true;
        compare.setPointerCapture(e.pointerId);
        move(e);
      });
      compare.addEventListener("pointermove", e => { if (dragging) move(e); });
      compare.addEventListener("pointerup", () => { dragging = false; });
      compare.addEventListener("pointercancel", () => { dragging = false; });
      function move(e) {
        const r = compare.getBoundingClientRect();
        const pct = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100));
        slider.value = Math.round(pct);
        updateCompare();
      }
    }
  }

  /* ---------- interactive five-stage toilet-cleaning process ---------- */
  const stages = [
    { title: "Person enters", detail: "The PIR sensor detects movement. The ESP32 marks the toilet occupied. Cleaning is locked.", ready: "Toilet occupied — pump OFF." },
    { title: "Person leaves", detail: "The person leaves and the door closes. The controller waits briefly for the area to become vacant.", ready: "Person has left — waiting before the safety check." },
    { title: "Safety check", detail: "The controller checks that no person is detected, the door is closed and the water level is OK.", ready: "Safety conditions checked." },
    { title: "Cleaning", detail: "Only when all safety conditions are satisfied, the ESP32 opens the valve and runs the pump for a limited time. Water flows through the nozzles.", ready: "Cleaning in progress — valve ON, pump ON." },
    { title: "Stop and reset", detail: "The valve and pump switch OFF. The controller returns to monitoring for the next user.", ready: "Cycle complete. Pump OFF. Monitoring resumes." }
  ];

  const stepEls = Array.from(document.querySelectorAll("#workflowSteps .workflow-step"));
  const dotEls = Array.from(document.querySelectorAll("#workflowDots span"));
  const timelineItems = Array.from(document.querySelectorAll("#timeline li"));
  const readyEl = document.getElementById("workflowReady");
  const noteEl = document.getElementById("workflowStatus");
  const runBtn = document.getElementById("workflowRun");
  const nextBtn = document.getElementById("workflowNext");
  const movement = document.getElementById("movement");
  const door = document.getElementById("door");
  const water = document.getElementById("water");
  const simStatus = document.getElementById("status");
  const runSimBtn = document.getElementById("run");
  const nextSimBtn = document.getElementById("next");
  const resetSimBtn = document.getElementById("reset");
  const personFigure = document.getElementById("humanFigure");
  const sprayEffect = document.getElementById("sprayEffect");

  let currentStep = -1;
  let timer = null;
  let cycleRunning = false;

  function setStatus(message, warning = false) {
    if (!simStatus) return;
    simStatus.textContent = message;
    simStatus.classList.toggle("warn", warning);
  }

  function stopTimer() {
    if (timer !== null) { window.clearInterval(timer); timer = null; }
    cycleRunning = false;
    if (runBtn) runBtn.disabled = false;
  }

  function safetyProblem() {
    if (movement && movement.value === "person") return "Person detected inside. Cleaning is blocked; pump remains OFF.";
    if (door && door.value === "open") return "Door is open. Cleaning is blocked; close the door before starting.";
    if (water && water.value === "low") return "Water level is low. Cleaning is blocked to protect the pump.";
    return "";
  }

  function renderStep(index) {
    if (personFigure) personFigure.classList.toggle("is-visible", index === 0);
    if (sprayEffect) {
      sprayEffect.querySelectorAll(".spray-stream").forEach(line => {
        line.classList.toggle("is-spraying", index === 3);
      });
    }
    stepEls.forEach((el, i) => {
      el.classList.toggle("active", i === index);
      el.classList.toggle("done", i < index);
      el.setAttribute("aria-current", i === index ? "step" : "false");
    });
    dotEls.forEach((el, i) => {
      el.classList.toggle("active", i === index);
      el.classList.toggle("done", i < index);
    });
    timelineItems.forEach((el, i) => el.classList.toggle("active", i === index));

    if (index < 0) {
      if (readyEl) readyEl.textContent = "Ready. The toilet is vacant.";
      if (noteEl) noteEl.textContent = "Select Run the cycle to begin the process.";
      setStatus("Ready. The toilet is vacant.");
      return;
    }

    const stage = stages[index];
    if (readyEl) readyEl.textContent = stage.ready;
    if (noteEl) noteEl.textContent = stage.detail;
    setStatus(stage.ready);

    if (index === 0 && movement) movement.value = "person";
    if (index === 1) {
      if (movement) movement.value = "none";
      if (door) door.value = "closed";
    }
  }

  function advanceStep() {
    if (currentStep >= 2) {
      const problem = safetyProblem();
      if (problem) {
        stopTimer();
        if (noteEl) noteEl.textContent = problem;
        if (readyEl) readyEl.textContent = "Safety lock active — pump OFF.";
        setStatus(problem, true);
        return false;
      }
    }
    if (currentStep >= stages.length - 1) {
      stopTimer();
      currentStep = -1;
      renderStep(-1);
      return true;
    }
    currentStep += 1;
    renderStep(currentStep);
    if (currentStep === stages.length - 1) {
      stopTimer();
      if (noteEl) noteEl.textContent = "The pump is OFF. The system is ready to monitor the next user.";
    }
    return true;
  }

  function resetProcess() {
    stopTimer();
    currentStep = -1;
    if (movement) movement.value = "none";
    if (door) door.value = "closed";
    if (water) water.value = "ok";
    renderStep(-1);
  }

  function startAutomaticCycle() {
    resetProcess();
    cycleRunning = true;
    if (runBtn) runBtn.disabled = true;
    advanceStep();
    timer = window.setInterval(() => {
      if (!advanceStep()) return;
      if (currentStep === stages.length - 1) stopTimer();
    }, prefersReduced ? 2600 : 1800);
  }

  if (runBtn) runBtn.addEventListener("click", startAutomaticCycle);
  if (nextBtn) nextBtn.addEventListener("click", () => { stopTimer(); advanceStep(); });
  if (runSimBtn) runSimBtn.addEventListener("click", startAutomaticCycle);
  if (nextSimBtn) nextSimBtn.addEventListener("click", () => { stopTimer(); advanceStep(); });
  if (resetSimBtn) resetSimBtn.addEventListener("click", resetProcess);

  [movement, door, water].forEach(control => {
    if (!control) return;
    control.addEventListener("change", () => {
      const problem = safetyProblem();
      if (problem) {
        stopTimer();
        if (readyEl) readyEl.textContent = "Safety lock active — pump OFF.";
        if (noteEl) noteEl.textContent = problem;
        setStatus(problem, true);
      } else if (currentStep < 0) {
        setStatus("Sensors look safe. Ready to run the cleaning process.");
      }
    });
  });

  renderStep(-1);
})();
