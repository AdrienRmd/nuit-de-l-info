/* Moteur de quiz — AUBE / Nuit de l'Info 2026.
   Contenu démo « culture cyber & causes » : à remplacer par la cause du
   partenaire dès la révélation du sujet (le moteur ne change pas). */
(function () {
  "use strict";

  var QUESTIONS = [
    {
      q: "Chaque année, le sujet national de la Nuit de l'Info est porté par…",
      opts: [
        "Une grande entreprise technologique",
        "Une structure associative ou une fondation à but non lucratif",
        "Le ministère de l'Enseignement supérieur"
      ],
      a: 1,
      expl: "Depuis 2007, le sujet est une vraie problématique d'association ou de fondation : océans (Race For Water 2024), climat (2023), sauvetages en mer (2021), précarité étudiante (2019)…"
    },
    {
      q: "Le plus grand danger pour la sécurité de vos comptes, c'est…",
      opts: [
        "Le piratage de votre box internet",
        "La réutilisation du même mot de passe partout",
        "Les réseaux sociaux"
      ],
      a: 1,
      expl: "Quand une base est divulguée, les attaquants testent vos identifiants partout : c'est le « credential stuffing ». Un mot de passe unique par service (gestionnaire de mots de passe) protège efficacement."
    },
    {
      q: "Que signifie le cadenas 🔒 dans la barre d'adresse d'un navigateur ?",
      opts: [
        "Le site est sûr et ne peut pas être malveillant",
        "La connexion avec le site est chiffrée",
        "Le site a été validé par l'État"
      ],
      a: 1,
      expl: "HTTPS garantit le chiffrement entre vous et le serveur — pas l'honnêteté du serveur ! Un site de phishing peut parfaitement avoir un cadenas."
    },
    {
      q: "Une « arnaque au faux support technique » commence généralement par…",
      opts: [
        "Un appel ou un pop-up annonçant un virus à corriger d'urgence",
        "Un e-mail de votre banque avec votre vrai solde",
        "Un SMS du 118 712"
      ],
      a: 0,
      expl: "La pression d'urgence (« votre PC est infecté, appelez vite ») est la signature des arnaques : aucun support sérieux ne vous contacte ainsi. Raccrochez, fermez, vérifiez par vous-même."
    },
    {
      q: "Le principe « privacy by design » (RGPD) veut dire…",
      opts: [
        "Ajouter une politique de confidentialité à la fin du projet",
        "Penser la protection des données dès la conception de l'application",
        "Crypter tous les disques durs"
      ],
      a: 1,
      expl: "La protection des données se conçoit dès la première maquette : minimisation, sécurité par défaut… C'est l'esprit du défi « Conforme by design » de l'édition 2026."
    }
  ];

  var i = 0, score = 0, locked = false;
  var els = {
    bar: document.getElementById("q-bar"),
    q: document.getElementById("q-question"),
    opts: document.getElementById("q-options"),
    expl: document.getElementById("q-expl"),
    next: document.getElementById("q-next"),
    root: document.getElementById("quiz-root"),
    done: document.getElementById("quiz-done"),
    doneMsg: document.getElementById("quiz-done-msg"),
    doneTitle: document.getElementById("quiz-done-title"),
    score: document.getElementById("quiz-score"),
    restart: document.getElementById("q-restart")
  };

  function show() {
    var item = QUESTIONS[i];
    locked = false;
    els.q.textContent = item.q;
    els.expl.hidden = true;
    els.expl.textContent = "";
    els.next.hidden = true;
    els.opts.innerHTML = "";
    item.opts.forEach(function (text, idx) {
      var b = document.createElement("button");
      b.className = "quiz-opt";
      b.type = "button";
      b.textContent = text;
      b.addEventListener("click", function () { answer(idx, b); });
      els.opts.appendChild(b);
    });
    els.bar.style.width = (i / QUESTIONS.length * 100) + "%";
  }

  function answer(idx, btn) {
    if (locked) return;
    locked = true;
    var item = QUESTIONS[i];
    var good = idx === item.a;
    if (good) { score++; btn.classList.add("ok"); }
    else {
      btn.classList.add("ko");
      els.opts.children[item.a].classList.add("ok");
    }
    Array.prototype.forEach.call(els.opts.children, function (b) { b.disabled = true; });
    els.expl.textContent = item.expl;
    els.expl.hidden = false;
    els.next.hidden = false;
    els.next.textContent = (i === QUESTIONS.length - 1) ? "Voir le résultat →" : "Suivant →";
    els.next.focus();
  }

  function finish() {
    els.root.hidden = true;
    els.done.hidden = false;
    els.bar.style.width = "100%";
    var n = QUESTIONS.length;
    var ratio = score / n;
    els.score.textContent = score + " / " + n;
    els.doneTitle.textContent = ratio === 1 ? "Sans faute — bravo ! 🏆"
      : ratio >= 0.6 ? "Joli score !"
      : "Chaque erreur corrigée, c'est une arnaque évitée.";
    els.doneMsg.textContent = ratio >= 0.6
      ? "Vous avez l'esprit « cybersécurité et causes ». La mission suivante vous attend dans le Cyber Escape."
      : "Rien de grave : chaque explication compte. Et la mission Cyber Escape vous fera pratiquer.";
  }

  els.next.addEventListener("click", function () {
    i++;
    if (i < QUESTIONS.length) show(); else finish();
  });
  els.restart.addEventListener("click", function () {
    i = 0; score = 0;
    els.done.hidden = true;
    els.root.hidden = false;
    show();
  });

  show();
})();
