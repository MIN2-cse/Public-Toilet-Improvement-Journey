/* ============================================================
   Project query form
   Sends through the mail service when the account details are present,
   and always offers a working way to reach the team when they are not.
   ============================================================ */
(() => {
  "use strict";

  const form = document.getElementById("queryForm");
  if (!form) return;

  const cfg = window.EMAILJS_CONFIG || {};
  const statusEl = document.getElementById("formStatus");
  const submitBtn = document.getElementById("formSubmit");
  const mailLink = document.getElementById("mailFallback");
  const altBox = document.getElementById("formAlt");
  const altMail = document.getElementById("altMail");
  const altGmail = document.getElementById("altGmail");
  const altCopy = document.getElementById("altCopy");

  const isSet = (v) => Boolean(v) && !/^(YOUR_|x{4,}|$)/i.test(String(v).trim());

  const configured = isSet(cfg.publicKey) && isSet(cfg.serviceId) && isSet(cfg.templateId);

  if (window.emailjs && isSet(cfg.publicKey)) {
    try {
      window.emailjs.init({ publicKey: cfg.publicKey });
    } catch (err) {
      console.warn("Mail init failed", err);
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

  function subjectLine() {
    return `Project query — ${value("topic") || "Smart Toilet Cleaning System"}`;
  }

  function bodyText() {
    return (
      `Name: ${value("from_name")}\n` +
      `Email: ${value("reply_to")}\n` +
      `Role: ${value("role")}\n` +
      `Topic: ${value("topic")}\n\n` +
      `${value("message")}\n`
    );
  }

  function mailtoHref() {
    return (
      `mailto:${cfg.toEmail || ""}?subject=${encodeURIComponent(subjectLine())}` +
      `&body=${encodeURIComponent(bodyText())}`
    );
  }

  function gmailHref() {
    return (
      "https://mail.google.com/mail/?view=cm&fs=1" +
      `&to=${encodeURIComponent(cfg.toEmail || "")}` +
      `&su=${encodeURIComponent(subjectLine())}` +
      `&body=${encodeURIComponent(bodyText())}`
    );
  }

  function refreshAlternatives() {
    const mail = mailtoHref();
    if (altMail) altMail.href = mail;
    if (altGmail) altGmail.href = gmailHref();
    if (mailLink) mailLink.href = `mailto:${cfg.toEmail || ""}`;
  }

  function revealAlternatives() {
    refreshAlternatives();
    if (altBox) altBox.hidden = false;
  }

  if (mailLink) mailLink.href = `mailto:${cfg.toEmail || ""}`;

  /* ---------- copy the message to the clipboard ---------- */
  if (altCopy) {
    altCopy.addEventListener("click", async () => {
      const text = `To: ${cfg.toEmail}\nSubject: ${subjectLine()}\n\n${bodyText()}`;
      const done = () => showStatus("Message copied — paste it into any mail app.", "ok");
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
          done();
          return;
        }
        throw new Error("no clipboard");
      } catch (err) {
        const area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.left = "-9999px";
        document.body.appendChild(area);
        area.select();
        let ok = false;
        try {
          ok = document.execCommand("copy");
        } catch (e) {
          ok = false;
        }
        document.body.removeChild(area);
        ok ? done() : showStatus("Copy did not work in this browser — select the text and copy it by hand.", "err");
      }
    });
  }

  /* ---------- submit ---------- */
  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (value("company")) {
      // honeypot — quietly accept and drop
      showStatus("Thank you — your message has been received.", "ok");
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
    if (value("message").length < 12) {
      showStatus("Please add a little more detail so the team can answer properly.", "err");
      return;
    }

    if (!configured) {
      revealAlternatives();
      showStatus(
        "This browser cannot send the message by itself yet. Use one of the buttons below and it reaches the team the same way.",
        "info"
      );
      return;
    }

    setSending(true);
    try {
      const payload = {
        from_name: value("from_name"),
        reply_to: value("reply_to"),
        from_email: value("reply_to"),
        to_email: cfg.toEmail,
        role: value("role"),
        topic: value("topic"),
        subject: subjectLine(),
        message: value("message"),
        page: window.location.href
      };
      await window.emailjs.send(cfg.serviceId, cfg.templateId, payload, { publicKey: cfg.publicKey });
      form.reset();
      if (altBox) altBox.hidden = true;
      showStatus("Thank you — your query is on its way. The team will reply to your email address.", "ok");
    } catch (err) {
      const code = err && err.status ? err.status : 0;
      const detail = err && (err.text || err.message) ? String(err.text || err.message) : "";
      console.error("Message send failed", code, detail);

      let message = "The message could not be sent just now.";
      if (code === 0) message = "You appear to be offline, so the message was not sent.";
      else if (code === 429) message = "Too many messages from this browser in a short time — please try again in a minute.";
      else if (/public key/i.test(detail)) message = "The mail account key was not accepted.";
      else if (/service|template/i.test(detail)) message = "The mail account is not finished setting up.";

      revealAlternatives();
      showStatus(message + " Send it from your own mailbox with one of the buttons below.", "err");
    } finally {
      setSending(false);
    }
  });

  form.addEventListener("input", () => {
    if (statusEl && statusEl.classList.contains("err")) statusEl.className = "form-status";
  });
})();
