/* AUBE admin — un seul composant d'édition générique JSON → formulaire.
   Objet = fieldset, tableau = liste (ajouter / supprimer / réordonner), chaîne longue = textarea.
   Le DOM est construit avec textContent / value (jamais innerHTML avec des données).
   Sans JS, le textarea « JSON brut » reste utilisable : le serveur valide de toute façon. */
(function () {
  "use strict";

  /* ---------- compte à rebours ---------- */
  var cd = document.getElementById("countdown");
  if (cd) {
    var fin = new Date(cd.getAttribute("data-fin")).getTime();
    var debut = new Date(cd.getAttribute("data-debut")).getTime();
    var sub = document.getElementById("countdown-sub");
    var tick = function () {
      var now = Date.now();
      var cible = now < debut ? debut : fin;
      var d = Math.max(0, Math.floor((cible - now) / 1000));
      var hh = Math.floor(d / 3600), mm = Math.floor((d % 3600) / 60), ss = d % 60;
      cd.textContent = now >= fin ? "Terminé" :
        hh + "h " + (mm < 10 ? "0" : "") + mm + "min " + (ss < 10 ? "0" : "") + ss + "s";
      if (sub) sub.textContent = now < debut ? "avant le début de la nuit (jeudi 16h39) · figeage vendredi 08h01"
        : now < fin ? "avant le figeage (vendredi 4 décembre, 08h01)" : "La nuit est terminée.";
      cd.classList.toggle("is-urgent", now >= debut && fin - now < 3600 * 1000);
    };
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- confirmations & envoi automatique des checklists ---------- */
  document.querySelectorAll("form[data-confirm]").forEach(function (f) {
    f.addEventListener("submit", function (e) {
      if (!window.confirm(f.getAttribute("data-confirm"))) e.preventDefault();
    });
  });
  document.querySelectorAll("form[data-autosubmit]").forEach(function (f) {
    f.addEventListener("change", function (e) {
      if (e.target && e.target.type === "checkbox") f.submit();
    });
  });

  /* ---------- éditeur générique ---------- */
  var host = document.getElementById("editor");
  var raw = document.getElementById("raw-json");
  var docEl = document.getElementById("editor-doc");
  if (!host || !raw || !docEl) return;

  var schema = JSON.parse(docEl.textContent).schema;
  var data;
  try { data = JSON.parse(raw.value); } catch (e) { return; } // le serveur a déjà vérifié

  var LABELS = {
    q: "Question", opts: "Choix proposés", a: "Bonne réponse (0 = premier choix)", expl: "Explication",
    questions: "Questions", id: "Identifiant", num: "Numéro", cat: "Catégorie", titre: "Titre",
    story: "Histoire", content: "Contenu (HTML)", question: "Question", answer: "Réponses acceptées",
    hints: "Indices", nom: "Nom", membres: "Membres", prenom: "Prénom", ligne: "Une ligne",
    journal: "Journal de nuit", heure: "Heure", texte: "Texte", chiffres: "Chiffres clés",
    valeur: "Valeur", libelle: "Libellé", partenaire: "Partenaire", choisi: "Défi retenu",
    checklist: "Éléments attendus", item: "Élément", fait: "Fait", label: "Libellé"
  };
  var LONG = { story: 1, content: 1, expl: 1, texte: 1, catchline: 1, description: 1, designedFor: 1 };
  var SUMMARY_KEYS = ["titre", "label", "q", "item", "prenom", "heure", "texte", "id", "num"];
  var open = Object.create(null); // chemins des <details> ouverts, conservés entre deux rendus

  function typeOf(v) {
    if (Array.isArray(v)) return "list";
    if (v === null) return "null";
    if (typeof v === "object") return "object";
    if (typeof v === "boolean") return "bool";
    if (typeof v === "number") return "number";
    return "string";
  }
  function blank(s) {
    if (!s) return "";
    switch (s.t) {
      case "object":
        var o = {};
        Object.keys(s.props).forEach(function (k) { o[k] = blank(s.props[k]); });
        return o;
      case "list": return [];
      case "number": return 0;
      case "bool": return false;
      default: return "";
    }
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function btn(text, title, fn) {
    var b = el("button", "adm-mini", text);
    b.type = "button";
    b.title = title;
    b.setAttribute("aria-label", title);
    b.addEventListener("click", fn);
    return b;
  }
  function labelFor(key) {
    var wrap = el("span", "adm-lbl");
    wrap.appendChild(document.createTextNode(LABELS[key] || key));
    if (LABELS[key]) wrap.appendChild(el("small", null, key));
    return wrap;
  }
  function summary(v, i) {
    var s = "";
    if (typeOf(v) === "object") {
      for (var k = 0; k < SUMMARY_KEYS.length && !s; k++) {
        if (typeof v[SUMMARY_KEYS[k]] === "string") s = v[SUMMARY_KEYS[k]];
      }
      if (!s) Object.keys(v).some(function (k) { return typeof v[k] === "string" && v[k] && (s = v[k]); });
    }
    s = String(s).replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
    return "#" + (i + 1) + (s ? " — " + (s.length > 70 ? s.slice(0, 70) + "…" : s) : "");
  }

  function changed() { raw.value = JSON.stringify(data, null, 1); }
  function rerender() { host.textContent = ""; host.appendChild(node(data, schema, null, "", function (v) { data = v; })); changed(); }

  /* Le composant unique, récursif. */
  function node(value, s, key, path, set) {
    var t = typeOf(value);
    s = s || { t: t };

    if (t === "object") {
      var fs = el("fieldset", "adm-obj");
      if (key !== null) { var lg = el("legend"); lg.appendChild(labelFor(key)); fs.appendChild(lg); }
      Object.keys(value).forEach(function (k) {
        fs.appendChild(node(value[k], s.props && s.props[k], k, path + "." + k, function (v) { value[k] = v; }));
      });
      return fs;
    }

    if (t === "list") {
      var box = el("fieldset", "adm-list");
      var lg2 = el("legend");
      lg2.appendChild(labelFor(key === null ? "éléments" : key));
      lg2.appendChild(el("span", "adm-count-badge", String(value.length)));
      box.appendChild(lg2);
      var itemSchema = s.item;
      value.forEach(function (item, i) {
        var ipath = path + "[" + i + "]";
        var tools = el("span", "adm-tools");
        tools.appendChild(btn("↑", "Monter", function () {
          if (i === 0) return;
          value.splice(i - 1, 0, value.splice(i, 1)[0]);
          open[path + "[" + (i - 1) + "]"] = true; rerender();
        }));
        tools.appendChild(btn("↓", "Descendre", function () {
          if (i === value.length - 1) return;
          value.splice(i + 1, 0, value.splice(i, 1)[0]);
          open[path + "[" + (i + 1) + "]"] = true; rerender();
        }));
        tools.appendChild(btn("✕", "Supprimer", function () {
          if (typeOf(item) === "object" && !window.confirm("Supprimer « " + summary(item, i) + " » ?")) return;
          value.splice(i, 1); rerender();
        }));
        var it = typeOf(item);
        if (it === "object" || it === "list") {
          var det = el("details", "adm-item");
          det.open = !!open[ipath] || value.length === 1;
          det.addEventListener("toggle", function () { open[ipath] = det.open; });
          var sm = el("summary");
          sm.appendChild(el("span", "adm-sum", summary(item, i)));
          sm.appendChild(tools);
          det.appendChild(sm);
          det.appendChild(node(item, itemSchema, null, ipath, function (v) { value[i] = v; }));
          box.appendChild(det);
        } else {
          var row = el("div", "adm-item adm-item-inline");
          row.appendChild(scalar(item, it, null, function (v) { value[i] = v; }, "Élément " + (i + 1)));
          row.appendChild(tools);
          box.appendChild(row);
        }
      });
      if (itemSchema) {
        box.appendChild(btn("+ Ajouter", "Ajouter un élément", function () {
          value.push(blank(itemSchema));
          open[path + "[" + (value.length - 1) + "]"] = true;
          rerender();
        }));
      } else {
        box.appendChild(el("p", "adm-muted", "Liste vide sans modèle : utiliser le JSON brut."));
      }
      return box;
    }

    var wrapper = el("label", "adm-field");
    if (key !== null) wrapper.appendChild(labelFor(key));
    wrapper.appendChild(scalar(value, t, key, set));
    return wrapper;
  }

  function scalar(value, t, key, set, aria) {
    var input;
    if (t === "bool") {
      input = el("input");
      input.type = "checkbox";
      input.checked = value;
      input.addEventListener("change", function () { set(input.checked); changed(); });
    } else if (t === "number") {
      input = el("input");
      input.type = "number";
      input.step = "any";
      input.value = String(value);
      input.addEventListener("input", function () {
        var n = Number(input.value);
        set(input.value === "" || !isFinite(n) ? 0 : n); changed();
      });
    } else if (t === "string") {
      var long = value.length > 60 || value.indexOf("\n") !== -1 || (key && LONG[key]);
      input = el(long ? "textarea" : "input");
      if (long) input.rows = Math.min(14, Math.max(3, value.split("\n").length + Math.ceil(value.length / 90)));
      else input.type = "text";
      input.value = value;
      input.addEventListener("input", function () { set(input.value); changed(); });
    } else {
      input = el("input");
      input.type = "text";
      input.value = "null";
      input.disabled = true;
    }
    if (aria) input.setAttribute("aria-label", aria);
    return input;
  }

  /* JSON brut : si on le modifie à la main et qu'il est valide, l'arbre suit. */
  raw.addEventListener("change", function () {
    try { data = JSON.parse(raw.value); host.textContent = ""; host.appendChild(node(data, schema, null, "", function (v) { data = v; })); raw.classList.remove("is-bad"); }
    catch (e) { raw.classList.add("is-bad"); }
  });

  var form = document.getElementById("editor-form");
  var dirty = false;
  host.addEventListener("input", function () { dirty = true; });
  host.addEventListener("click", function (e) { if (e.target.classList.contains("adm-mini")) dirty = true; });
  raw.addEventListener("input", function () { dirty = true; });
  window.addEventListener("beforeunload", function (e) { if (dirty) { e.preventDefault(); e.returnValue = ""; } });
  form.addEventListener("submit", function () { dirty = false; });

  rerender();
})();
