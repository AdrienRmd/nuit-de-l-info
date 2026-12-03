/* Compte à rebours — Nuit de l'Info 2026.
   Avant 16h39 : compte à rebours vers le lancement.
   Pendant la nuit (16h39 → 08h01) : compte à rebours vers le FIGEAGE,
   parce que c'est LE chiffre utile quand on code. */
(function () {
  "use strict";
  var DEBUT = new Date("2026-12-03T16:39:00+01:00").getTime();
  var FIN = new Date("2026-12-04T08:01:00+01:00").getTime();

  var el = {
    j: document.getElementById("cd-j"),
    h: document.getElementById("cd-h"),
    m: document.getElementById("cd-m"),
    s: document.getElementById("cd-s"),
    box: document.getElementById("countdown"),
    status: document.getElementById("topbar-status")
  };

  function pad(n) { return n < 10 ? "0" + n : String(n); }

  function cell(label) {
    return '<div class="cd-cell"><div class="cd-label">' + label + "</div></div>";
  }

  function afficheRestant(d) {
    var j = Math.floor(d / 86400000);
    var h = Math.floor(d % 86400000 / 3600000);
    var m = Math.floor(d % 3600000 / 60000);
    var s = Math.floor(d % 60000 / 1000);
    if (el.j) el.j.textContent = pad(j);
    if (el.h) el.h.textContent = pad(h);
    if (el.m) el.m.textContent = pad(m);
    if (el.s) el.s.textContent = pad(s);
  }

  function basculeLabels(nuit) {
    // pendant la nuit, le compte à rebours sert à savoir combien il reste avant le figeage
    var labels = document.querySelectorAll(".cd-label");
    var textes = nuit ? ["h", "min", "s", "s"] : ["jours", "heures", "minutes", "secondes"];
    labels.forEach(function (l, i) { if (textes[i]) l.textContent = textes[i]; });
    if (nuit && el.j && el.j.parentElement) {
      // moins d'une journée : la cellule « jours » devient un libellé « avant le figeage »
      el.j.textContent = "00";
    }
  }

  function render() {
    var now = Date.now();
    if (now < DEBUT) {
      afficheRestant(DEBUT - now);
      if (el.status) el.status.textContent = "Le sujet arrive à 16h39";
    } else if (now < FIN) {
      basculeLabels(true);
      afficheRestant(FIN - now);
      if (el.status) el.status.innerHTML = "<strong>" + Math.floor((FIN - now) / 60000) + " min</strong> avant le figeage (08h01)";
    } else {
      if (el.box) {
        el.box.innerHTML = '<div class="cd-cell" style="min-width:100%"><div class="cd-num cd-live">Rendu figé</div><div class="cd-label"> dépôt remis · résultats sous une semaine</div></div>';
      }
      if (el.status) el.status.textContent = "Rendu figé, place aux jurys";
    }
  }

  render();
  setInterval(render, 1000);
})();
