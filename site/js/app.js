/* AUBE · couches d'interaction Apple (skill apple-design)
   - révélations en entrée (stagger, springs, interruptibles par reduced-motion)
   - pouls discret du compte à rebours au changement de seconde
   Zéro dépendance. */
(function () {
  "use strict";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- révélations ---------- */
  // signale au CSS que le moteur tourne : désarme le filet de sécurité .reveal (style.css)
  document.documentElement.classList.add("js", "reveal-ok");
  var els = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  function clearDelay(e) { setTimeout(function () { e.style.transitionDelay = ""; }, 700); }
  function show(e) { e.classList.add("in"); clearDelay(e); }

  if (reduced || !("IntersectionObserver" in window)) {
    els.forEach(function (e) { e.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { io.unobserve(en.target); show(en.target); }
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -6% 0px" });
    els.forEach(function (e, i) {
      e.style.transitionDelay = (Math.min(i, 7) * 45) + "ms";
      io.observe(e);
    });
  }

  /* ---------- pouls du compte à rebours ---------- */
  var sec = document.getElementById("cd-s");
  if (sec && !reduced) {
    var prev = null;
    setInterval(function () {
      var v = sec.textContent;
      if (prev !== null && v !== prev) {
        var cell = sec.closest(".cd-cell");
        if (cell) {
          cell.classList.add("tick");
          setTimeout(function () { cell.classList.remove("tick"); }, 210);
        }
      }
      prev = v;
    }, 250);
  }

  /* ---------- contenu équipe depuis data/equipe.json ----------
     Remplit [data-equipe-nom], [data-equipe-membres] (monogramme + prénom + ligne),
     [data-equipe-journal] et [data-equipe-contact]. Repli silencieux : la page garde
     ses placeholders si le fichier est vide ou absent. */
  (function () {
    var nom = document.querySelector("[data-equipe-nom]");
    var zoneMembres = document.querySelector("[data-equipe-membres]");
    var zoneJournal = document.querySelector("[data-equipe-journal]");
    var contact = document.querySelector("[data-equipe-contact]");
    if (!nom && !zoneMembres && !zoneJournal && !contact) return;
    fetch("data/equipe.json").then(function (r) { return r.ok ? r.json() : null; }).then(function (eq) {
      if (!eq) return;
      function echappe(s) {
        return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
          return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
        });
      }
      document.querySelectorAll("[data-equipe-nom]").forEach(function (e) {
        if (eq.nom) e.textContent = eq.nom; else e.hidden = true;
      });
      if (contact) { if (eq.contact) contact.textContent = eq.contact; else contact.closest("p, div").hidden = true; }
      var zoneM = document.querySelector("[data-equipe-membres]");
      if (zoneM && !(eq.membres && eq.membres.some(function (m) { return m.prenom; }))) zoneM.hidden = true;
      if (eq.membres && eq.membres.length && zoneMembres) {
        zoneMembres.innerHTML = eq.membres.filter(function (m) { return m.prenom; }).map(function (m) {
          var initiales = m.prenom.split(/\s+/).map(function (x) { return x.charAt(0).toUpperCase(); }).slice(0, 2).join("");
          return '<div class="card member reveal in"><div class="avatar-mono">' + echappe(initiales) + "</div><h3>" + echappe(m.prenom) + "</h3>" +
            (m.ligne ? '<p class="muted">' + echappe(m.ligne) + "</p>" : "") + "</div>";
        }).join("");
      }
      if (eq.journal && eq.journal.length && zoneJournal) {
        zoneJournal.innerHTML = eq.journal.filter(function (j) { return j.heure && j.texte; }).map(function (j) {
          return '<div class="journal-ligne reveal in"><span class="journal-heure mono">' + echappe(j.heure) + '</span><span>' + echappe(j.texte) + "</span></div>";
        }).join("");
      }
    }).catch(function () { /* repli : placeholders conservés */ });
  })();
})();
