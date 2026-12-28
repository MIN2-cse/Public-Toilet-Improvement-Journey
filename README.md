# Public Toilet Improvement Journey

**Smart Automatic Toilet Cleaning System** — a Design Thinking & Social Innovation project by **DTSD Team 3**.

> A public toilet that cleans itself once you leave. It waits until the toilet is empty, checks that it is safe, then runs a short wash.

## Live site

**https://public-toilet-improvement-journey.vercel.app**

Static site — no build step. Open `index.html` locally, or push and deploy the repo folder to Vercel.

## Pages

| Page | What it holds |
|---|---|
| `index.html` | Cinematic hero intro + 3D module · what the system does · theme & SDG 6 · session index · key numbers |
| `team.html` | The six team members and the project at a glance |
| `field-visit.html` | Session 02 — Mehdipatnam Bus Stand, draggable before/after comparison, five observations |
| `insights.html` | Session 03 — who is affected, why it matters, what users asked for |
| `scoping.html` | Session 04 — 6,000 L / 4,000 L water budget, design criteria, constraints |
| `ideation.html` | Session 05 — sense, decide, clean; the decision rule |
| `system.html` | Session 06 — interactive **3D model**, five-stage cycle, safety simulator, electrical design |
| `contact.html` | Project query form (EmailJS) with FAQ |
| `404.html` | Custom not-found page |

## Files

| Path | Purpose |
|---|---|
| `css/style.css` | Design tokens, layout, components, 3D scene chrome, responsive + reduced-motion rules |
| `js/main.js` | Nav, scroll progress, GSAP reveals, counters, CSS-3D hero module, card tilt, before/after slider |
| `js/system.js` | Five-stage cleaning cycle + safety simulator (drives the 3D scene too) |
| `js/toilet3d.js` | Three.js model: toilet, tank, valve, pump, nozzles, ESP32, person, spray particles |
| `js/contact.js` | EmailJS form with validation, honeypot and mailto fallback |
| `js/assistant.js` | Project assistant — keyword answers from the site's own notes, runs entirely in the browser, no network calls |
| `js/emailjs-config.js` | **Where you paste your EmailJS keys** |
| `assets/vendor/` | Self-hosted GSAP, ScrollTrigger, Three.js (+ OrbitControls) and EmailJS — no CDN calls, hashes listed in SECURITY.md |
| `vercel.json` | Static config + security headers (CSP, HSTS, frame and MIME protection) |
| `SECURITY.md` | Threat model, headers, dependency hashes, reporting |
| `.well-known/security.txt` | Vulnerability reporting contact |
| `assets/placeholder-*.svg` | Local fallbacks if the hosted photos cannot load |

## Cinematic hero & motion

**Home hero** — a full-height cinematic intro: deep navy/teal stage, rotating light beam, fine grid, film grain, drifting glows and rising water bubbles. On load a short branded loader fades, then the headline reveals line by line out of a mask, followed by the kicker, copy, buttons, stats and the 3D module. The nav is transparent over the hero and turns solid glass on scroll.

**Interaction on every section**
- Pointer-tracked spotlight glow on all cards, team tiles and panels
- 3D tilt on cards (`data-tilt`) plus hover lift
- Scroll-linked parallax on photos and the 3D scene
- Masked headline reveals for section headings
- Animated counters and progress bars
- SVG system diagram draws itself line by line on scroll
- Keyword marquee strip under the hero (pauses on hover)
- Page-to-page fade transitions, scroll progress bar, back-to-top, dynamic active nav
- Hero 3D module (CSS-3D stack) orbits slowly and tilts toward the pointer
- **Three.js scene** (`system.html`) — drag to orbit, scroll to zoom, orbit on/off, reset. It reacts to the five-stage cycle: the person fades out, the ESP32 and sensors glow at the safety check, the valve and pump light up and spray falls while cleaning.

Everything falls back gracefully: no GSAP → CSS reveals; no WebGL → flat diagram; `prefers-reduced-motion` → static, loader hidden.

## Security & verification

