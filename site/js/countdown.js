/* Compte à rebours vers le lancement de la Nuit de l'Info 2026
   (3 décembre 2026, 16h39 heure de Paris) — bascule en mode « nuit lancée ». */
(function () {
  "use strict";
  var TARGET = new Date("2026-12-03T16:39:00+01:00").getTime();
  var END = new Date("2026-12-04T08:01:00+01:00").getTime();

  var el = {
    j: document.getElementById("cd-j"),
    h: document.getElementById("cd-h"),
    m: document.getElementById("cd-m"),
    s: document.getElementById("cd-s"),
    box: document.getElementById("countdown"),
    status: document.getElementById("topbar-status")
  };

  function pad(n) { return n < 10 ? "0" + n : String(n); }

  function render() {
    var now = Date.now();
    if (now < TARGET) {
      var d = TARGET - now;
      var j = Math.floor(d / 86400000);
      var h = Math.floor(d % 86400000 / 3600000);
      var m = Math.floor(d % 3600000 / 60000);
      var s = Math.floor(d % 60000 / 1000);
      if (el.j) el.j.textContent = pad(j);
      if (el.h) el.h.textContent = pad(h);
      if (el.m) el.m.textContent = pad(m);
      if (el.s) el.s.textContent = pad(s);
    } else if (now < END) {
      if (el.box) {
        el.box.innerHTML = '<div class="cd-cell" style="min-width:100%"><div class="cd-num cd-live">🌙 LA NUIT EST LANCÉE</div><div class="cd-label">développement en cours — fin 04/12 à 08h01</div></div>';
      }
      if (el.status) el.status.innerHTML = "<strong>Nuit en cours</strong> — développement jusqu'à vendredi 08h01";
    } else {
      if (el.box) {
        el.box.innerHTML = '<div class="cd-cell" style="min-width:100%"><div class="cd-num cd-live">☀️ FIGEAGE</div><div class="cd-label">rendus figés — place aux jurys</div></div>';
      }
      if (el.status) el.status.innerHTML = "<strong>Nuit terminée</strong> — rendus figés, résultats sous une semaine";
    }
  }

  render();
  setInterval(render, 1000);
})();
