/* ============================================================
   5-stage cleaning process + safety simulator
   Used on system.html only. Safe on any page (no-ops if missing)
   ============================================================ */
(() => {
  "use strict";

  const stages = [
    {
      title: "Person enters",
      detail: "The PIR sensor detects movement. The ESP32 marks the toilet occupied. Cleaning is locked.",
      ready: "Toilet occupied — pump OFF."
    },
    {
      title: "Person leaves",
      detail: "The person leaves and the door closes. The controller waits briefly for the area to become vacant.",
      ready: "Person has left — waiting before the safety check."
    },
    {
      title: "Safety check",
      detail: "The controller checks that no person is detected, the door is closed and the water level is OK.",
      ready: "Safety conditions checked."
    },
    {
      title: "Cleaning",
      detail: "Only when all safety conditions are satisfied, the ESP32 opens the valve and runs the pump for a limited time. Water flows through the nozzles.",
      ready: "Cleaning in progress — valve ON, pump ON."
    },
    {
      title: "Stop and reset",
      detail: "The valve and pump switch OFF. The controller returns to monitoring for the next user.",
      ready: "Cycle complete. Pump OFF. Monitoring resumes."
    }
  ];

  const $ = (id) => document.getElementById(id);
  const stepEls = Array.from(document.querySelectorAll("#workflowSteps .workflow-step"));
  const dotEls = Array.from(document.querySelectorAll("#workflowDots span"));
  const readyEl = $("workflowReady");
  const noteEl = $("workflowStatus");
  const runBtn = $("workflowRun");
  const nextBtn = $("workflowNext");
  const movement = $("movement");
  const door = $("door");
  const water = $("water");
  const simStatus = $("status");
  const runSimBtn = $("run");
  const nextSimBtn = $("next");
  const resetSimBtn = $("reset");
  const personFigure = $("humanFigure");
  const sprayEffect = $("sprayEffect");

  if (!stepEls.length && !simStatus) return;

  let currentStep = -1;
  let timer = null;

  function setStatus(message, warning = false) {
    if (!simStatus) return;
    simStatus.textContent = message;
    simStatus.classList.toggle("warn", warning);
  }

  function stopTimer() {
    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
    if (runBtn) runBtn.disabled = false;
    if (runSimBtn) runSimBtn.disabled = false;
  }

  function safetyProblem() {
    if (movement && movement.value === "person")
      return "Person detected inside. Cleaning is blocked; pump remains OFF.";
    if (door && door.value === "open")
      return "Door is open. Cleaning is blocked; close the door before starting.";
    if (water && water.value === "low")
      return "Water level is low. Cleaning is blocked to protect the pump.";
    return "";
  }

  const valveBody = $("valveBody");
  const pumpBody = $("pumpBody");
  const pumpCross = $("pumpCross");
  const espState = $("espState");
  const diagramSvg = document.querySelector(".diagram-svg");
  const caption = $("diagramCaption");
  const captionText = $("diagramCaptionText");

  /* The drawing always obeys the rule: nothing sprays while a person may still be
     inside, while the door is open, or while the tank is low. */
  function paintDiagram() {
    const personInside = (movement && movement.value === "person") || currentStep === 0;
    const doorOpen = Boolean(door && door.value === "open");
    const lowWater = Boolean(water && water.value === "low");
    const blocked = personInside || doorOpen || lowWater;
    const washing = currentStep === 3 && !blocked;

    if (personFigure) personFigure.classList.toggle("is-visible", personInside);
    if (sprayEffect) {
      sprayEffect.querySelectorAll(".spray-stream").forEach((line) => {
        line.classList.toggle("is-spraying", washing);
      });
    }
    if (valveBody) valveBody.classList.toggle("is-open", washing);
    if (pumpBody) pumpBody.classList.toggle("is-running", washing);
    if (pumpCross) pumpCross.classList.toggle("is-running", washing);

    if (diagramSvg) {
      diagramSvg.classList.toggle("is-washing", washing);
      diagramSvg.classList.toggle("state-clean", washing);
      diagramSvg.classList.toggle("state-wait", !washing && blocked);
      diagramSvg.classList.toggle("state-safe", !washing && !blocked);
    }

    if (espState) {
      espState.textContent = washing ? "WASHING" : personInside ? "OCCUPIED" : blocked ? "LOCKED" : "READY";
    }

    if (caption && captionText) {
      caption.classList.toggle("is-hold", !washing && blocked);
      caption.classList.toggle("is-wash", washing);
      if (washing) {
        captionText.textContent = "Room empty, door closed, water OK — the valve opens and the nozzles wash for a fixed time.";
      } else if (personInside) {
        captionText.textContent = "Someone is inside — the valve stays closed and not a drop is sprayed.";
      } else if (doorOpen) {
        captionText.textContent = "The door is open, so the room may not be empty — the system waits.";
      } else if (lowWater) {
        captionText.textContent = "The tank is low — the pump is blocked so it cannot run dry.";
      } else {
        captionText.textContent = "The room is empty and every check passes. Run the cycle to watch the wash.";
      }
    }

    if (window.ToiletScene && typeof window.ToiletScene.setStage === "function") {
      window.ToiletScene.setStage(currentStep);
    }
  }

  function renderStep(index) {
    paintDiagram();
    stepEls.forEach((el, i) => {
      el.classList.toggle("active", i === index);
      el.classList.toggle("done", i < index);
      el.setAttribute("aria-current", i === index ? "step" : "false");
    });
    dotEls.forEach((el, i) => {
      el.classList.toggle("active", i === index);
      el.classList.toggle("done", i < index);
    });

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
    /* the sensor values just changed, so redraw the room once more */
    paintDiagram();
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

  function startCycle() {
    resetProcess();
    if (runBtn) runBtn.disabled = true;
    advanceStep();
    const delay = (window.ToiletSite && window.ToiletSite.prefersReduced) ? 2600 : 1800;
    timer = window.setInterval(() => {
      if (!advanceStep()) return;
      if (currentStep === stages.length - 1) stopTimer();
    }, delay);
  }

  [movement, door, water].forEach((sel) => {
    sel && sel.addEventListener("change", paintDiagram);
  });
  paintDiagram();

  runBtn && runBtn.addEventListener("click", startCycle);
  runSimBtn && runSimBtn.addEventListener("click", startCycle);
  nextBtn && nextBtn.addEventListener("click", () => {
    stopTimer();
    advanceStep();
  });
  nextSimBtn && nextSimBtn.addEventListener("click", () => {
    stopTimer();
    advanceStep();
  });
  resetSimBtn && resetSimBtn.addEventListener("click", resetProcess);

  [movement, door, water].forEach((control) => {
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
