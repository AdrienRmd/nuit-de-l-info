/* Moteur d'escape game — Opération Aube Rouge
   Défi Cyber Escape Challenge (Aman Technologies) · Nuit de l'Info 2026
   Énigmes autoportantes : adaptables au sujet national révélé le 3/12. */
(function () {
  "use strict";

  /* ---------- données ----------
     Embarquées = REPLI. Source de vérité : data/enigmes.json (fetch au démarrage ;
     si le fetch échoue — file://, réseau — on garde ceci). */
  var ENIGMES = [
    {
      id: "crypto",
      num: "VERROU 01",
      cat: "Crypto",
      titre: "Le message de l'aube",
      story: "L'équipe de veille a intercepté un message laissé par l'intrus sur le bureau du serveur. Il est court — et visiblement chiffré « à l'ancienne ».",
      content: '<div class="t-head"><span class="t-dot"></span><span class="t-dot"></span><span class="t-dot"></span>&nbsp;message_intercepte.txt</div><pre>INSCRIPTION GRAVÉE :\n\n  <span class="ln-warn">LQWUXV GHWHFWH — PRW FOp : DXEH</span></pre>',
      question: "Quel est le mot-clé (4 lettres) ?",
      answer: ["aube"],
      hints: [
        "Jules César chiffrait ses messages en décalant chaque lettre de 3 positions dans l'alphabet.",
        "Décalez chaque lettre de 3 vers la gauche : D→A, X→U, E→B, H→E…"
      ],
      expl: "Un chiffre de César (décalage +3) : D→A, X→U, E→B, H→E donne « AUBE ». Les chiffres de substitution se cassent par analyse de fréquence dès que le message s'allonge."
    },
    {
      id: "websec",
      num: "VERROU 02",
      cat: "Web",
      titre: "La porte dérobée du formulaire",
      story: "Le journal du pare-feu a capté la requête qui a ouvert la porte. Le WAF l'a enregistrée « encodée » — telle qu'elle voyage dans une URL.",
      content: '<div class="t-head"><span class="t-dot"></span><span class="t-dot"></span><span class="t-dot"></span>&nbsp;waf.log</div><pre><span class="ln-mut">10-12-2026 23:47:12</span> <span class="ln-ko">SUSPECT</span>\nGET /login?user=<span class="ln-warn">admin%27%20OR%201%3D1%23</span>&amp;go=1</pre>',
      question: "Décodez le payload : quel fragment SQL l'attaquant injecte-t-il ?",
      answer: ["or 1=1", "' or 1=1#", "or 1=1#", "or 1=1--", "' or 1=1--", "1=1"],
      hints: [
        "Dans une URL, %27 = apostrophe ('), %20 = espace, %23 = dièse (#).",
        "La requête SQL côté serveur ressemble à : …WHERE user='admin' OR 1=1#' AND pass=…"
      ],
      expl: "Décodé : admin' OR 1=1#. L'apostrophe ferme la chaîne, « OR 1=1 » rend la condition toujours vraie, et # met le reste en commentaire (le mot de passe n'est plus vérifié). Parade : requêtes préparées."
    },
    {
      id: "forensic",
      num: "VERROU 03",
      cat: "Forensique",
      titre: "La rafale silencieuse",
      story: "Les journaux d'accès du serveur de l'association couvrent la fenêtre de l'intrusion. Une adresse s'est comportée différemment des autres.",
      content: '<div class="t-head"><span class="t-dot"></span><span class="t-dot"></span><span class="t-dot"></span>&nbsp;access.log (extrait)</div><pre><span class="ln-mut">23:44:02</span> <span class="ln-ip">10.0.0.14</span>  GET  /             <span class="ln-ok">200</span>\n<span class="ln-mut">23:46:39</span> <span class="ln-ip">10.0.0.22</span>  GET  /adherer      <span class="ln-ok">200</span>\n<span class="ln-mut">23:49:03</span> <span class="ln-ip">10.0.0.31</span>  GET  /actualites   <span class="ln-ok">200</span>\n<span class="ln-mut">23:49:41</span> <span class="ln-ip">203.0.113.87</span> GET /wp-admin     <span class="ln-ko">404</span>\n<span class="ln-mut">23:49:44</span> <span class="ln-ip">203.0.113.87</span> GET /.env         <span class="ln-ko">404</span>\n<span class="ln-mut">23:49:47</span> <span class="ln-ip">203.0.113.87</span> GET /backups/     <span class="ln-ko">404</span>\n<span class="ln-mut">23:49:52</span> <span class="ln-ip">203.0.113.87</span> GET /admin        <span class="ln-ko">404</span>\n<span class="ln-mut">23:50:04</span> <span class="ln-ip">203.0.113.87</span> POST /login      <span class="ln-warn">200</span> <span class="ln-ko">&lt;!-- étrange --&gt;</span>\n<span class="ln-mut">23:51:18</span> <span class="ln-ip">10.0.0.14</span>  GET  /             <span class="ln-ok">200</span></pre>',
      question: "Quelle est l'adresse IP de l'attaquant ?",
      answer: ["203.0.113.87"],
      hints: [
        "Comparez le comportement des adresses internes (10.x.x.x) et des autres.",
        "Une série de 404 rapprochés = quelqu'un qui cherche des pages cachées… puis trouve."
      ],
      expl: "203.0.113.87 enchaîne les sondes (404) en quelques secondes puis réussit un POST /login : c'est le schéma classique reconnaissance → exploitation. Les 10.x.x.x naviguent normalement."
    },
    {
      id: "network",
      num: "VERROU 04",
      cat: "Réseau",
      titre: "Le signal régulier",
      story: "La capture réseau montre un dialogue louche : le serveur compromis « téléphone » régulièrement à l'extérieur. On appelle ça un beacon.",
      content: '<div class="t-head"><span class="t-dot"></span><span class="t-dot"></span><span class="t-dot"></span>&nbsp;capture.pcap (extrait)</div><pre><span class="ln-mut">00:12:00.003</span> 10.0.0.14 → <span class="ln-warn">x7f3.aube-red.example</span>  SYN  <span class="ln-ko">port 4443</span>\n<span class="ln-mut">00:13:00.004</span> 10.0.0.14 → <span class="ln-warn">x7f3.aube-red.example</span>  SYN  <span class="ln-ko">port 4443</span>\n<span class="ln-mut">00:14:00.003</span> 10.0.0.14 → <span class="ln-warn">x7f3.aube-red.example</span>  SYN  <span class="ln-ko">port 4443</span>\n<span class="ln-mut">00:15:00.004</span> 10.0.0.14 → <span class="ln-warn">x7f3.aube-red.example</span>  SYN  <span class="ln-ko">port 4443</span>\n<span class="ln-mut">00:16:00.004</span> 10.0.0.14 → <span class="ln-warn">x7f3.aube-red.example</span>  SYN  <span class="ln-ko">port 4443</span></pre>',
      question: "Sur quel port écoute le serveur de commande (C2) ?",
      answer: ["4443"],
      hints: [
        "Le trafic légitime utilise 80/443. Cherchez le port qui ne devrait pas être là.",
        "Un beacon appelle son maître à intervalle fixe — ici, toutes les 60 secondes."
      ],
      expl: "Port 4443 : les connexions répétées toutes les 60 s vers un domaine au nom aléatoire signent un canal de commande et contrôle (C2). Bloquer ce flux coupe la main de l'attaquant."
    },
    {
      id: "reverse",
      num: "VERROU 05",
      cat: "Reverse",
      titre: "Le script de l'ombre",
      story: "Dans le dossier temporaire du serveur, un script minuscule tourne en boucle. Il n'affiche rien à l'écran — mais il connaît le prochain code.",
      content: '<div class="t-head"><span class="t-dot"></span><span class="t-dot"></span><span class="t-dot"></span>&nbsp;shadow.js</div><pre>(function(){\n  var _0x = "0K_EBUA";\n  var out = _0x.split("").reverse().join("");\n  while(true){ /* boucle infinie : occupe le CPU */ }\n  console.log(out);\n})();</pre>',
      question: "Que contient la variable « out » ?",
      answer: ["AUBE_K0", "aube_k0"],
      hints: [
        "Ne lancez pas le script : lisez-le. Que fait split(\"\").reverse().join(\"\") ?",
        "Écrivez « 0K_EBUA » sur un papier et lisez-le de droite à gauche."
      ],
      expl: "La chaîne « 0K_EBUA » renversée donne « AUBE_K0 ». En reverse engineering, on n'exécute jamais le code suspect : on l'analyse (la boucle infinie était le piège)."
    },
    {
      id: "stegano",
      num: "VERROU 06",
      cat: "Enquête",
      titre: "Sous vos yeux",
      story: "Dernier verrou. L'intrus a caché le code final « quelque part de évident » — tellement évident que personne ne regarde.",
      content: '<div class="t-head"><span class="t-dot"></span><span class="t-dot"></span><span class="t-dot"></span>&nbsp;note_finale.txt</div><pre><span class="ln-mut">« Le web a une mémoire : tout ce qui est servi</span>\n<span class="ln-mut">  au navigateur lui a été donné par le serveur.</span>\n<span class="ln-mut">  Le secret n\'est jamais caché : il est ignoré. »</span></pre>',
      question: "Quel est le code final (deux mots, un tiret) ?",
      answer: ["lune-noire", "lune noire", "lunenoire"],
      hints: [
        "La page que vous lisez en ce moment est elle-même un document. Affichez son code source (Ctrl+U, ou clic droit → « Code source de la page »).",
        "Cherchez un commentaire HTML — quelque chose entre &lt;!-- et --&gt; — vers la fin du document."
      ],
      expl: "Le code « LUNE-NOIRE » était dans un commentaire HTML de la page, visible dans le code source. Règle d'or : tout ce qui arrive dans le navigateur est public — jamais de secret côté client."
    }
  ];

  var EMBARQUE = ENIGMES;

  /* ---------- réseau (best-effort, toujours avec repli) ---------- */
  function getJSON(url, opts, ms) {
    if (!window.fetch) return Promise.reject(new Error("fetch absent"));
    opts = opts || {};
    var ctrl = window.AbortController ? new AbortController() : null;
    var t = ctrl ? setTimeout(function () { ctrl.abort(); }, ms || 3000) : null;
    if (ctrl) opts.signal = ctrl.signal;
    return fetch(url, opts)
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) { if (t) clearTimeout(t); return d; },
            function (e) { if (t) clearTimeout(t); throw e; });
  }

  function valideEnigmes(d) {
    return Array.isArray(d) && d.length > 0 && d.every(function (x) {
      return x && typeof x.id === "string" && typeof x.titre === "string" &&
        Array.isArray(x.answer) && x.answer.length > 0 && Array.isArray(x.hints);
    });
  }

  function charger() {
    return getJSON("data/enigmes.json", { cache: "no-cache" }, 3000)
      .then(function (d) { return valideEnigmes(d) ? d : EMBARQUE; })
      .catch(function () { return EMBARQUE; });
  }

  /* Tableau partagé : api/score.php (GET = liste, POST {pseudo,time} = ajout).
     null = API indisponible → on affiche le tableau local (localStorage). */
  var API_SCORE = "api/score.php";
  var shared = null;

  function lignesValides(d) {
    var rows = Array.isArray(d) ? d : (d && Array.isArray(d.scores) ? d.scores : null);
    if (!rows) return null;
    return rows.filter(function (r) {
      return r && typeof r.pseudo === "string" && typeof r.time === "number" && isFinite(r.time);
    }).sort(function (a, b) { return a.time - b.time; });
  }

  function refreshShared() {
    return getJSON(API_SCORE, { cache: "no-store" }, 2500)
      .then(function (d) { shared = lignesValides(d); })
      .catch(function () { shared = null; })
      .then(function () { if (!el.win.hidden) renderBoard(); });
  }

  function postScore(p, t) {
    return getJSON(API_SCORE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pseudo: p, time: t })
    }, 2500).catch(function () { /* repli silencieux : le score local est déjà enregistré */ })
      .then(refreshShared);
  }

  /* ---------- état (localStorage) ---------- */
  var KEY = "aube_jeu_v1";
  var PENALTY_MIN = 2;
  var state = load();

  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.solved instanceof Array) return s;
    } catch (e) { /* corrupt : repart de zéro */ }
    return { started: null, solved: [], hintsUsed: {}, finished: null, board: [] };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  /* ---------- utilitaires ---------- */
  function norm(v) {
    return String(v || "")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // accents
      .toLowerCase()
      .replace(/[\s'\"#;,_\-.]/g, "")                   // tolérance ponctuation/espaces
      .trim();
  }
  function fmt(ms) {
    var s = Math.floor(ms / 1000);
    var m = Math.floor(s / 60); s = s % 60;
    var h = Math.floor(m / 60); m = m % 60;
    return (h > 0 ? h + "h " : "") + (h > 0 || m >= 10 ? "" : "0") + m + ":" + (s < 10 ? "0" : "") + s;
  }
  function penalty() { return totalHints() * PENALTY_MIN * 60000; }
  function totalHints() {
    var n = 0;
    Object.keys(state.hintsUsed).forEach(function (k) { n += state.hintsUsed[k] || 0; });
    return n;
  }
  function elapsed() {
    if (!state.started) return 0;
    var end = state.finished || Date.now();
    return end - state.started;
  }
  function scoreMs() { return elapsed() + penalty(); }

  /* ---------- éléments ---------- */
  var el = {
    verrous: document.getElementById("verrous"),
    panel: document.getElementById("panel"),
    title: document.getElementById("p-title"),
    story: document.getElementById("p-story"),
    content: document.getElementById("p-content"),
    question: document.getElementById("p-question"),
    answer: document.getElementById("p-answer"),
    submit: document.getElementById("p-submit"),
    hint: document.getElementById("p-hint"),
    feedback: document.getElementById("p-feedback"),
    hints: document.getElementById("p-hints"),
    expl: document.getElementById("p-expl"),
    open: document.getElementById("g-open"),
    total: document.getElementById("g-total"),
    chrono: document.getElementById("g-chrono"),
    hintsN: document.getElementById("g-hints"),
    start: document.getElementById("g-start"),
    reset: document.getElementById("g-reset"),
    win: document.getElementById("g-win"),
    winStats: document.getElementById("g-win-stats"),
    pseudo: document.getElementById("g-pseudo"),
    saveBtn: document.getElementById("g-save"),
    board: document.getElementById("g-board")
  };

  var current = null;

  /* ---------- rendu ---------- */
  function renderVerrous() {
    el.verrous.innerHTML = "";
    ENIGMES.forEach(function (e) {
      var isSolved = state.solved.indexOf(e.id) >= 0;
      var b = document.createElement("button");
      b.className = "verrou" + (isSolved ? " open" : "");
      b.type = "button";
      b.innerHTML = '<div class="v-num">' + e.num + (isSolved ? " · OUVERT" : "") + '</div>' +
        '<div class="v-title">' + e.titre + '</div>' +
        '<div class="v-cat">' + e.cat + '</div>' +
        '<div class="v-state">' + (isSolved ? "✔ résolu" : "🔒 cliquer pour ouvrir") + '</div>';
      b.addEventListener("click", function () { openEnigma(e.id); });
      el.verrous.appendChild(b);
    });
    el.open.textContent = state.solved.length;
    el.total.textContent = ENIGMES.length;
    el.hintsN.textContent = totalHints();
  }

  function openEnigma(id) {
    var e = ENIGMES.filter(function (x) { return x.id === id; })[0];
    if (!e) return;
    current = e;
    var solved = state.solved.indexOf(e.id) >= 0;
    el.panel.hidden = false;
    el.title.innerHTML = '<span class="cat">' + e.num + ' · ' + e.cat + '</span>' + e.titre;
    el.story.textContent = e.story;
    el.content.innerHTML = e.content;
    el.question.textContent = e.question;
    el.answer.value = "";
    el.answer.disabled = solved;
    el.submit.disabled = solved;
    el.hint.disabled = solved;
    el.feedback.className = "feedback";
    el.feedback.textContent = "";
    el.expl.hidden = true;
    renderHints(e);
    if (solved) {
      el.feedback.className = "feedback ok";
      el.feedback.textContent = "✔ Verrou déjà ouvert.";
      el.expl.hidden = false;
      el.expl.textContent = e.expl;
    }
    el.panel.scrollIntoView({ behavior: "smooth", block: "start" });
    if (!solved) el.answer.focus();
  }

  function renderHints(e) {
    el.hints.innerHTML = "";
    var used = state.hintsUsed[e.id] || 0;
    e.hints.forEach(function (h, i) {
      if (i < used) {
        var d = document.createElement("div");
        d.className = "hint";
        d.textContent = "Indice " + (i + 1) + " : " + h;
        el.hints.appendChild(d);
      }
    });
    if (used < e.hints.length && state.solved.indexOf(e.id) < 0) {
      el.hint.textContent = "Indice (" + used + "/" + e.hints.length + ", +2 min)";
      el.hint.disabled = false;
    } else {
      el.hint.disabled = true;
      el.hint.textContent = "Indice";
    }
  }

  /* ---------- actions ---------- */
  function check() {
    if (!current || state.solved.indexOf(current.id) >= 0) return;
    var v = norm(el.answer.value);
    var ok = v !== "" && current.answer.some(function (a) { return norm(a) === v; });
    if (ok) {
      state.solved.push(current.id);
      save();
      el.feedback.className = "feedback ok";
      el.feedback.textContent = "✔ Exact — verrou ouvert !";
      el.expl.hidden = false;
      el.expl.textContent = current.expl;
      el.answer.disabled = true;
      el.submit.disabled = true;
      el.hint.disabled = true;
      renderVerrous();
      if (state.solved.length === ENIGMES.length) finish();
    } else {
      el.feedback.className = "feedback ko";
      el.feedback.textContent = "✘ Ce n'est pas ça. Reprenez les indices… ou décomposez le problème.";
      el.answer.select();
    }
  }

  function useHint() {
    if (!current) return;
    var used = state.hintsUsed[current.id] || 0;
    if (used >= current.hints.length) return;
    state.hintsUsed[current.id] = used + 1;
    save();
    renderHints(current);
    el.hintsN.textContent = totalHints();
  }

  function start() {
    if (!state.started) {
      state.started = Date.now();
      save();
    }
    openEnigma(ENIGMES[0].id);
    el.start.textContent = "▶ Mission en cours…";
  }

  function finish() {
    state.finished = Date.now();
    save();
    el.panel.hidden = true;
    el.win.hidden = false;
    el.winStats.textContent = "Temps : " + fmt(elapsed()) +
      (totalHints() > 0 ? " + " + totalHints() * PENALTY_MIN + " min de pénalité (indices)" : "") +
      " · score final : " + fmt(scoreMs());
    var msg = document.getElementById("g-win-msg");
    if (msg) msg.textContent = "Les six verrous sont tombés en " + fmt(scoreMs()) +
      ". L'intrus a laissé un mot : « la prochaine fois, changez le mot de passe de l'admin. »";
    renderBoard();
    refreshShared();
    el.win.scrollIntoView({ behavior: "smooth" });
  }

  function renderBoard() {
    var rows = (shared && shared.length ? shared : (state.board || [])).slice(0, 5);
    if (!rows.length) { el.board.innerHTML = '<p class="muted" style="text-align:center">Aucun score enregistré — soyez la première légende.</p>'; return; }
    var html = "<table><tr><th>#</th><th>Pseudo</th><th>Score</th></tr>";
    rows.forEach(function (r, i) {
      html += "<tr><td>" + (i + 1) + "</td><td>" + escapeHtml(r.pseudo) + "</td><td>" + fmt(r.time) + "</td></tr>";
    });
    html += "</table>";
    el.board.innerHTML = html;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function saveScore() {
    var p = (el.pseudo.value || "").trim() || "anonyme";
    if (!state.board) state.board = [];
    state.board.push({ pseudo: p, time: scoreMs(), date: Date.now() });
    state.board.sort(function (a, b) { return a.time - b.time; });
    state.board = state.board.slice(0, 5);
    save();
    renderBoard();
    el.saveBtn.disabled = true;
    el.saveBtn.textContent = "✔ Enregistré";
    postScore(p, scoreMs());
  }

  /* ---------- chrono ---------- */
  setInterval(function () {
    if (state.started) el.chrono.textContent = fmt(elapsed());
  }, 1000);

  /* ---------- init ---------- */
  el.submit.addEventListener("click", check);
  el.answer.addEventListener("keydown", function (ev) { if (ev.key === "Enter") check(); });
  el.hint.addEventListener("click", useHint);
  el.start.addEventListener("click", start);
  el.saveBtn.addEventListener("click", saveScore);
  el.reset.addEventListener("click", function () {
    if (confirm("Réinitialiser toute la progression du jeu ?")) {
      localStorage.removeItem(KEY);
      state = load();
      renderVerrous();
      el.panel.hidden = true;
      el.win.hidden = true;
      el.chrono.textContent = "00:00";
      el.start.textContent = "▶ Lancer la mission";
      el.saveBtn.disabled = false;
      el.saveBtn.textContent = "Inscrire au tableau";
    }
  });

  if (state.started) el.start.textContent = "▶ Mission en cours…";
  charger().then(function (data) {
    ENIGMES = data;
    renderVerrous();
    if (state.solved.length === ENIGMES.length && state.started) finish();
  });
})();
