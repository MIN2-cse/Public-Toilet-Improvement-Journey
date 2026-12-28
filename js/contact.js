/* ============================================================
   Project query form — EmailJS with graceful mailto fallback
   ============================================================ */
(() => {
  "use strict";

  const form = document.getElementById("queryForm");
  if (!form) return;

  const cfg = window.EMAILJS_CONFIG || {};
  const statusEl = document.getElementById("formStatus");
  const submitBtn = document.getElementById("formSubmit");
  const mailLink = document.getElementById("mailFallback");

  const configured = Boolean(
    cfg.publicKey && cfg.serviceId && cfg.templateId &&
    !/^YOUR_|^$/.test(cfg.publicKey) && !/^YOUR_|^$/.test(cfg.serviceId) && !/^YOUR_|^$/.test(cfg.templateId)
  );

  if (window.emailjs && configured) {
    try {
      window.emailjs.init({ publicKey: cfg.publicKey });
    } catch (err) {
      console.warn("EmailJS init failed", err);
    }
  }

  const showStatus = (message, kind) => {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.className = "form-status show " + kind;
  };

  const setSending = (sending) => {
    if (!submitBtn) return;
    submitBtn.disabled = sending;
    submitBtn.dataset.label = submitBtn.dataset.label || submitBtn.textContent;
    submitBtn.textContent = sending ? "Sending…" : submitBtn.dataset.label;
  };

  const value = (name) => {
    const el = form.elements[name];
    return el ? String(el.value || "").trim() : "";
  };

  function mailtoHref() {
    const name = value("from_name");
    const email = value("reply_to");
    const role = value("role");
    const topic = value("topic");
    const message = value("message");
    const subject = `Project query — ${topic || "Smart Toilet Cleaning System"}`;
    const body =
      `Name: ${name}\n` +
      `Email: ${email}\n` +
      `Role: ${role}\n` +
      `Topic: ${topic}\n\n` +
      `${message}\n`;
    return `mailto:${cfg.toEmail || ""}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  if (mailLink) mailLink.href = `mailto:${cfg.toEmail || ""}`;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (value("company")) {
      // honeypot — silently ignore bots
      showStatus("Thanks! Your message was received.", "ok");
      return;
    }

    if (!value("from_name") || !value("reply_to") || !value("message")) {
      showStatus("Please add your name, email address and a message.", "err");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value("reply_to"))) {
      showStatus("That email address does not look right — please check it.", "err");
      return;
    }

    if (!configured) {
      const href = mailtoHref();
      if (mailLink) mailLink.href = href;
      showStatus(
        "EmailJS keys are not set on this deployment yet, so your mail app will open with the message ready to send.",
        "info"
      );
      window.location.href = href;
      return;
    }

    setSending(true);
    try {
      const payload = {
        from_name: value("from_name"),
        reply_to: value("reply_to"),
        from_email: value("reply_to"),
        role: value("role"),
        topic: value("topic"),
        message: value("message"),
        page: window.location.href
      };
      await window.emailjs.send(cfg.serviceId, cfg.templateId, payload, { publicKey: cfg.publicKey });
      form.reset();
      showStatus("Thank you! Your query has been sent — the team will reply by email.", "ok");
    } catch (err) {
      console.error("EmailJS send failed", err);
      const href = mailtoHref();
      if (mailLink) mailLink.href = href;
      showStatus(
        "The mail service could not be reached. Your mail app has been opened instead — or write to " +
          (cfg.toEmail || "the team") + " directly.",
        "err"
      );
      window.location.href = href;
    } finally {
      setSending(false);
    }
  });

  form.addEventListener("input", () => {
    if (statusEl && statusEl.classList.contains("err")) statusEl.className = "form-status";
  });
})();
