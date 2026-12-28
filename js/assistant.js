/* ============================================================
   Project assistant — answers from the project's own pages.
   Every chunk of site text is loaded from js/site-kb.js (generated from the
   built HTML), scored against the question, and the closest passage is
   returned with a link to the page it came from.
   Runs entirely in the browser: no key, no request, no analytics.
   ============================================================ */
(function () {
  "use strict";

  var root = document.getElementById("assist");
  if (!root) return;

  var fab = document.getElementById("assistFab");
  var panel = document.getElementById("assistPanel");
  var closeBtn = document.getElementById("assistClose");
  var log = document.getElementById("assistLog");
  var chipsBox = document.getElementById("assistChips");
  var form = document.getElementById("assistForm");
  var input = document.getElementById("assistInput");
  if (!fab || !panel || !log || !form || !input) return;

  var GREETING =
    "Hello. I have read every page of this project. Ask about the sensors, the cleaning cycle, " +
    "water use, the safety logic, the field visit, the team or anything else on the site.";

  var FALLBACK =
    "I could not find that anywhere on the site. The <a href=\"contact.html\">project query page</a> " +
    "reaches the team directly, and every page is listed in the menu at the top.";

  var CHIPS = [
    "What did you see at the bus stand?",
    "How much water does it use?",
    "How does it know the toilet is empty?",
    "Is it built yet?"
  ];

  /* questions about the helper itself, answered directly */
  var META = [
    {
      keys: ["who are you", "are you a bot", "are you a robot", "are you ai", "chatbot", "what can you do", "help me"],
      a: "I am a helper built into this page. I read the text of the whole site — the field visit, the insights, " +
         "the numbers, the idea, the 3D system page and the team — and quote the part that answers you. " +
         "Nothing you type leaves your browser, and a team member answers anything I miss."
    },
    {
      keys: ["contact", "email", "phone", "reach you", "write to you", "query"],
      a: "Write through the <a href=\"contact.html\">project query page</a> or to niranjanchatla08@gmail.com. " +
         "A person replies, not me."
    },
    {
      keys: ["which pages", "site map", "what pages", "where do i find", "menu"],
      a: "Eight pages: Overview, The team, Field visit, User insights, Problem scoping, Our idea, How it works " +
         "(the 3D module and simulator), and Project query."
    }
  ];

  var KB = Array.isArray(window.SITE_KB) ? window.SITE_KB : [];
  var STOP = ("the a an and or of to in on for with at by from is are was were be been being it its this that these " +
    "those as into about over under than then so if but not no do does did doing have has had you your i we our they " +
    "their he she them them his her there here what which who whom whose when where why how can could should would " +
    "will shall may might must please tell give show me my us also any some all more most other such only own same " +
    "too very s t just don now").split(" ");

  /* light stemming so "cleaning" meets "clean", "sensors" meets "sensor" */
  function stem(w) {
    return w.replace(/(ies)$/, "y").replace(/(ing|ed|es|s)$/, "");
  }

  function words(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(function (w) {
      return w.length > 2 && STOP.indexOf(w) === -1;
    });
  }

  /* build a simple index: term -> number of chunks containing it */
  var df = Object.create(null);
  var indexed = KB.map(function (item) {
    var text = (item.h + " " + item.t + " " + (item.c || "")).toLowerCase();
    var terms = words(text).map(stem);
    var set = Object.create(null);
    var tf = Object.create(null);
    terms.forEach(function (w) {
      if (!tf[w]) { set[w] = 1; df[w] = (df[w] || 0) + 1; }
      tf[w] = (tf[w] || 0) + 1;
    });
    var head = Object.create(null);
    words((item.h || "") + " " + (item.p || "")).map(stem).forEach(function (w) { head[w] = 1; });

    /* the same again without the page context, so a passage is judged on its own words */
    var ownTerms = words((item.h + " " + item.t).toLowerCase()).map(stem);
    var own = Object.create(null);
    ownTerms.forEach(function (w) { own[w] = (own[w] || 0) + 1; });

    return { item: item, text: text, set: set, tf: tf, head: head, own: own, len: Math.max(1, terms.length) };
  });
  var N = Math.max(1, indexed.length);

  function idf(w) {
    var n = df[w] || 0;
    return n ? Math.log(1 + N / n) : 0;
  }

  function ownScore(row, qs) {
    var n = 0;
    qs.forEach(function (q) {
      if (row.own[q]) n += 1;
    });
    return n;
  }

  function firstChunkOf(url) {
    for (var i = 0; i < KB.length; i += 1) {
      if (KB[i].u === url) return KB[i];
    }
    return null;
  }

  function bestChunk(question) {
    var qs = words(question).map(stem).filter(function (w, i, arr) {
      return arr.indexOf(w) === i && w.length > 3 && STOP.indexOf(w) === -1;
    });
    if (!qs.length) return null;

    var scored = [];

    indexed.forEach(function (row) {
      var score = 0;
      var hits = 0;
      qs.forEach(function (q) {
        if (row.set[q]) {
          score += idf(q) * 1.6 * (1 + Math.min(row.tf[q] || 1, 4) * 0.28);
          if (row.head[q]) score += idf(q) * 1.1;
          hits += 1;
          return;
        }
        if (q.length >= 5) {
          var near = Object.keys(row.set).some(function (w) {
            return w.length > 4 && w.indexOf(q) === 0;
          });
          if (near) {
            score += idf(q) * 0.4;
            hits += 1;
          }
        }
      });
      if (!hits) return;

      /* reward a question whose words sit next to each other in the passage */
      for (var i = 1; i < qs.length; i += 1) {
        if (row.text.indexOf(qs[i - 1] + " " + qs[i]) !== -1) score += 1.1;
      }

      score = score * (1 + Math.min(hits, 5) * 0.12) / Math.sqrt(Math.log(8 + row.len));
      scored.push({ row: row, score: score });
    });

    if (!scored.length) return null;

    /* a page that keeps coming up is a better answer than one lucky sentence */
    var pages = Object.create(null);
    scored.forEach(function (s) {
      var u = s.row.item.u;
      if (!pages[u]) pages[u] = { scores: [], rows: [] };
      pages[u].scores.push(s.score);
      pages[u].rows.push(s);
    });

    var best = null;
    var bestScore = 0;
    Object.keys(pages).forEach(function (u) {
      var group = pages[u];
      group.scores.sort(function (a, b) { return b - a; });
      var head = group.scores[0] || 0;
      var rest = (group.scores[1] || 0) + (group.scores[2] || 0);
      var pageScore = head + rest * 0.22;
      if (pageScore > bestScore) {
        bestScore = pageScore;
        var ownRanked = group.rows.slice().sort(function (a, b) {
          return ownScore(b.row, qs) - ownScore(a.row, qs);
        });
        var winner = ownScore(ownRanked[0].row, qs) > 0 ? ownRanked[0].row.item : firstChunkOf(u);
        best = winner || ownRanked[0].row.item;
      }
    });

    if (bestScore < 0.9) return null;
    return best;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function trim(text) {
    if (text.length <= 340) return text;
    var cut = text.slice(0, 340);
    var stop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
    if (stop > 160) cut = cut.slice(0, stop + 1);
    else cut = cut.replace(/\s+\S*$/, "") + "…";
    return cut;
  }

  function metaAnswer(question) {
    var q = " " + question.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ") + " ";
    for (var i = 0; i < META.length; i += 1) {
      for (var k = 0; k < META[i].keys.length; k += 1) {
        if (q.indexOf(" " + META[i].keys[k] + " ") !== -1) return META[i].a;
      }
    }
    return null;
  }

  function replyTo(question) {
    var meta = metaAnswer(question);
    if (meta) return meta;

    var chunk = bestChunk(question);
    if (!chunk) return FALLBACK;

    var head = chunk.h ? "<b>" + escapeHtml(chunk.h) + "</b><br>" : "";
    return head + escapeHtml(trim(chunk.t)) +
      '<br><a href="' + chunk.u + '">Open the ' + escapeHtml(chunk.p) + " page</a>";
  }

  var started = false;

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
  }

  function ask(text) {
    var clean = String(text || "").trim();
    if (!clean) return;
    say(escapeHtml(clean.replace(/[<>]/g, "")), "me");
    input.value = "";
    say(replyTo(clean), "bot");
  }

  function buildChips() {
    if (!chipsBox || chipsBox.childElementCount) return;
    CHIPS.forEach(function (q) {
      var b = el("button", "assist-chip", escapeHtml(q));
      b.type = "button";
      b.addEventListener("click", function () {
        ask(q);
      });
      chipsBox.appendChild(b);
    });
  }

  function open() {
    panel.hidden = false;
    root.classList.add("open");
    fab.setAttribute("aria-expanded", "true");
    if (!started) {
      started = true;
      say(GREETING, "bot");
      buildChips();
    }
    input.focus({ preventScroll: true });
  }

  function close() {
    panel.hidden = true;
    root.classList.remove("open");
    fab.setAttribute("aria-expanded", "false");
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

  /* click anywhere outside the panel closes it, instantly */
  document.addEventListener("pointerdown", function (e) {
    if (panel.hidden) return;
    if (root.contains(e.target)) return;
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
})();
