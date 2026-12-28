/* ============================================================
   Project assistant — a small, self-contained helper for questions
   about the Smart Toilet Cleaning System.
   Everything runs in the visitor's browser: no API keys, no network
   requests, no analytics. Answers are written from the project pages.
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
    "Hello. I am a helper for this project page. Ask me about the sensors, the cleaning cycle, " +
    "water use, the safety rules or the team — I will point you to the right page.";

  var FALLBACK =
    "I do not have that one. The <a href=\"contact.html\">project query page</a> reaches the team " +
    "directly, and the <a href=\"system.html\">system page</a> covers the technical detail.";

  /* each entry: keys = phrases that should match, a = the answer */
  var KB = [
    {
      keys: ["empty", "know the toilet is empty", "occupied", "someone inside", "person inside", "vacant", "detect"],
      a: "Three things have to agree before anything happens. A PIR sensor looks for movement inside, a door sensor sees the door open and close, and a water-level sensor keeps the pump from running dry. The ESP32 controller waits until all three say the toilet is empty and safe. Nothing sprays while a person may still be inside — that rule comes first, before water saving."
    },
    {
      keys: ["5 stage", "five stage", "stages", "cycle", "step by step", "process"],
      a: "The cycle has five stages: <b>1.</b> person enters — the system stands down; <b>2.</b> person leaves — the door sensor notices; <b>3.</b> safety check — sensors confirm the room is empty; <b>4.</b> cleaning — valve and pump run for a fixed time while the nozzles spray; <b>5.</b> stop and reset — water stops on its own and the system waits for the next person. You can watch it run on the <a href=\"system.html\">system page</a>."
    },
    {
      keys: ["water", "litre", "liter", "how much water", "tank", "storage", "4000", "6000"],
      a: "The site has a 6,000 litre storage tank and a daily need of about 4,000 litres, so one full tank covers roughly a day and a half. The wash itself is timed rather than continuous, which is what keeps that daily figure within reach. The numbers and the working are on the <a href=\"scoping.html\">problem scoping page</a>."
    },
    {
      keys: ["sensor", "sensors", "parts", "hardware", "components", "esp32", "valve", "pump", "nozzle", "pir"],
      a: "The parts are deliberately ordinary: a PIR motion sensor, a door sensor, a water-level sensor, an ESP32 controller, a solenoid valve, a pump and sprinkler nozzles. No cameras and no personal data. Each part is labelled on the <a href=\"system.html\">3D model</a>, and the reasoning behind them is on the <a href=\"ideation.html\">idea page</a>."
    },
    {
      keys: ["built", "prototype", "working model", "real", "tested", "installed", "exists"],
      a: "Honest answer: this is a proposed design, not a working installation yet. The 3D module and the safety simulator show how the logic behaves; the physical build and field testing are still ahead. That is stated plainly under \"Still to be proven\" on the <a href=\"system.html\">system page</a>."
    },
    {
      keys: ["who made", "team", "members", "students", "made this", "author"],
      a: "Six B.Tech students of KG Reddy College of Engineering &amp; Technology (KGRCET), DTSD Team 3: Rajesh, Charan Tej, Niranjan, Suzan, Harshith and Dhakshitha. Names, roll numbers and the project poster are on the <a href=\"team.html\">team page</a>."
    },
    {
      keys: ["college", "kgr", "kgrcet", "university", "institution", "campus"],
      a: "This is coursework at <a href=\"https://kgr.ac.in/\" target=\"_blank\" rel=\"noopener noreferrer\">KG Reddy College of Engineering &amp; Technology</a> (KGRCET), Hyderabad — a Design Thinking and Social Innovation project under the Environment theme."
    },
    {
      keys: ["field visit", "mehdipatnam", "where did you go", "site", "survey"],
      a: "We visited the public toilet at Mehdipatnam Bus Stand, Hyderabad on 9 November 2026, and interviewed people who use it. The photographs and the before/after comparison are on the <a href=\"field-visit.html\">field visit page</a>."
    },
    {
      keys: ["sdg", "sustainable", "goal 6", "theme", "why environment", "united nations"],
      a: "The theme is Environment, and it maps to SDG 6 — Clean Water and Sanitation. A public toilet needs both halves of that goal: water that is actually clean, and sanitation that is genuinely usable. See <a href=\"scoping.html\">problem scoping</a> for the full argument."
    },
    {
      keys: ["safety", "safe", "risk", "accident", "fail", "error", "stuck"],
      a: "Safety sits above everything else in the logic: the pump may only run when every sensor agrees the room is empty, the wash is time-limited, and a dry-run cut-off stops the pump when the tank is low. The <a href=\"system.html\">safety simulator</a> lets you try the awkward cases yourself."
    },
    {
      keys: ["cost", "price", "budget", "expensive", "money"],
      a: "The design uses off-the-shelf parts — sensors, a controller, a valve, a pump and nozzles — so the cost stays close to a standard retrofit. We have not published a quotation; ask the team through the <a href=\"contact.html\">query form</a> and we will share what we have."
    },
    {
      keys: ["contact", "email", "reach", "write to", "query", "ask the team"],
      a: "Use the <a href=\"contact.html\">project query page</a>, or write to niranjanchatla08@gmail.com. Messages reach the team directly and are answered by a person, not by this helper."
    },
    {
      keys: ["use this", "cite", "reference", "documentation", "drawings", "report", "permission"],
      a: "You are welcome to use it for a college or municipal project. Write a short note about what you have in mind through the <a href=\"contact.html\">query page</a> and we will share the documentation and drawings we have."
    },
    {
      keys: ["who are you", "are you a bot", "robot", "ai", "chatbot", "human"],
      a: "I am a small helper built into this page. I match your question against the project's own notes and reply with the closest answer — no outside service is involved, and nothing you type leaves your browser. A team member answers anything I miss."
    }
  ];

  var CHIPS = [
    "How does it know the toilet is empty?",
    "How much water does it use?",
    "Is it built yet?",
    "Who made this?"
  ];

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
    var bubble = el("div", "assist-bubble");
    bubble.innerHTML = text;
    row.appendChild(bubble);
    log.appendChild(row);
    scrollLog();
  }

  function normalize(s) {
    return " " + s.toLowerCase().replace(/[^a-z0-9\s']/g, " ").replace(/\s+/g, " ").trim() + " ";
  }

  function answerFor(text) {
    var q = normalize(text);
    var best = null;
    var bestScore = 0;

    KB.forEach(function (item) {
      var score = 0;
      item.keys.forEach(function (key) {
        var k = normalize(key);
        if (q.indexOf(k) !== -1) score += k.trim().length * 3;
      });
      /* light word overlap for questions phrased differently */
      var words = q.split(" ").filter(function (w) {
        return w.length > 3;
      });
      words.forEach(function (w) {
        if (item.keys.join(" ").indexOf(w) !== -1) score += 2;
      });
      if (score > bestScore) {
        bestScore = score;
        best = item;
      }
    });

    return bestScore >= 6 && best ? best.a : FALLBACK;
  }

  function ask(text) {
    var clean = String(text || "").trim();
    if (!clean) return;
    say(clean.replace(/[<>]/g, ""), "me");
    input.value = "";
    var reply = answerFor(clean);
    var typing = el("div", "assist-msg bot");
    typing.appendChild(el("div", "assist-bubble typing", "<i></i><i></i><i></i>"));
    log.appendChild(typing);
    scrollLog();
    window.setTimeout(function () {
      log.removeChild(typing);
      say(reply, "bot");
    }, 260);
  }

  function buildChips() {
    if (!chipsBox || chipsBox.childElementCount) return;
    CHIPS.forEach(function (q) {
      var b = el("button", "assist-chip", q);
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
    window.setTimeout(function () {
      input.focus({ preventScroll: true });
    }, 60);
  }

  function close() {
    panel.hidden = true;
    root.classList.remove("open");
    fab.setAttribute("aria-expanded", "false");
    fab.focus({ preventScroll: true });
  }

  fab.addEventListener("click", function () {
    panel.hidden ? open() : close();
  });
  if (closeBtn) closeBtn.addEventListener("click", close);

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    ask(input.value);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !panel.hidden) close();
  });
})();
