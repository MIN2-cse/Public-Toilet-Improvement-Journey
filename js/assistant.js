/* ============================================================
   Project guide — an interactive helper for the project pages.
   - answers come from js/site-kb.js (every page, chunked by heading)
   - every reply offers tappable follow-ups, so nobody has to guess what
     to type; there is also a guided tour through the six sessions
   - runs entirely in the browser: no key, no request, no analytics
   ============================================================ */
(function () {
  "use strict";

  var root = document.getElementById("assist");
  if (!root) return;

  var fab = document.getElementById("assistFab");
  var panel = document.getElementById("assistPanel");
  var closeBtn = document.getElementById("assistClose");
  var resetBtn = document.getElementById("assistReset");
  var log = document.getElementById("assistLog");
  var chipsBox = document.getElementById("assistChips");
  var form = document.getElementById("assistForm");
  var input = document.getElementById("assistInput");
  if (!fab || !panel || !log || !form || !input) return;

  var KB = Array.isArray(window.SITE_KB) ? window.SITE_KB : [];

  /* ---------- small talk ---------- */
  var GREETING =
    "Hi. I am the guide for this project. Pick a topic below, take the short tour, " +
    "or just type a question — everything I say comes from these pages.";

  var FALLBACK =
    "I could not find that on the site. Try one of the topics below, or send the question " +
    "straight to the team — a person will reply.";

  /* ---------- starting points ---------- */
  var CATEGORIES = [
    { label: "What we saw", q: "what did you see at the bus stand" },
    { label: "Who it affects", q: "who is affected by unclean public toilets" },
    { label: "The numbers", q: "how much water is needed each day" },
    { label: "How it works", q: "how does the system decide when to clean" },
    { label: "3D model & safety", q: "what does the safety logic protect" },
    { label: "The team", q: "who is on the team" },
    { label: "Take the tour", action: "tour" },
    { label: "Ask the team", href: "contact.html" }
  ];

  /* ---------- guided tour ---------- */
  var TOUR = [
    {
      t: "A public toilet at a bus stand",
      b: "We started at Mehdipatnam Bus Stand at seven in the morning. Six observations came out of that visit — irregular cleaning, not enough water, and smell being the first thing people notice.",
      u: "field-visit.html",
      p: "Field visit"
    },
    {
      t: "Who carries the cost",
      b: "The people who use public toilets every day feel it first, but so do the municipal staff and the neighbourhood. Four things users asked for became our design criteria.",
      u: "insights.html",
      p: "User insights"
    },
    {
      t: "The limits we have to design inside",
      b: "A 6,000 litre tank and a 4,000 litre daily requirement. That single ratio decides how long a wash may run, and it is why the cycle is timed rather than continuous.",
      u: "scoping.html",
      p: "Problem scoping"
    },
    {
      t: "Sense, decide, clean",
      b: "Cheap sensors describe the room, an ESP32 decides, and a valve and pump do the cleaning — only after every sensor agrees the toilet is empty and safe.",
      u: "ideation.html",
      p: "Our idea"
    },
    {
      t: "See it working",
      b: "The 3D module turns, the five stages play out, and the safety simulator lets you try the awkward cases — someone still inside, a low tank, a sensor that disagrees.",
      u: "system.html",
      p: "How it works"
    },
    {
      t: "Six students, KGRCET",
      b: "DTSD Team 3, B.Tech students at KG Reddy College of Engineering & Technology. Names, roll numbers and the poster are on the team page.",
      u: "team.html",
      p: "The team"
    }
  ];

  /* ---------- language helpers ---------- */
  var STOP = ("the a an and or of to in on for with at by from is are was were be been being it its this that these " +
    "those as into about over under than then so if but not no do does did doing have has had you your i we our they " +
    "their he she them his her there here what which who whom whose when where why how can could should would will " +
    "shall may might must please tell give show me my us also any some all more most other such only own same too " +
    "very s t just don now").split(" ");

  function stem(w) {
    return w.replace(/(ies)$/, "y").replace(/(ing|ed|es|s)$/, "");
  }

  function words(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(function (w) {
      return w.length > 2 && STOP.indexOf(w) === -1;
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  /* ---------- index the site text ---------- */
  var df = Object.create(null);
  var indexed = KB.map(function (item) {
    var text = (item.h + " " + item.t + " " + (item.c || "")).toLowerCase();
    var terms = words(text).map(stem);
    var set = Object.create(null), tf = Object.create(null), own = Object.create(null);
    terms.forEach(function (w) {
      if (!tf[w]) { set[w] = 1; df[w] = (df[w] || 0) + 1; }
      tf[w] = (tf[w] || 0) + 1;
    });
    words((item.h + " " + item.t).toLowerCase()).map(stem).forEach(function (w) {
      own[w] = (own[w] || 0) + 1;
    });
    var head = Object.create(null);
    words((item.h || "") + " " + (item.p || "")).map(stem).forEach(function (w) { head[w] = 1; });
    return { item: item, text: text, set: set, tf: tf, own: own, head: head, len: Math.max(1, terms.length) };
  });

  var N = Math.max(1, indexed.length);
  function idf(w) {
    var n = df[w] || 0;
    return n ? Math.log(1 + N / n) : 0;
  }

  function ownScore(row, qs) {
    var n = 0;
    qs.forEach(function (q) { if (row.own[q]) n += 1; });
    return n;
  }

  function firstChunkOf(url) {
    for (var i = 0; i < KB.length; i += 1) if (KB[i].u === url) return KB[i];
    return null;
  }

  function bestPassage(question) {
    var qs = words(question).map(stem).filter(function (w, i, arr) {
      return arr.indexOf(w) === i && w.length > 3 && STOP.indexOf(w) === -1;
    });
    if (!qs.length || !indexed.length) return null;

    var scored = [];
    indexed.forEach(function (row) {
      var score = 0, hits = 0;
      qs.forEach(function (q) {
        if (row.set[q]) {
          score += idf(q) * 1.6 * (1 + Math.min(row.tf[q] || 1, 4) * 0.28);
          if (row.head[q]) score += idf(q) * 1.1;
          hits += 1;
        } else if (q.length >= 5 && Object.keys(row.set).some(function (w) {
          return w.length > 4 && w.indexOf(q) === 0;
        })) {
          score += idf(q) * 0.4;
          hits += 1;
        }
      });
      if (!hits) return;
      for (var i = 1; i < qs.length; i += 1) {
        if (row.text.indexOf(qs[i - 1] + " " + qs[i]) !== -1) score += 1.1;
      }
      score = score * (1 + Math.min(hits, 5) * 0.12) / Math.sqrt(Math.log(8 + row.len));
      scored.push({ row: row, score: score });
    });
    if (!scored.length) return null;

    var pages = Object.create(null);
    scored.forEach(function (s) {
      var u = s.row.item.u;
      (pages[u] = pages[u] || []).push(s);
    });

    var best = null, bestScore = 0, bestUrl = null;
    Object.keys(pages).forEach(function (u) {
      var rows = pages[u].slice().sort(function (a, b) { return b.score - a.score; });
      var pageScore = (rows[0] ? rows[0].score : 0) + ((rows[1] ? rows[1].score : 0) + (rows[2] ? rows[2].score : 0)) * 0.22;
      if (pageScore > bestScore) {
        bestScore = pageScore;
        bestUrl = u;
      }
    });

    if (bestScore < 0.9 || !bestUrl) return null;
    var own = pages[bestUrl].slice().sort(function (a, b) {
      return ownScore(b.row, qs) - ownScore(a.row, qs);
    });
    best = ownScore(own[0].row, qs) > 0 ? own[0].row.item : (firstChunkOf(bestUrl) || own[0].row.item);
    return best;
  }

  /* ---------- rendering ---------- */
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function scrollLog() {
    log.scrollTop = log.scrollHeight;
  }

  function say(text, who) {
    var row = el("div", "assist-msg " + (who === "me" ? "me" : "bot"));
    row.appendChild(el("div", "assist-bubble", text));
    log.appendChild(row);
    scrollLog();
    return row;
  }

  function sayCard(pageLabel, title, body, url) {
    var row = el("div", "assist-msg bot");
    var card = el("div", "assist-card");
    if (pageLabel) card.appendChild(el("span", "assist-kicker", escapeHtml(pageLabel)));
    if (title) card.appendChild(el("b", null, escapeHtml(title)));
    card.appendChild(el("p", null, escapeHtml(body)));
    if (url) {
      var go = el("a", "assist-go", "Open this page &rarr;");
      go.href = url;
      card.appendChild(go);
    }
    row.appendChild(card);
    log.appendChild(row);
    scrollLog();
    return row;
  }

  var chips = [];
  function setChips(list) {
    chips = list || [];
    if (!chipsBox) return;
    chipsBox.innerHTML = "";
    chips.forEach(function (c) {
      var b = el("button", "assist-chip", escapeHtml(c.label));
      b.type = "button";
      b.addEventListener("click", function () { run(c); });
      chipsBox.appendChild(b);
    });
  }

  function run(chip) {
    if (chip.action === "tour") return startTour();
    if (chip.href) {
      window.location.href = chip.href;
      return;
    }
    if (chip.action === "categories") {
      say("Sure — what would you like to look at?", "bot");
      setChips(CATEGORIES);
      return;
    }
    ask(chip.q || chip.label);
  }

  function relatedChips(passage) {
    var out = [];
    var seen = Object.create(null);
    seen[(passage.h || "").toLowerCase()] = 1;
    KB.forEach(function (item) {
      if (out.length >= 3) return;
      if (item.u !== passage.u || !item.h || seen[item.h.toLowerCase()]) return;
      if (item.t.length < 40) return;
      seen[item.h.toLowerCase()] = 1;
      out.push({ label: item.h.length > 42 ? item.h.slice(0, 40) + "…" : item.h, q: item.h });
    });
    out.push({ label: "Something else", action: "categories" });
    return out;
  }

  function ask(text) {
    var clean = String(text || "").trim();
    if (!clean) return;
    input.value = "";
    say(escapeHtml(clean.replace(/[<>]/g, "")), "me");

    var passage = bestPassage(clean);
    if (!passage) {
      say(FALLBACK, "bot");
      setChips(CATEGORIES);
      return;
    }
    var title = passage.h || passage.p;
    sayCard(passage.h ? passage.p : "", title, trim(passage.t), passage.u);
    setChips(relatedChips(passage));
  }

  function trim(text) {
    if (text.length <= 330) return text;
    var cut = text.slice(0, 330);
    var stop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
    cut = stop > 150 ? cut.slice(0, stop + 1) : cut.replace(/\s+\S*$/, "") + "…";
    return cut;
  }

  /* ---------- tour ---------- */
  var tourIndex = -1;
  function startTour() {
    tourIndex = -1;
    say("Six stops, about a minute. Tap through at your own pace.", "bot");
    nextTourStep();
  }

  function nextTourStep() {
    tourIndex += 1;
    if (tourIndex >= TOUR.length) {
      say("That is the whole journey. Anything you want to check again?", "bot");
      setChips(CATEGORIES);
      return;
    }
    var step = TOUR[tourIndex];
    var row = el("div", "assist-msg bot");
    var card = el("div", "assist-card tour");
    card.appendChild(el("span", "assist-kicker", "Stop " + (tourIndex + 1) + " of " + TOUR.length + " · " + escapeHtml(step.p)));
    card.appendChild(el("b", null, escapeHtml(step.t)));
    card.appendChild(el("p", null, escapeHtml(step.b)));

    var actions = el("div", "assist-actions");
    var go = el("a", "assist-go", "Open page");
    go.href = step.u;
    actions.appendChild(go);
    if (tourIndex < TOUR.length - 1) {
      var next = el("button", "assist-next", "Next stop →");
      next.type = "button";
      next.addEventListener("click", nextTourStep);
      actions.appendChild(next);
    } else {
      var done = el("button", "assist-next", "Finish");
      done.type = "button";
      done.addEventListener("click", function () {
        say("That is the whole journey. Anything you want to check again?", "bot");
        setChips(CATEGORIES);
      });
      actions.appendChild(done);
    }
    card.appendChild(actions);
    row.appendChild(card);
    log.appendChild(row);
    scrollLog();
    setChips([{ label: "Skip the tour", action: "categories" }]);
  }

  /* ---------- state ---------- */
  var started = false;

  function open() {
    panel.hidden = false;
    panel.style.display = "flex";
    root.classList.add("open");
    fab.setAttribute("aria-expanded", "true");
    if (!started) {
      started = true;
      say(GREETING, "bot");
      setChips(CATEGORIES);
    }
    input.focus({ preventScroll: true });
  }

  function close() {
    panel.hidden = true;
    panel.style.display = "none";
    root.classList.remove("open");
    fab.setAttribute("aria-expanded", "false");
  }

  function restart() {
    log.innerHTML = "";
    tourIndex = -1;
    say(GREETING, "bot");
    setChips(CATEGORIES);
    input.focus({ preventScroll: true });
  }

  fab.addEventListener("click", function () {
    if (panel.hidden) open();
    else close();
  });

  if (closeBtn) {
    closeBtn.addEventListener("click", function (e) {
      e.preventDefault();
      close();
      fab.focus({ preventScroll: true });
    });
  }

  if (resetBtn) resetBtn.addEventListener("click", restart);

  document.addEventListener("pointerdown", function (e) {
    if (panel.hidden || root.contains(e.target)) return;
    close();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !panel.hidden) {
      close();
      fab.focus({ preventScroll: true });
    }
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    ask(input.value);
  });

  /* the panel starts closed, whatever the stylesheet says */
  close();
})();
