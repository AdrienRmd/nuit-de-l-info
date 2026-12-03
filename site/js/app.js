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
})();
