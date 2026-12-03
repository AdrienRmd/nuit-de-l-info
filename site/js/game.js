/* Moteur d'escape game — Opération Aube Rouge
   Défi Cyber Escape Challenge (Aman Technologies) · Nuit de l'Info 2026

   Modèle de confiance : le navigateur n'a AUCUNE réponse. Il affiche les énigmes (champs publics)
   et demande au serveur (api/verrou.php, session PHP) de valider, de donner un indice, de mesurer
   le temps et d'inscrire le score. Explications et indices n'arrivent qu'une fois mérités.
   Hors ligne : « connexion requise pour valider », les réponses sont gardées (localStorage) et
   envoyées au retour du réseau. */
(function () {
  "use strict";

  /* ---------- données publiques ----------
     Embarquées = REPLI (file://, réseau coupé). Source de vérité : data/enigmes.json.
     Ni réponses, ni indices, ni explications : ils restent dans data/.reponses.json (serveur). */
  var EMBARQUE = [
    {
      "id": "crypto",
      "num": "VERROU 01",
      "cat": "Crypto",
      "titre": "Le message de l'aube",
      "story": "L'équipe de veille a intercepté un message laissé par l'intrus sur le bureau du serveur. Il est court — et visiblement chiffré « à l'ancienne ».",
      "content": "<div class=\"t-head\"><span class=\"t-dot\"></span><span class=\"t-dot\"></span><span class=\"t-dot\"></span>&nbsp;message_intercepte.txt</div><pre>INSCRIPTION GRAVÉE :\n\n  <span class=\"ln-warn\">LQWUXV GHWHFWH — PRW FOp : DXEH</span></pre>",
      "question": "Quel est le mot-clé (4 lettres) ?"
    },
    {
      "id": "websec",
      "num": "VERROU 02",
      "cat": "Web",
      "titre": "La porte dérobée du formulaire",
      "story": "Le journal du pare-feu a capté la requête qui a ouvert la porte. Le WAF l'a enregistrée « encodée » — telle qu'elle voyage dans une URL.",
      "content": "<div class=\"t-head\"><span class=\"t-dot\"></span><span class=\"t-dot\"></span><span class=\"t-dot\"></span>&nbsp;waf.log</div><pre><span class=\"ln-mut\">10-12-2026 23:47:12</span> <span class=\"ln-ko\">SUSPECT</span>\nGET /login?user=<span class=\"ln-warn\">admin%27%20OR%201%3D1%23</span>&amp;go=1</pre>",
      "question": "Décodez le payload : quel fragment SQL l'attaquant injecte-t-il ?"
    },
    {
      "id": "forensic",
      "num": "VERROU 03",
      "cat": "Forensique",
      "titre": "La rafale silencieuse",
      "story": "Les journaux d'accès du serveur de l'association couvrent la fenêtre de l'intrusion. Une adresse s'est comportée différemment des autres.",
      "content": "<div class=\"t-head\"><span class=\"t-dot\"></span><span class=\"t-dot\"></span><span class=\"t-dot\"></span>&nbsp;access.log (extrait)</div><pre><span class=\"ln-mut\">23:44:02</span> <span class=\"ln-ip\">10.0.0.14</span>  GET  /             <span class=\"ln-ok\">200</span>\n<span class=\"ln-mut\">23:46:39</span> <span class=\"ln-ip\">10.0.0.22</span>  GET  /adherer      <span class=\"ln-ok\">200</span>\n<span class=\"ln-mut\">23:49:03</span> <span class=\"ln-ip\">10.0.0.31</span>  GET  /actualites   <span class=\"ln-ok\">200</span>\n<span class=\"ln-mut\">23:49:41</span> <span class=\"ln-ip\">203.0.113.87</span> GET /wp-admin     <span class=\"ln-ko\">404</span>\n<span class=\"ln-mut\">23:49:44</span> <span class=\"ln-ip\">203.0.113.87</span> GET /.env         <span class=\"ln-ko\">404</span>\n<span class=\"ln-mut\">23:49:47</span> <span class=\"ln-ip\">203.0.113.87</span> GET /backups/     <span class=\"ln-ko\">404</span>\n<span class=\"ln-mut\">23:49:52</span> <span class=\"ln-ip\">203.0.113.87</span> GET /admin        <span class=\"ln-ko\">404</span>\n<span class=\"ln-mut\">23:50:04</span> <span class=\"ln-ip\">203.0.113.87</span> POST /login      <span class=\"ln-warn\">200</span> <span class=\"ln-ko\">&lt;!-- étrange --&gt;</span>\n<span class=\"ln-mut\">23:51:18</span> <span class=\"ln-ip\">10.0.0.14</span>  GET  /             <span class=\"ln-ok\">200</span></pre>",
      "question": "Quelle est l'adresse IP de l'attaquant ?"
    },
    {
      "id": "network",
      "num": "VERROU 04",
      "cat": "Réseau",
      "titre": "Le signal régulier",
      "story": "La capture réseau montre un dialogue louche : le serveur compromis « téléphone » régulièrement à l'extérieur. On appelle ça un beacon.",
      "content": "<div class=\"t-head\"><span class=\"t-dot\"></span><span class=\"t-dot\"></span><span class=\"t-dot\"></span>&nbsp;capture.pcap (extrait)</div><pre><span class=\"ln-mut\">00:12:00.003</span> 10.0.0.14 → <span class=\"ln-warn\">x7f3.aube-red.example</span>  SYN  <span class=\"ln-ko\">port 4443</span>\n<span class=\"ln-mut\">00:13:00.004</span> 10.0.0.14 → <span class=\"ln-warn\">x7f3.aube-red.example</span>  SYN  <span class=\"ln-ko\">port 4443</span>\n<span class=\"ln-mut\">00:14:00.003</span> 10.0.0.14 → <span class=\"ln-warn\">x7f3.aube-red.example</span>  SYN  <span class=\"ln-ko\">port 4443</span>\n<span class=\"ln-mut\">00:15:00.004</span> 10.0.0.14 → <span class=\"ln-warn\">x7f3.aube-red.example</span>  SYN  <span class=\"ln-ko\">port 4443</span>\n<span class=\"ln-mut\">00:16:00.004</span> 10.0.0.14 → <span class=\"ln-warn\">x7f3.aube-red.example</span>  SYN  <span class=\"ln-ko\">port 4443</span></pre>",
      "question": "Sur quel port écoute le serveur de commande (C2) ?"
    },
    {
      "id": "reverse",
      "num": "VERROU 05",
      "cat": "Reverse",
      "titre": "Le script de l'ombre",
      "story": "Dans le dossier temporaire du serveur, un script minuscule tourne en boucle. Il n'affiche rien à l'écran — mais il connaît le prochain code.",
      "content": "<div class=\"t-head\"><span class=\"t-dot\"></span><span class=\"t-dot\"></span><span class=\"t-dot\"></span>&nbsp;shadow.js</div><pre>(function(){\n  var _0x = \"0K_EBUA\";\n  var out = _0x.split(\"\").reverse().join(\"\");\n  while(true){ /* boucle infinie : occupe le CPU */ }\n  console.log(out);\n})();</pre>",
      "question": "Que contient la variable « out » ?"
    },
    {
      "id": "stegano",
      "num": "VERROU 06",
      "cat": "Enquête",
      "titre": "Sous vos yeux",
      "story": "Dernier verrou. L'intrus a caché le code final « quelque part de évident » — tellement évident que personne ne regarde.",
      "content": "<div class=\"t-head\"><span class=\"t-dot\"></span><span class=\"t-dot\"></span><span class=\"t-dot\"></span>&nbsp;note_finale.txt</div><pre><span class=\"ln-mut\">« Le web a une mémoire : tout ce qui est servi</span>\n<span class=\"ln-mut\">  au navigateur lui a été donné par le serveur.</span>\n<span class=\"ln-mut\">  Le secret n'est jamais caché : il est ignoré. »</span></pre>",
      "question": "Quel est le code final (deux mots, un tiret) ?"
    }
  ];

  var ENIGMES = EMBARQUE;
  var API = "api/verrou.php";
  var API_SCORE = "api/score.php";
  var PENALTY_MIN = 2;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- réseau ---------- */
  function timeout(ms) {
    var ctrl = window.AbortController ? new AbortController() : null;
    return { signal: ctrl ? ctrl.signal : undefined, t: ctrl ? setTimeout(function () { ctrl.abort(); }, ms) : null };
  }

  function getJSON(url, opts, ms) {
    if (!window.fetch) return Promise.reject(new Error("fetch absent"));
    opts = opts || {};
    var to = timeout(ms || 3000);
    if (to.signal) opts.signal = to.signal;
    return fetch(url, opts)
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) { clearTimeout(to.t); return d; },
            function (e) { clearTimeout(to.t); throw e; });
  }

  /* Appel de l'API verrou. Résout {status, data} ; rejette seulement si le réseau manque
     (ou si le serveur répond 5xx / non-JSON : traité comme une coupure, la réponse est gardée). */
  function api(body, ms) {
    if (!window.fetch) return Promise.reject(new Error("fetch absent"));
    var to = timeout(ms || 5000);
    var opts = { method: body ? "POST" : "GET", credentials: "same-origin", cache: "no-store", signal: to.signal };
    if (body) {
      opts.headers = { "Content-Type": "application/json" };
      opts.body = JSON.stringify(body);
    }
    return fetch(API, opts).then(function (r) {
      return r.json().then(function (d) { return d; }, function () { return null; }).then(function (d) {
        clearTimeout(to.t);
        if (r.status >= 500 || d === null) throw new Error("serveur indisponible");
        return { status: r.status, data: d };
      });
    }, function (e) { clearTimeout(to.t); throw e; });
  }

  function valideEnigmes(d) {
    return Array.isArray(d) && d.length > 0 && d.every(function (x) {
      return x && typeof x.id === "string" && typeof x.titre === "string" && typeof x.question === "string";
    });
  }

  function charger() {
    return getJSON("data/enigmes.json", { cache: "no-cache" }, 3000)
      .then(function (d) { return valideEnigmes(d) ? d : EMBARQUE; })
      .catch(function () { return EMBARQUE; });
  }

  /* Tableau partagé : GET api/score.php. null = indisponible → tableau local, marqué « local ». */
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

  /* ---------- état (localStorage : miroir de la session serveur + file d'attente) ---------- */
  var KEY = "aube_jeu_v2";
  try { localStorage.removeItem("aube_jeu_v1"); } catch (e) { /* ancien format */ }
  var state = load();

  function vide() {
    return {
      started: null,        // horodatage client du début (affichage du chrono)
      frozen: null,         // ms écoulées figées par le serveur quand les 6 verrous sont ouverts
      solved: [],           // ids validés PAR LE SERVEUR
      hintsUsed: {},        // id → nombre d'indices débloqués (serveur)
      hintTexts: {},        // id → textes des indices débloqués
      expls: {},            // id → explication (reçue après résolution)
      totaux: {},           // id → nombre d'indices disponibles
      queue: [],            // [{id, reponse}] en attente de réseau
      rejets: {},           // id → la réponse gardée a été refusée au retour du réseau
      needStart: false,     // partie lancée hors ligne : démarrer la session au retour du réseau
      pendingFin: null,     // pseudo à inscrire au retour du réseau
      saved: false,         // score inscrit sur le serveur
      officialMs: null,     // score officiel renvoyé par le serveur
      board: []             // tableau local (repli)
    };
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (s && Array.isArray(s.solved)) {
        var base = vide();
        Object.keys(base).forEach(function (k) { if (s[k] === undefined) s[k] = base[k]; });
        return s;
      }
    } catch (e) { /* corrompu : repart de zéro */ }
    return vide();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  /* Recopie l'état de session renvoyé par le serveur (source de vérité). */
  function sync(s) {
    if (!s || !s.actif) return;
    state.solved = Array.isArray(s.resolus) ? s.resolus.slice() : [];
    state.hintsUsed = s.vus || {};
    state.totaux = s.totaux || state.totaux;
    var textes = s.textes || {};
    state.hintTexts = {};
    state.expls = {};
    Object.keys(textes).forEach(function (id) {
      if (Array.isArray(textes[id].hints)) state.hintTexts[id] = textes[id].hints;
      if (typeof textes[id].expl === "string") state.expls[id] = textes[id].expl;
    });
    if (typeof s.ecoule === "number") {
      state.started = Date.now() - s.ecoule * 1000;
      state.frozen = s.termine ? s.ecoule * 1000 : null;
    }
    state.saved = !!s.fini;
    state.needStart = false;
    state.queue = state.queue.filter(function (q) { return state.solved.indexOf(q.id) < 0; });
    save();
  }

  /* ---------- utilitaires ---------- */
  function norm(v) {
    return String(v || "")
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[\s'\"#;,_\-.]/g, "")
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
    if (state.frozen !== null) return state.frozen;
    if (!state.started) return 0;
    return Date.now() - state.started;
  }
  function scoreMs() { return state.officialMs !== null ? state.officialMs : elapsed() + penalty(); }
  function isSolved(id) { return state.solved.indexOf(id) >= 0; }
  function inQueue(id) { return state.queue.some(function (q) { return q.id === id; }); }
  function byId(id) { return ENIGMES.filter(function (x) { return x.id === id; })[0]; }
  function scrollTo(node, block) { node.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: block || "start" }); }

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

  /* Message sous le formulaire de score (créé à la volée, dans #g-win). */
  var saveMsg = document.createElement("p");
  saveMsg.className = "muted";
  saveMsg.setAttribute("aria-live", "polite");
  saveMsg.hidden = true;
  el.board.parentNode.insertBefore(saveMsg, el.board);
  function setSaveMsg(t) { saveMsg.textContent = t || ""; saveMsg.hidden = !t; }

  var current = null;
  var busy = false;

  function feedback(cls, text) {
    el.feedback.className = "feedback" + (cls ? " " + cls : "");
    el.feedback.textContent = text || "";
  }

  /* ---------- rendu ---------- */
  function renderVerrous() {
    el.verrous.innerHTML = "";
    ENIGMES.forEach(function (e) {
      var ok = isSolved(e.id);
      var wait = !ok && inQueue(e.id);
      var b = document.createElement("button");
      b.className = "verrou" + (ok ? " open" : "");
      b.type = "button";
      b.innerHTML = '<div class="v-num">' + e.num + (ok ? " · OUVERT" : "") + '</div>' +
        '<div class="v-title">' + e.titre + '</div>' +
        '<div class="v-cat">' + e.cat + '</div>' +
        '<div class="v-state">' + (ok ? "✔ résolu" : wait ? "📡 réponse en attente de réseau" : "🔒 cliquer pour ouvrir") + '</div>';
      b.addEventListener("click", function () { openEnigma(e.id); });
      el.verrous.appendChild(b);
    });
    el.open.textContent = state.solved.length;
    el.total.textContent = ENIGMES.length;
    el.hintsN.textContent = totalHints();
  }

  function lockPanel(locked) {
    el.answer.disabled = locked;
    el.submit.disabled = locked;
  }

  function openEnigma(id) {
    var e = byId(id);
    if (!e) return;
    current = e;
    var ok = isSolved(e.id);
    el.panel.hidden = false;
    el.title.innerHTML = '<span class="cat">' + e.num + ' · ' + e.cat + '</span>' + e.titre;
    el.story.textContent = e.story;
    el.content.innerHTML = e.content;
    el.question.textContent = e.question;
    el.answer.value = "";
    lockPanel(ok);
    feedback("", "");
    el.expl.hidden = true;
    renderHints(e);
    if (ok) {
      feedback("ok", "✔ Verrou déjà ouvert.");
      showExpl(e.id);
    } else if (inQueue(e.id)) {
      var q = state.queue.filter(function (x) { return x.id === e.id; })[0];
      el.answer.value = q.reponse;
      feedback("", "📡 Connexion requise pour valider. Votre réponse est gardée et partira au retour du réseau.");
    } else if (state.rejets[e.id]) {
      feedback("ko", "✘ La réponse envoyée au retour du réseau n'était pas la bonne.");
      delete state.rejets[e.id];
      save();
    }
    scrollTo(el.panel);
    if (!ok) el.answer.focus();
  }

  function showExpl(id) {
    if (state.expls[id]) {
      el.expl.hidden = false;
      el.expl.textContent = state.expls[id];
    }
  }

  function renderHints(e) {
    el.hints.innerHTML = "";
    var used = state.hintsUsed[e.id] || 0;
    var texts = state.hintTexts[e.id] || [];
    for (var i = 0; i < used && i < texts.length; i++) {
      var d = document.createElement("div");
      d.className = "hint";
      d.textContent = "Indice " + (i + 1) + " : " + texts[i];
      el.hints.appendChild(d);
    }
    var total = state.totaux[e.id];
    if (isSolved(e.id) || (typeof total === "number" && used >= total)) {
      el.hint.disabled = true;
      el.hint.textContent = "Indice";
    } else {
      el.hint.disabled = false;
      el.hint.textContent = typeof total === "number"
        ? "Indice (" + used + "/" + total + ", +2 min)"
        : "Indice (+2 min)";
    }
  }

  /* ---------- actions ---------- */
  function onSolved(id, expl, termine, silencieux) {
    if (!isSolved(id)) state.solved.push(id);
    if (typeof expl === "string") state.expls[id] = expl;
    state.queue = state.queue.filter(function (q) { return q.id !== id; });
    delete state.rejets[id];
    save();
    if (current && current.id === id) {
      feedback("ok", silencieux ? "✔ Réponse validée au retour du réseau — verrou ouvert !" : "✔ Exact — verrou ouvert !");
      showExpl(id);
      lockPanel(true);
      el.hint.disabled = true;
    }
    renderVerrous();
    if (termine || state.solved.length === ENIGMES.length) {
      // Le serveur a figé le chrono : on récupère le temps officiel avant d'afficher la victoire.
      api(null, 3000).then(function (r) { if (r.status === 200) sync(r.data); }, function () {})
        .then(finish);
    }
  }

  function enAttente(id, reponse) {
    state.queue = state.queue.filter(function (q) { return q.id !== id; });
    state.queue.push({ id: id, reponse: reponse });
    save();
    if (current && current.id === id) {
      feedback("", "📡 Connexion requise pour valider. Votre réponse est gardée et partira au retour du réseau.");
    }
    renderVerrous();
  }

  function check() {
    if (!current || isSolved(current.id) || busy) return;
    var id = current.id;
    var reponse = el.answer.value;
    if (norm(reponse) === "") {
      feedback("ko", "Saisissez une réponse.");
      return;
    }
    busy = true;
    el.submit.disabled = true;
    feedback("", "Vérification…");
    var envoi = state.needStart ? demarrerSession() : Promise.resolve();
    envoi.then(function () {
      return api({ action: "check", id: id, reponse: reponse });
    }).then(function (r) {
      busy = false;
      el.submit.disabled = false;
      if (r.status === 200 && r.data.ok) {
        onSolved(id, r.data.expl, r.data.termine, false);
      } else if (r.status === 200) {
        if (current && current.id === id) {
          feedback("ko", "✘ Ce n'est pas ça. Reprenez les indices… ou décomposez le problème.");
          el.answer.select();
        }
      } else if (r.status === 429) {
        feedback("ko", "⏳ Trop de tentatives d'affilée. Réessayez dans " + (r.data.attente || 60) + " s.");
      } else {
        feedback("ko", "✘ " + (r.data.error || "Réponse refusée par le serveur."));
      }
    }, function () {
      busy = false;
      el.submit.disabled = false;
      enAttente(id, reponse);
    });
  }

  function useHint() {
    if (!current || busy) return;
    var e = current;
    var used = state.hintsUsed[e.id] || 0;
    busy = true;
    el.hint.disabled = true;
    var envoi = state.needStart ? demarrerSession() : Promise.resolve();
    envoi.then(function () {
      return api({ action: "indice", id: e.id, n: used + 1 });
    }).then(function (r) {
      busy = false;
      if (r.status === 200 && r.data.ok) {
        state.hintsUsed[e.id] = r.data.n;
        if (!state.hintTexts[e.id]) state.hintTexts[e.id] = [];
        state.hintTexts[e.id][r.data.n - 1] = r.data.texte;
        state.totaux[e.id] = r.data.total;
        save();
      } else if (current === e) {
        feedback("ko", "✘ " + ((r.data && r.data.error) || "Indice indisponible."));
      }
      if (current === e) renderHints(e);
      el.hintsN.textContent = totalHints();
    }, function () {
      busy = false;
      if (current === e) {
        renderHints(e);
        feedback("", "📡 Connexion requise pour obtenir un indice.");
      }
    });
  }

  /* Nouvelle session serveur (le chrono serveur part maintenant). */
  function demarrerSession() {
    return api({ action: "start" }).then(function (r) {
      if (r.status === 200) {
        var garde = state.queue.slice();
        sync(r.data);
        state.queue = garde;
        save();
      }
    });
  }

  function start() {
    if (!state.started) {
      state.started = Date.now();
      state.needStart = true;
      save();
      demarrerSession().then(renderVerrous, function () { /* hors ligne : démarrera au retour du réseau */ });
    }
    openEnigma(ENIGMES[0].id);
    el.start.textContent = "▶ Mission en cours…";
  }

  function finish() {
    el.panel.hidden = true;
    el.win.hidden = false;
    var officiel = state.frozen !== null;
    el.winStats.textContent = "Temps : " + fmt(elapsed()) +
      (totalHints() > 0 ? " + " + totalHints() * PENALTY_MIN + " min de pénalité (indices)" : "") +
      " · score final : " + fmt(scoreMs()) + (officiel ? " (mesuré par le serveur)" : " (estimation)");
    var msg = document.getElementById("g-win-msg");
    if (msg) msg.textContent = "Les six verrous sont tombés en " + fmt(scoreMs()) +
      ". L'intrus a laissé un mot : « la prochaine fois, changez le mot de passe de l'admin. »";
    if (state.saved) {
      el.saveBtn.disabled = true;
      el.saveBtn.textContent = "✔ Enregistré";
    } else if (state.pendingFin) {
      setSaveMsg("📡 Connexion requise pour inscrire le score : il partira au retour du réseau.");
    }
    renderBoard();
    refreshShared();
    scrollTo(el.win);
  }

  function renderBoard() {
    var local = !shared;
    var rows = (local ? (state.board || []) : shared).slice(0, 5);
    if (!rows.length) {
      el.board.innerHTML = '<p class="muted" style="text-align:center">Aucun score enregistré — soyez la première légende.</p>';
      return;
    }
    var html = local ? '<p class="muted" style="text-align:center">Tableau local (hors ligne, non classé)</p>' : "";
    html += "<table><tr><th>#</th><th>Pseudo</th><th>Score</th></tr>";
    rows.forEach(function (r, i) {
      html += "<tr><td>" + (i + 1) + "</td><td>" + escapeHtml(r.pseudo) + (local ? " <small>· local</small>" : "") +
        "</td><td>" + fmt(r.time) + "</td></tr>";
    });
    html += "</table>";
    el.board.innerHTML = html;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function ajouterLocal(p) {
    if (!state.board) state.board = [];
    state.board = state.board.filter(function (r) { return r.pseudo !== p; });
    state.board.push({ pseudo: p, time: scoreMs(), date: Date.now() });
    state.board.sort(function (a, b) { return a.time - b.time; });
    state.board = state.board.slice(0, 5);
    save();
  }

  /* Inscription du score : le SERVEUR calcule le temps (action « fin »). */
  function envoyerFin(p) {
    return api({ action: "fin", pseudo: p }).then(function (r) {
      if (r.status === 201 && r.data.ok) {
        state.saved = true;
        state.pendingFin = null;
        state.officialMs = r.data.time;
        ajouterLocal(p);
        shared = lignesValides(r.data.scores) || shared;
        el.saveBtn.disabled = true;
        el.saveBtn.textContent = "✔ Enregistré";
        setSaveMsg(r.data.meilleur
          ? "Score officiel : " + fmt(r.data.time) + (r.data.rang ? " · rang " + r.data.rang : "") + "."
          : "Votre meilleur temps sous ce pseudo reste au tableau (" + fmt(r.data.time) + " ne le bat pas).");
        refreshShared();
      } else if (r.status === 409 && /déjà/.test(r.data.error || "")) {
        state.saved = true;
        state.pendingFin = null;
        el.saveBtn.disabled = true;
        el.saveBtn.textContent = "✔ Enregistré";
        setSaveMsg(r.data.error);
      } else {
        state.pendingFin = null;
        el.saveBtn.disabled = false;
        setSaveMsg("✘ " + (r.data.error || "Inscription refusée."));
      }
      save();
      renderBoard();
    });
  }

  function saveScore() {
    if (state.saved || busy) return;
    var p = (el.pseudo.value || "").trim() || "anonyme";
    el.saveBtn.disabled = true;
    busy = true;
    envoyerFin(p).then(function () { busy = false; }, function () {
      busy = false;
      state.pendingFin = p;
      ajouterLocal(p);
      el.saveBtn.textContent = "✔ Gardé (hors ligne)";
      setSaveMsg("📡 Connexion requise pour inscrire le score : il partira au retour du réseau.");
      renderBoard();
    });
  }

  /* ---------- file d'attente : renvoi au retour du réseau ---------- */
  var flushing = false;
  function flushQueue() {
    if (flushing || (!state.queue.length && !state.pendingFin && !state.needStart)) return;
    if (!state.started) return;
    flushing = true;
    var p = state.needStart ? demarrerSession() : Promise.resolve();
    function suivant() {
      if (!state.queue.length) return null;
      var q = state.queue[0];
      return api({ action: "check", id: q.id, reponse: q.reponse }).then(function (r) {
        if (r.status === 200 && r.data.ok) {
          onSolved(q.id, r.data.expl, r.data.termine, true);
        } else if (r.status === 429) {
          throw new Error("limite");           // on réessaiera plus tard
        } else {
          state.queue.shift();
          state.rejets[q.id] = true;
          save();
          renderVerrous();
          if (current && current.id === q.id) {
            feedback("ko", "✘ La réponse envoyée au retour du réseau n'était pas la bonne.");
            delete state.rejets[q.id];
            save();
          }
        }
        return suivant();
      });
    }
    p.then(suivant).then(function () {
      if (state.pendingFin && !state.saved && state.solved.length === ENIGMES.length) return envoyerFin(state.pendingFin);
    }).then(function () { flushing = false; }, function () { flushing = false; });
  }
  window.addEventListener("online", flushQueue);
  setInterval(function () { if (state.queue.length || state.pendingFin || state.needStart) flushQueue(); }, 20000);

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
      var board = state.board;
      try { localStorage.removeItem(KEY); } catch (e) {}
      state = vide();
      state.board = board;                       // le tableau local survit, comme avant
      save();
      api({ action: "reset" }).catch(function () {});
      current = null;
      renderVerrous();
      el.panel.hidden = true;
      el.win.hidden = true;
      el.chrono.textContent = "00:00";
      el.start.textContent = "▶ Lancer la mission";
      el.saveBtn.disabled = false;
      el.saveBtn.textContent = "Inscrire au tableau";
      setSaveMsg("");
    }
  });

  if (state.started) el.start.textContent = "▶ Mission en cours…";
  Promise.all([
    charger(),
    api(null, 3000).then(function (r) { return r.status === 200 ? r.data : null; }, function () { return null; })
  ]).then(function (res) {
    ENIGMES = res[0];
    var s = res[1];
    if (s && s.actif) {
      sync(s);
    } else if (s && !s.actif && state.started && !state.needStart && !state.queue.length) {
      // Session serveur expirée : la progression locale n'est plus garantie par le serveur.
      var board = state.board;
      state = vide();
      state.board = board;
      save();
      el.start.textContent = "▶ Lancer la mission";
    } else if (s && s.totaux) {
      state.totaux = s.totaux;
    }
    renderVerrous();
    if (state.started && state.solved.length === ENIGMES.length) finish();
    flushQueue();
  });
})();
