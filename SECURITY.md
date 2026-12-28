# Security & verification

This is a static site: no server, no database, no cookies, no analytics, no logins.
Everything below is enforced by the deployment or checkable in the repository.

## 1. Response headers (enforced in `vercel.json`)

| Header | Value |
|---|---|
| `Content-Security-Policy` | `default-src 'self'` · scripts only from this origin · `frame-ancestors 'none'` · `object-src 'none'` · `base-uri 'self'` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` (the page cannot be framed — no clickjacking) |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | camera, microphone, geolocation, payment, USB and sensors all disabled |
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `Strict-Transport-Security` | 2 years, `includeSubDomains`, `preload` |

The policy allows exactly three external origins:
`fonts.googleapis.com` / `fonts.gstatic.com` (typefaces) and `website-enhancement-bfe69f.netlify.app` (the project photos).
`api.emailjs.com` is allowed for `connect-src` so the query form can send mail.

You can confirm the headers yourself:

```bash
curl -sI https://public-toilet-improvement-journey.vercel.app/ | grep -i -E "content-security|x-frame|strict-transport|referrer|permissions"
```

## 2. No inline script, no third-party script tags

- Every `.js` file is served from this repository; there is no CDN `<script src>`.
- There are no inline `onclick` / `onerror` / `onload` handlers anywhere — image fallbacks are attached in `js/main.js`.
- Import maps were removed, so no inline `type="importmap"` block is needed; Three.js and OrbitControls are imported by relative path.
- `script-src 'self'` is therefore enforced without `'unsafe-inline'` or `'unsafe-eval'`.

## 3. Secrets

- There are **no secrets in this repository**. `js/emailjs-config.js` only holds the EmailJS *public* key, which is designed to be public and is limited to the account's service/template.
- No API keys, tokens, private keys or credentials are committed.
- `.gitignore` excludes `.env`, `.vercel` and editor/OS files.

## 4. The contact form

| Control | Behaviour |
|---|---|
| Honeypot | Hidden `company` field — bots that fill it are silently dropped |
| Validation | Name, a syntactically valid email and a message are required, checked in the browser before anything is sent |
| Transport | HTTPS to `api.emailjs.com` only |
| Data stored | None on this site — nothing is logged or saved; the message is delivered to the team's inbox |
| Fallback | If EmailJS keys are absent or the service is unreachable, the visitor's own mail client opens with the message pre-filled (nothing is silently lost) |
| Spam/abuse | EmailJS applies its own origin allow-list and rate limits per service |

Privacy note shown to users: *your details are used only to reply to this message.*

## 5. Third-party code — pinned and hash-verifiable

All libraries are self-hosted in `assets/vendor/` and were copied unmodified from these npm releases:

| File | Package / version | SHA-256 |
|---|---|---|
| `gsap.min.js` | `gsap@3.12.5` | `28033e449a31ebcc396e5be8b13b63152bf03094288fb5867034321927bce087` |
| `ScrollTrigger.min.js` | `gsap@3.12.5` | `ad33c2df9ada8a663c2147357828f980d0b7ca731ef33eb3c6e4f327c3b2cda5` |
| `three/three.module.js` | `three@0.169.0` (`build/three.module.min.js`) | `f7cee3c7533449a1505cc12cb5128b89e3d4fd3d7ea62b05f9f5464a217472ee` |
| `addons/controls/OrbitControls.js` | `three@0.169.0` | `72c6ee338dc06bf2b299f0bd5e1ef8a47e8bac7a1214b1ee58f755c6288f23ea` |
| `email.min.js` | `@emailjs/browser@4.4.1` | `052f6916a21ba5be140366439e81b84ad11363c84dfba2a06f208c7b4a6f6d5f` |

The only edit to any vendored file is one import path in `OrbitControls.js`
(`from 'three'` → `from '../../three/three.module.js'`) so the site works without an import map.
Verify a copy against upstream with:

```bash
npm pack gsap@3.12.5 && tar xzOf gsap-3.12.5.tgz package/dist/gsap.min.js | sha256sum
```

Licences: GSAP (GreenSock standard "no charge" licence), Three.js (MIT), EmailJS (MIT).

## 6. Runtime behaviour

- No `eval`, no `new Function`, no dynamic script injection, no `innerHTML` from user input.
- Form values are read with `element.value` and sent as a JSON payload; nothing is rendered back into the page except fixed strings.
- The 3D scene is built from primitives in `js/toilet3d.js`; it loads no external models or textures.
- If WebGL is unavailable or the scene throws, the error is caught and the flat SVG diagram is shown instead — the page never breaks.
- `prefers-reduced-motion` disables the loaders, parallax and transitions.

## 7. Reporting

Found something? Email **niranjanchatla08@gmail.com** with the page and a short description.
Machine-readable contact: [`/.well-known/security.txt`](.well-known/security.txt).

## Project assistant

`js/assistant.js` and its generated data file `js/site-kb.js` are the only new runtime since the last audit. They are a closed-loop helper:

- its knowledge base is a plain array inside the file — no fetch, no XHR, no `WebSocket`, no third-party endpoint;
- it needs no key, so there is nothing to leak and no outbound origin to add to `connect-src`;
- user input is inserted with `textContent`-style escaping (angle brackets stripped) and answers are static strings authored in the repo, so the widget cannot echo script.

If you want to confirm the claim, search the built site for `fetch(`, `XMLHttpRequest` or `new Image(` — the assistant has none.
