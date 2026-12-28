# Public Toilet Improvement Journey

**Smart Automatic Toilet Cleaning System** — a Design Thinking & Social Innovation project by **DTSD Team 3**.

> A public toilet that cleans itself once you leave. It waits until the toilet is empty, checks that it is safe, then runs a short wash.

## Live site

**https://public-toilet-improvement-journey.vercel.app** — deployed on Vercel (static site, no build step).

You can also open `index.html` locally in any browser.

## What's inside

| File | Purpose |
|---|---|
| `index.html` | Page structure — hero, team, theme/SDG, field visit, insights, scoping, ideation, system |
| `css/style.css` | Professional design system + all animations (responsive, reduced-motion safe) |
| `js/main.js` | Interactions — scroll reveal, counters, before/after slider, 5-stage cleaning cycle + safety simulator |
| `assets/favicon.svg` | Site icon |
| `assets/placeholder-*.svg` | Local fallbacks if the hosted photos can't load |

## Sections

1. **Team** — six B.Tech students (Rajesh, Charan Tej, Niranjan, Sujan, Harshith, Dhakshitha)
2. **Theme** — Environment theme · **SDG 6: Clean Water and Sanitation**
3. **Field visit** — Mehdipatnam Bus Stand (9 Nov 2026) with a draggable before/after comparison
4. **Insights** — who is affected and why it matters
5. **Scoping** — 6,000 L storage / 4,000 L per day, design criteria, constraints
6. **Ideation** — *Sense → Decide → Clean* (PIR + door + water sensors, ESP32, valve & pump)
7. **System** — animated workflow diagram + interactive safety simulator

## How the system works

1. **Person enters** — PIR sensor detects movement; ESP32 marks the toilet occupied; cleaning is locked.
2. **Person leaves** — door closes; controller waits briefly.
3. **Safety check** — no occupancy signal, door closed, water level OK.
4. **Cleaning** — valve + pump run for a limited time through sprinkler nozzles.
5. **Stop and reset** — pump switches off; monitoring resumes.

> **Safety rule:** never spray while a person may still be inside. A PIR sensor can miss someone sitting still — if occupancy is uncertain, cleaning does not start.

## Design & animation highlights

- Glass sticky nav with scroll progress bar, active-section highlighting & mobile menu
- Animated hero (gradient blobs, rising bubbles, pulsing "vacant" indicator)
- Scroll-reveal cards, animated counters & progress bars
- Draggable before/after photo slider with hint animation
- Animated SVG system diagram (person appears, spray runs) synced to the 5-step cycle
- Safety simulator — try blocking conditions (person / open door / low water) and watch the pump stay OFF
- Fully responsive + `prefers-reduced-motion` support

## Team

DTSD Team 3 · B.Tech — Rajesh (26QM1A0519), Charan Tej (26QM1A0543), Niranjan (26QM1A0544), Sujan (26QM1A0550), Harshith (26QM1A0554), Dhakshitha (26QM1A0558)

## Notes

- The handwashing picture and the clean-toilet view are AI-made concepts; the field-visit photo is the team's own.
- This is a proposed design. Test target: ≥98% correct occupied/vacant decisions — not yet proven.