Hardened deployment — details and proof in **[SECURITY.md](SECURITY.md)**:

- Strict **Content-Security-Policy** (`default-src 'self'`, no inline scripts, `frame-ancestors 'none'`), plus `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP and HSTS in `vercel.json`.
- **No third-party script tags and no inline event handlers** — every library is self-hosted in `assets/vendor/` and hash-pinned in SECURITY.md.
- **No secrets in the repo**; only the EmailJS public key lives in `js/emailjs-config.js`.
- Contact form: honeypot, client-side validation, HTTPS-only delivery, no storage, mailto fallback.
- Machine-readable contact: `.well-known/security.txt`.

## Project assistant

A small helper widget (bottom-right) answers common questions about the sensors, the cleaning cycle, water use, safety and the team.
It is deliberately self-contained: the knowledge base ships inside `js/assistant.js`, matching is plain string work, and **nothing the visitor types is sent anywhere** — no API key, no external request, so it works inside the strict CSP. If a question does not match, it points to the query page.

## About the system

1. **Person enters** — PIR sensor detects movement; the ESP32 marks the toilet occupied; cleaning is locked.
2. **Person leaves** — the door closes; the controller waits briefly.
3. **Safety check** — no occupancy signal, door closed, water level OK.
4. **Cleaning** — valve + pump run for a limited time through sprinkler nozzles.
5. **Stop and reset** — pump switches off; monitoring resumes.

> **Safety rule:** never spray while a person may still be inside. A PIR sensor can miss someone sitting still — if occupancy is uncertain, cleaning does not start.

### Electrical design
A regulated 12 V DC supply runs the pump, and a buck converter feeds the 5 V electronics. Wiring is protected, enclosures are splash-resistant, there is a manual override, and mains work needs a qualified installer.

### Still to be proven
This is a proposed design. The test target is ≥ **98%** correct occupied/vacant decisions — not proven yet.

## Mail setup (contact form)

The form posts through EmailJS, called from the page itself. Only three values are needed, all in `js/emailjs-config.js`:

```js
window.EMAILJS_CONFIG = {
  publicKey: "vZTtOO2FYgiyRLZVK", // Account > General > Public Key  (already set)
  serviceId: "service_xxxxxxx",   // Email Services > Service ID     (still to paste)
  templateId: "template_xxxxxxx", // Email Templates > Template ID   (still to paste)
  toEmail: "niranjanchatla08@gmail.com"
};
```

The template should use these variables, which the form sends:

| Variable | Value |
| --- | --- |
| `{{from_name}}` | visitor's name |
| `{{reply_to}}` | visitor's email (set it as Reply-To in the template) |
| `{{role}}` | student / faculty / official / other |
| `{{topic}}` | chosen subject |
| `{{message}}` | the message |
| `{{subject}}` | ready-made subject line |
| `{{page}}` | URL the message came from |

**Which key goes where.** The public key is meant to be visible in the browser: it can only send through your own templates. The private key (Account > Security) must never be committed to this repo or pasted into a page — it grants full API access to the account. If it has ever been shared, rotate it in the dashboard; nothing in this site needs it.

If the two IDs are missing, or a send fails, the form does not dead-end: it reveals three working buttons — open your mail app, compose in Gmail, or copy the whole message — so a visitor's question still reaches the team.

## Deploy

The repository is connected to Vercel (project `public-toilet-improvement-journey`). Any deployment serves the repo root as a static site; `vercel.json` keeps the plain `.html` URLs unchanged.

## Team

DTSD Team 3 · B.Tech, KG Reddy College of Engineering & Technology (https://kgr.ac.in/) — Rajesh (26QM1A0519), Charan Tej (26QM1A0543), Niranjan (26QM1A0544), Suzan (26QM1A0550), Harshith (26QM1A0554), Dhakshitha (26QM1A0558)

## Notes

- The handwashing picture and the clean-toilet view are AI-made concepts; the field-visit photo is the team's own.
- Third-party libraries under `assets/vendor/` keep their original licences: GSAP (GreenSock standard licence), Three.js (MIT), EmailJS (MIT).
