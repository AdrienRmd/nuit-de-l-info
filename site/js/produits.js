/* Moteur caméléon — page produit qui se métamorphose selon l'article.
   Défi Decathlon Digital « Smart description » · Nuit de l'Info 2026.
   Signaux analysés : bénéfices, fonctionnalités, niveau de pratique, poids,
   variantes, sports. Deux peaux : chaleureuse (produit simple) / technique. */
(function () {
  "use strict";

  /* Données : data/produits.json (fetch) ; REPLI = tableau PRODUITS embarqué
     par js/produits-data.js (file://, réseau coupé…). */
  var EMBARQUE = typeof window.PRODUITS !== "undefined" ? window.PRODUITS : [];
  var PRODUITS = EMBARQUE;

  function charger() {
    if (!window.fetch) return Promise.resolve(EMBARQUE);
    var ctrl = window.AbortController ? new AbortController() : null;
    var t = ctrl ? setTimeout(function () { ctrl.abort(); }, 3000) : null;
    return fetch("data/produits.json", ctrl ? { signal: ctrl.signal, cache: "no-cache" } : { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        var ok = Array.isArray(d) && ["chaussettes", "velo"].every(function (id) {
          return d.some(function (x) { return x && x.id === id; });
        });
        return ok ? d : EMBARQUE;
      })
      .catch(function () { return EMBARQUE; })
      .then(function (d) { if (t) clearTimeout(t); return d; });
  }

  var root = document.getElementById("produit-root");
  var signalsBox = document.getElementById("signals");
  var sw = { chaussettes: document.getElementById("sw-chaussettes"), velo: document.getElementById("sw-velo") };
  var courant = null;
  var minuteur = null;
  var SCORE_MAX = 20, SEUIL_TECH = 12;   // chaussettes ≈ 6,3 · vélo = 20 (plafonné)
  var reduit = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- analyse des signaux ---------- */
  function analyse(p) {
    // description et designedFor sont souvent identiques : ne compter le texte qu'une fois
    var texte = p.description === p.designedFor ? (p.description || "") : (p.description || "") + " " + (p.designedFor || "");
    var s = {
      benefices: (p.benefices || []).length,
      fonctionnalites: (p.fonctionnalites || []).length,
      niveau: (p.niveau || []).join(" / "),
      poids: p.poids,
      variantes: p.nbVariantes,
      sports: (p.sports || []).length,
      mots: texte.split(/\s+/).filter(Boolean).length
    };
    // les sports listés restent affichés mais ne pèsent plus : beaucoup de sports = produit polyvalent, pas expert
    var score = s.benefices * 2 + s.fonctionnalites * 2 + s.mots / 40;
    if (/confirmé|expert|avancé/i.test(s.niveau)) score += 3;
    if (/débutant|occasionnel/i.test(s.niveau)) score -= 2;
    if (parseFloat(String(s.poids).replace(",", ".")) > 5) score += 2;
    score = Math.max(0, Math.min(SCORE_MAX, score));
    s.score = Math.round(score * 10) / 10;
    s.peau = score >= SEUIL_TECH ? "technique" : "chaleureuse";
    return s;
  }


  /* Nettoyage léger des libellés Decathlon bruts (casse, MAJUSCULES, virgules collées) */
  function propre(s) {
    if (typeof s !== "string") return s;
    s = s.replace(/\s+,/g, ",").replace(/,\s*$/, "");
    s = s.replace(/\bDEBUTANT\b/gi, "débutant").replace(/\bCONFIRME\b/gi, "confirmé");
    s = s.replace(/\brs (\d+)\b/gi, function (m, d) { return "RS " + d; });
    if (s === s.toUpperCase() && s.length > 3) s = s.toLowerCase();
    return s.trim();
  }

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function etoiles(note) {
    var pleine = Math.round(note);
    var out = "";
    for (var i = 1; i <= 5; i++) out += i <= pleine ? "★" : "☆";
    return out + " " + note.toString().replace(".", ",");
  }
  function img(url, alt) {
    return '<img src="' + esc(url) + '" alt="' + esc(alt) + '" loading="lazy" width="640" height="640" style="border-radius:14px;background:var(--card);border:1px solid var(--border)">';
  }

  /* ---------- peau CHALEUREUSE (produit simple) ---------- */
  function rendChaleureuse(p, s) {
    var couleurs = p.couleurs.map(function (c) {
      return '<span class="c-dot" style="background:' + esc(c.hex || "#888") + '" title="' + esc(c.label) + '"></span>';
    }).join("");
    var benefices = p.benefices.map(function (b) {
      return '<div class="c-benefice"><div class="c-benef-ic">✔</div><div><b>' + esc(b.label) + '</b><br><span class="muted">' + esc(b.valeur) + '</span></div></div>';
    }).join("");
    var entretien = p.entretien.map(function (e) { return "<li>🧺 " + esc(e) + "</li>"; }).join("");
    var sports = p.sports.map(function (x) { return '<span class="tag">· ' + esc(x) + "</span>"; }).join("");
    return (
      '<article class="prod skin-simple">' +
      '<div class="prod-hero">' +
        '<div class="prod-media">' + img(p.images[0], p.label) +
          '<div class="c-chips">' + sports + "</div></div>" +
        '<div class="prod-info">' +
          '<div class="c-brand">' + esc(p.marque) + " · " + esc(p.categorie || "") + "</div>" +
          "<h1>" + esc(propre(p.label)) + "</h1>" +
          '<div class="c-avis">' + etoiles(p.note) + ' — <b>' + p.avis.toLocaleString("fr-FR") + " avis</b> de sportifs contents</div>" +
          '<p class="c-catch">' + esc(p.catchline) + "</p>" +
          '<div class="c-qui"><span class="c-benef-ic"></span><div><b>Pensées pour…</b><br><span class="muted">' + esc(p.designedFor) + "</span></div></div>" +
          '<div class="c-couleurs"><b>Ta couleur :</b> ' + couleurs + "</div>" +
          '<div class="prod-cta"><a class="btn btn-primary" href="' + esc(p.url) + '" target="_blank" rel="noopener">Voir chez Decathlon →</a>' +
          '</div>' +
        "</div>" +
      "</div>" +
      '<section class="prod-suite">' +
        "<h2>Ce qu'on aime tout de suite</h2>" +
        '<div class="c-benefices">' + benefices + "</div>" +
        "<h2>La matière, simplement</h2>" +
        '<p class="mono" style="background:var(--bg-deep);border:1px solid var(--border);border-radius:10px;padding:12px 16px">' + esc(p.composition) + "</p>" +
        "<h2>Pour qu'elles durent</h2>" +
        "<ul>" + entretien + "</ul>" +
        (p.tests ? '<p class="muted">' + esc(p.tests) + "</p>" : "") +
      "</section></article>"
    );
  }

  /* ---------- peau TECHNIQUE (produit expert) ---------- */
  function rendTechnique(p, s) {
    var specRows = p.benefices.map(function (b) {
      return "<tr><th>" + esc(b.label) + "</th><td>" + esc(b.valeur) + "</td></tr>";
    }).join("");
    var fonctions = p.fonctionnalites.map(function (f) {
      return '<div class="t-fonction"><h3>▸ ' + esc(f.titre) + "</h3><p>" + esc(f.valeur) + "</p></div>";
    }).join("");
    var couleurs = p.couleurs.map(function (c) {
      return '<span class="c-dot" style="background:' + esc(c.hex || "#888") + '" title="' + esc(c.label) + '"></span>';
    }).join("");
    return (
      '<article class="prod skin-tech">' +
      '<div class="prod-hero">' +
        '<div class="prod-media">' + img(p.images[0], p.label) +
          '<div class="t-badges"><span class="t-badge">🔧 ' + esc(p.niveau[0] || "") + "</span>" +
          (p.poids ? '<span class="t-badge">⚖ ' + esc(p.poids) + "</span>" : "") + "</div></div>" +
        '<div class="prod-info">' +
          '<div class="t-brand">' + esc(p.marque) + " — " + esc(p.categorie || "") + "</div>" +
          "<h1>" + esc(propre(p.label)) + "</h1>" +
          '<div class="t-avis">' + etoiles(p.note) + " · " + p.avis.toLocaleString("fr-FR") + " retours terrain</div>" +
          '<p class="t-catch">' + esc(p.catchline) + "</p>" +
          '<table class="t-specs"><caption>Fiche technique</caption>' + specRows + "</table>" +
          '<div class="c-couleurs"><b>Coloris :</b> ' + couleurs + "</div>" +
          '<div class="prod-cta"><a class="btn btn-primary" href="' + esc(p.url) + '" target="_blank" rel="noopener">Fiche constructeur →</a>' +
          '<span class="muted" style="font-size:.85rem">' + esc(p.composition) + "</span></div>" +
        "</div>" +
      "</div>" +
      '<section class="prod-suite">' +
        "<h2>Conception détaillée</h2>" + fonctions +
        "<h2>Labo & terrain</h2>" +
        '<div class="terminal"><div class="t-head"><span class="t-dot"></span><span class="t-dot"></span><span class="t-dot"></span>&nbsp;validation.lab</div><pre>' + esc(p.tests) + "</pre></div>" +
        (p.maintenance ? "<h2>Entretien & garantie</h2><p>" + esc(p.maintenance) + "</p>" : "") +
        '<table class="t-specs"><caption>Données constructeur</caption>' +
        "<tr><th>Poids</th><td>" + esc(p.poids) + "</td></tr>" +
        "<tr><th>Variantes</th><td>" + p.nbVariantes + " modèle(s)</td></tr>" +
        "<tr><th>Univers</th><td>" + esc(p.sports.join(" · ")) + "</td></tr>" +
        "<tr><th>Composition</th><td>" + esc(p.composition) + "</td></tr></table>" +
      "</section></article>"
    );
  }

  /* ---------- rendu ---------- */
  function affiche(id) {
    var p = PRODUITS.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    courant = id;
    var s = analyse(p);
    var html = s.peau === "technique" ? rendTechnique(p, s) : rendChaleureuse(p, s);
    var classe = "wrap prod-root skin-" + (s.peau === "technique" ? "tech" : "simple");
    function pose() {
      root.className = classe;
      root.innerHTML = html;
    }
    // premier rendu : synchrone, sans défilement ni page vide (pas de CLS) ;
    // mouvement réduit : bascule instantanée ; sinon la surface se matérialise (blur + scale, skill §12)
    var dejaRendu = root.classList.contains("prod-root");
    if (minuteur) { clearTimeout(minuteur); minuteur = null; }   // interruptible : le dernier clic gagne
    if (!dejaRendu || reduit) {
      pose();
    } else {
      root.classList.add("morphing");
      minuteur = setTimeout(function () { minuteur = null; pose(); }, 300);
    }
    // boutons
    Object.keys(sw).forEach(function (k) {
      var actif = k === id;
      sw[k].className = "btn sw-produit " + (actif ? "btn-primary" : "btn-ghost");
    });
    // panneau signaux
    var verdict = '<div class="card"><h3><span class="cat">Analyse automatique</span>Peau choisie : <b style="color:' +
      (s.peau === "technique" ? "var(--accent)" : "var(--warn)") + '">' + s.peau + "</b></h3>" +
      '<table class="t-specs"><caption>Signaux détectés dans les données</caption>' +
      "<tr><th>Bénéfices structurés</th><td>" + s.benefices + "</td></tr>" +
      "<tr><th>Sections fonctionnalités</th><td>" + s.fonctionnalites + "</td></tr>" +
      "<tr><th>Niveau de pratique</th><td>" + esc(s.niveau || "—") + "</td></tr>" +
      "<tr><th>Poids communication</th><td>" + esc(s.poids) + "</td></tr>" +
      "<tr><th>Variantes modèles</th><td>" + s.variantes + "</td></tr>" +
      "<tr><th>Sports listés</th><td>" + s.sports + "</td></tr>" +
      "<tr><th>Score complexité</th><td>" + s.score + " / 20</td></tr></table>" +
      '<p class="muted">Le même moteur, deux templates opposés : discours, structure et fonctions suivent le produit — jamais l\'inverse.</p></div>' +
      '' +
      '<p class="muted">Données enrichissables librement (fichiers JSON du défi) — le moteur absorbe tout produit intermédiaire.</p></div>';
    signalsBox.innerHTML = verdict;
  }

  /* ---------- init ---------- */
  sw.chaussettes.addEventListener("click", function () { affiche("chaussettes"); });
  sw.velo.addEventListener("click", function () { affiche("velo"); });
  // vignettes produits dans les boutons de bascule (données Decathlon)
  PRODUITS.forEach(function (prod) {
    var vignette = document.getElementById("img-" + prod.id);
    if (vignette && prod.images && prod.images[0]) { vignette.src = prod.images[0]; vignette.alt = prod.label; }
  });
  // premier rendu synchrone avec les données embarquées (pas de CLS, comme avant) ;
  // on ne re-rend que si data/produits.json diffère réellement.
  affiche("chaussettes");
  charger().then(function (d) {
    if (d === PRODUITS || JSON.stringify(d) === JSON.stringify(PRODUITS)) return;
    PRODUITS = d;
    affiche(courant || "chaussettes");
  });
})();
