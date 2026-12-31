/* ============================================================
   Project query form
   ------------------------------------------------------------
   The message is posted to the mail service from the browser. Two things
   used to go wrong here, and both are fixed below:

   1. The sender address. A Gmail-connected service will only accept mail
      from its own account, so putting the visitor's address in the "from"
      field makes Google refuse the message — the send fails and nothing
      reaches the inbox. The visitor's address now travels in the reply-to
      fields only, and the connected mailbox is used as the sender.
   2. A silent drop. Any text in the hidden anti-spam field used to end the
      submission with a friendly "received" message. A browser autofill can
      put text there, so a real query could vanish while the visitor was
      told it had been sent. That field now only counts when it is filled
      within two seconds of the page opening — a machine's fingerprint.

   Every send is confirmed before the visitor is told it worked, and the
   exact reason is shown when it is not. Add ?mailtest=1 to this page to
   run a labelled self-test and see the raw answer from the service.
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

  const openedAt = Date.now();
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
    if (altMail) altMail.href = mailtoHref();
    if (altGmail) altGmail.href = gmailHref();
    if (mailLink) mailLink.href = `mailto:${cfg.toEmail || ""}`;
  }

  function revealAlternatives() {
    refreshAlternatives();
    if (altBox) altBox.hidden = false;
  }

  if (mailLink) mailLink.href = `mailto:${cfg.toEmail || ""}`;

  /* ---------- the fields the mail template may read ----------
     Templates name their fields differently. Rather than guessing which
     names this account uses, every common spelling is filled with the same
     value, so the message lands complete whichever one a template reads.
     The visitor's address is never placed in a "from" field. */
  function buildParams() {
    const visitorName = value("from_name") || "Website visitor";
    const visitorEmail = value("reply_to");
    const message = value("message");
    const subject = subjectLine();
    const page = window.location.href;
    const composed =
      `${subject}\n\n` +
      `Name: ${visitorName}\n` +
      `Email: ${visitorEmail}\n` +
      `Role: ${value("role")}\n` +
      `Topic: ${value("topic")}\n` +
      `Page: ${page}\n\n` +
      `${message}\n`;

    return {
      /* recipient — every spelling a template might use for "to" */
      to_email: cfg.toEmail,
      to_name: "DTSD Team 3",
      /* reply routing */
      reply_to: visitorEmail,
      reply_to_email: visitorEmail,
      email: visitorEmail,
      /* who wrote it (display name only; the From stays the mailbox itself) */
      from_name: visitorName,
      name: visitorName,
      user_name: visitorName,
      /* the connected mailbox — a Gmail sender refuses anything else */
      from_email: cfg.toEmail,
      /* content */
      subject: subject,
      title: subject,
      message: message,
      content: message,
      body: composed,
      /* context */
      role: value("role"),
      topic: value("topic"),
      page: page,
      sent_at: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })
    };
  }

  const wait = (ms) => new Promise((r) => window.setTimeout(r, ms));

  function isTransient(err) {
    const code = err && typeof err === "object" && err.status ? err.status : 0;
    return code === 0 || code >= 500 || code === 408;
  }

  async function sendOnce() {
    if (!window.emailjs || typeof window.emailjs.send !== "function") {
      const err = new Error("The mail library did not load in this browser.");
      err.status = 0;
      err.text = "sdk-missing";
      throw err;
    }
    return window.emailjs.send(cfg.serviceId, cfg.templateId, buildParams(), {
      publicKey: cfg.publicKey
    });
  }

  function detailOf(err) {
    if (!err) return "";
    if (typeof err === "string") return err;
    return String(err.text || err.message || "");
  }

  function codeOf(err) {
    return err && typeof err === "object" && err.status ? err.status : 0;
  }

  function reasonFor(code, detail) {
    if (/public key/i.test(detail)) return "The mail account key was not accepted.";
    if (/service/i.test(detail)) return "The mail account's sending service is not connected.";
    if (/template/i.test(detail)) return "The mail template is missing or unpublished.";
    if (/recipient|to address|to_email/i.test(detail)) return "The template has no recipient address set.";
    if (/from|sender|not allowed|permission|unauthori[sz]ed/i.test(detail))
      return "The mail account refused the sender address for this template.";
    if (code === 429) return "Too many messages from this browser in a short time — please try again in a minute.";
    if (code === 0) return "The browser could not reach the mail service, so nothing was sent.";
    if (code >= 400) return `The mail service rejected the message (code ${code}).`;
    return "The message could not be sent just now.";
  }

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

  /* ---------- deliver ---------- */
  async function deliver() {
    setSending(true);
    try {
      let result;
      try {
        result = await sendOnce();
      } catch (first) {
        if (!isTransient(first)) throw first;
        await wait(1100);
        result = await sendOnce();
      }
      const text = String((result && result.text) || "").trim();
      const okStatus = !result || !result.status || result.status === 200;
      if (okStatus && (!text || /^ok$/i.test(text))) {
        if (typeof window.__mailDiagnostic === "object") {
          window.__mailDiagnostic.push({ at: new Date().toISOString(), ok: true, status: 200, text });
        }
        return { ok: true };
      }
      const err = new Error(text || "unexpected answer");
      err.status = result && result.status ? result.status : 0;
      err.text = text;
      throw err;
    } catch (err) {
      const code = codeOf(err);
      const detail = detailOf(err);
      if (typeof window.__mailDiagnostic === "object") {
        window.__mailDiagnostic.push({ at: new Date().toISOString(), ok: false, status: code, text: detail });
      }
      return { ok: false, code: code, detail: detail };
    } finally {
      setSending(false);
    }
  }

  /* ---------- submit ---------- */
  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    /* anti-spam: only a submission within two seconds of the page appearing
       can be a machine. Anything later is a person, whatever a browser may
       have autofilled. */
    if (value("company") && Date.now() - openedAt < 2000) {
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

    const outcome = await deliver();

    if (outcome.ok) {
      form.reset();
      if (altBox) altBox.hidden = true;
      showStatus(
        `Thank you — your query has been sent, and a copy will reach ${cfg.toEmail}. The team replies to the address you gave.`,
        "ok"
      );
      if (typeof window.__mailDiagnostic === "object") renderDiagnostics();
      return;
    }

    console.error("Message send failed", outcome.code, outcome.detail);
    revealAlternatives();
    showStatus(
      reasonFor(outcome.code, outcome.detail) +
        " Your message is still in the form — try once more, or send it from your own mailbox with the buttons below.",
      "err"
    );
    if (typeof window.__mailDiagnostic === "object") renderDiagnostics();
  });

  form.addEventListener("input", () => {
    if (statusEl && statusEl.classList.contains("err")) statusEl.className = "form-status";
  });

  /* ---------- owner diagnostics: contact.html?mailtest=1 ---------- */
  function renderDiagnostics() {
    const log = window.__mailDiagnostic || [];
    let box = document.getElementById("formDiag");
    if (!box) {
      box = document.createElement("pre");
      box.id = "formDiag";
      box.setAttribute("aria-live", "polite");
      box.style.cssText =
        "margin:14px 0 0;padding:12px;border:1px dashed #b7cfc0;border-radius:8px;background:#f7fbf8;" +
        "font-size:12px;line-height:1.5;white-space:pre-wrap;color:#3d5766;max-height:220px;overflow:auto";
      (statusEl && statusEl.parentNode ? statusEl.parentNode : form).appendChild(box);
    }
    const last = log[log.length - 1] || {};
    box.textContent =
      "Mail self-test (owner only)\n" +
      `service: ${cfg.serviceId || "—"}\n` +
      `template: ${cfg.templateId || "—"}\n` +
      `recipient: ${cfg.toEmail || "—"}\n` +
      `last answer: ${last.ok ? "accepted" : "not accepted"} · code ${last.status || 0}\n` +
      `raw: ${last.text ? String(last.text).slice(0, 400) : "(none)"}\n` +
      (log.length > 1 ? `attempts this session: ${log.length}\n` : "") +
      "\nWhat a good answer looks like: code 200 with the body OK.";
  }

  const query = new URLSearchParams(window.location.search);
  if (query.has("mailtest")) {
    window.__mailDiagnostic = window.__mailDiagnostic || [];
    form.elements.from_name.value = "Mail self-test";
    form.elements.reply_to.value = "self-test@example.com";
    form.elements.message.value =
      "This is an automatic self-test of the project query form. " +
      "If it arrives, the form is delivering correctly.";
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  }
})();
