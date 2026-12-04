/* =====================================================================
   HUMANITÉ 2046 — extras.js
   ---------------------------------------------------------------------
   Fonctionnalités ajoutées au musée (script.js reste inchangé, à part
   deux signaux « tour:station » et « tour:finished ») :
     1. Outils communs (fenêtres, notifications, lecture vocale)
     2. Introduction : le prompt d'une obscure IA
     3. Frise chronologique 2006 → 2046
     4. Panneau d'accessibilité
     5. « Vos souvenirs du futur s'effacent » : la jauge de mémoire
     6. Exposition éphémère : compte à rebours jusqu'à 8h01
     7. Vitrine secrète : 20 ans de la Nuit de l'Info
     8. Guide NOVA, narration et quiz avec diplôme
     9. Clavier
   ===================================================================== */
document.addEventListener("DOMContentLoaded", function () {
  "use strict";

  var body = document.body;
  function $(id) { return document.getElementById(id); }

  // ===================================================================
  // 1. OUTILS COMMUNS
  // ===================================================================

  // --- Notification discrète en bas de l'écran ---
  var toastEl = $("toast");
  var toastTimer = null;
  function toast(message, duration) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, duration || 4200);
  }

  // --- Fenêtres (dialogues) ---
  var lastFocus = null;
  var FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

  function openModal(modal) {
    if (!modal) return;
    lastFocus = document.activeElement;
    modal.hidden = false;
    body.classList.add("modal-open");
    var first = modal.querySelector(FOCUSABLE);
    if (first) setTimeout(function () { first.focus(); }, 30);
  }
  function closeModal(modal) {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    if (!document.querySelector(".modal:not([hidden])")) body.classList.remove("modal-open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function openModals() {
    return Array.prototype.slice.call(document.querySelectorAll(".modal:not([hidden])"));
  }

  document.querySelectorAll(".modal").forEach(function (modal) {
    // clic sur le fond sombre = fermer
    modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(modal); });
    // la touche Tab reste dans la fenêtre
    modal.addEventListener("keydown", function (e) {
      if (e.key !== "Tab") return;
      var items = Array.prototype.filter.call(modal.querySelectorAll(FOCUSABLE), function (el) { return el.offsetParent !== null; });
      if (!items.length) return;
      var first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  });
  document.querySelectorAll("[data-close]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var box = btn.closest(".modal, .a11y-panel");
      if (box && box.classList.contains("a11y-panel")) closeA11y();
      else closeModal(box);
    });
  });

  // --- Lecture vocale (synthèse vocale intégrée au navigateur) ---
  var canSpeak = "speechSynthesis" in window;
  var frenchVoice = null;
  function pickVoice() {
    if (!canSpeak) return;
    var voices = window.speechSynthesis.getVoices();
    frenchVoice = voices.filter(function (v) { return /^fr/i.test(v.lang); })[0] || null;
  }
  if (canSpeak) {
    pickVoice();
    window.speechSynthesis.onvoiceschanged = pickVoice;
  }
  function stopSpeaking() {
    if (canSpeak) window.speechSynthesis.cancel();
    body.classList.remove("is-speaking");
  }
  function speak(text) {
    if (!canSpeak) { toast("La lecture vocale n'est pas disponible dans ce navigateur."); return; }
    stopSpeaking();
    text = (text || "").replace(/\s+/g, " ").trim();
    if (!text) return;
    // découpe en phrases : certains navigateurs coupent les textes trop longs
    var chunks = text.match(/[^.!?…]+[.!?…]*/g) || [text];
    chunks.forEach(function (chunk, i) {
      var u = new SpeechSynthesisUtterance(chunk.trim());
      u.lang = "fr-FR";
      if (frenchVoice) u.voice = frenchVoice;
      u.rate = 1;
      if (i === 0) u.onstart = function () { body.classList.add("is-speaking"); };
      if (i === chunks.length - 1) u.onend = function () { body.classList.remove("is-speaking"); };
      window.speechSynthesis.speak(u);
    });
  }

  function currentView() { return body.getAttribute("data-view") || "hall"; }
  function goToWorld(index) {
    var btn = document.querySelector('.world-btn[data-world="' + index + '"]');
    if (btn) btn.click();
  }


  // ===================================================================
  // 2. INTRODUCTION : LE PROMPT D'UNE OBSCURE IA
  // ===================================================================
  var intro = $("intro");
  var introForm = $("intro-form");
  var introInput = $("intro-input");
  var introChat = $("intro-chat");
  var introSkip = $("intro-skip");
  var introDone = false;

  function addIntroMessage(text, who) {
    var p = document.createElement("p");
    p.className = "intro-msg intro-" + who;
    p.textContent = text;
    introChat.appendChild(p);
    introChat.scrollTop = introChat.scrollHeight;
    return p;
  }

  function finishIntro(fast) {
    if (introDone) return;
    introDone = true;
    try { sessionStorage.setItem("h2046-intro", "1"); } catch (e) {}
    intro.classList.add("is-warping");
    setTimeout(function () {
      intro.hidden = true;
      intro.classList.remove("is-warping");
      body.classList.remove("intro-open");
      toast("De retour en 2026… Vos souvenirs du futur commencent déjà à s'effacer. Le temps presse !", 6000);
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    }, fast ? 200 : 1900);
  }

  if (intro) {
    var seen = false;
    try { seen = sessionStorage.getItem("h2046-intro") === "1"; } catch (e) {}
    if (!seen) {
      intro.hidden = false;
      body.classList.add("intro-open");
      setTimeout(function () { introInput.focus(); }, 300);
    }

    introForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (introDone) return;
      var text = introInput.value.trim() || "n'importe quoi";
      addIntroMessage(text, "user");
      introInput.value = "";
      introInput.disabled = true;
      var lines = [
        "Analyse de « " + text.slice(0, 40) + " »…",
        "ERREUR TEMPORELLE ▓▒░ requête hors du temps.",
        "Projection vers 2046… puis retour en 2026.",
        "Bienvenue au Musée du Temps."
      ];
      lines.forEach(function (line, i) {
        setTimeout(function () {
          var m = addIntroMessage(line, "ai");
          if (i === 1) m.classList.add("intro-glitch");
          if (i === lines.length - 1) finishIntro(false);
        }, 650 * (i + 1));
      });
    });

    introSkip.addEventListener("click", function () { finishIntro(true); });
  }


  // ===================================================================
  // 3. FRISE CHRONOLOGIQUE 2006 → 2046
  //    2006–2025 : faits réels · 2026 : événements réels · après : scénarios
  // ===================================================================
  var TIMELINE = [
    { y: 2006, w: 0, t: "Le Web devient social", d: "Lancement de Twitter : en 140 caractères, n'importe qui peut s'adresser au monde entier." },
    { y: 2007, w: 0, t: "Le monde dans la poche", d: "Sortie du premier iPhone : le smartphone tactile va transformer notre façon de communiquer, de nous orienter et d'apprendre." },
    { y: 2008, w: 0, t: "La plus grande machine du monde", d: "Le Grand collisionneur de hadrons (LHC) démarre au CERN, près de Genève : 27 km d'anneau pour explorer la matière." },
    { y: 2009, w: 0, t: "À la chasse aux exoplanètes", d: "Lancement du télescope spatial Kepler, qui découvrira des milliers de planètes autour d'autres étoiles." },
    { y: 2010, w: 0, t: "Le matériau d'un atome d'épaisseur", d: "Le prix Nobel de physique récompense la découverte du graphène, isolé avec… du ruban adhésif." },
    { y: 2011, w: 0, t: "Les joueurs font de la science", d: "Les joueurs du jeu Foldit trouvent en quelques semaines la structure d'une protéine liée à un virus." },
    { y: 2012, w: 0, t: "La particule tant attendue", d: "Le CERN annonce la découverte du boson de Higgs, prédit près de 50 ans plus tôt." },
    { y: 2013, w: 0, t: "Hors du système solaire", d: "La NASA confirme que la sonde Voyager 1, lancée en 1977, a atteint l'espace interstellaire." },
    { y: 2014, w: 0, t: "Atterrir sur une comète", d: "Le petit robot Philae, de la mission européenne Rosetta, se pose sur une comète à des centaines de millions de kilomètres." },
    { y: 2015, w: 0, t: "Un accord pour la planète", d: "Signature de l'Accord de Paris sur le climat : les pays s'engagent à limiter le réchauffement." },
    { y: 2016, w: 0, t: "La machine qui joue au go", d: "Le programme AlphaGo bat l'un des meilleurs joueurs de go du monde, un jeu réputé trop subtil pour les ordinateurs." },
    { y: 2017, w: 0, t: "Voir et entendre l'univers", d: "Pour la première fois, on capte à la fois les ondes gravitationnelles et la lumière d'une collision entre deux étoiles à neutrons." },
    { y: 2018, w: 0, t: "Toucher le Soleil", d: "Lancement de la sonde Parker Solar Probe, qui s'approchera du Soleil plus près qu'aucun objet humain." },
    { y: 2019, w: 0, t: "La première image d'un trou noir", d: "Un réseau mondial de radiotélescopes dévoile l'ombre du trou noir de la galaxie M87." },
    { y: 2020, w: 0, t: "Des vaccins en un temps record", d: "Les premiers vaccins à ARN messager sont autorisés, moins d'un an après le début de la pandémie de Covid-19." },
    { y: 2021, w: 0, t: "Voler sur Mars", d: "Le petit hélicoptère Ingenuity réalise le premier vol motorisé sur une autre planète." },
    { y: 2022, w: 0, t: "L'énergie des étoiles", d: "En Californie, une expérience de fusion nucléaire produit pour la première fois plus d'énergie que celle apportée par les lasers." },
    { y: 2023, w: 0, t: "La récompense de l'ARN", d: "Katalin Karikó et Drew Weissman reçoivent le prix Nobel de médecine pour leurs travaux sur l'ARN messager." },
    { y: 2024, w: 0, t: "L'IA au service de la biologie", d: "Le prix Nobel de chimie récompense la prédiction et la conception de protéines, notamment grâce à l'IA AlphaFold." },
    { y: 2025, w: 0, t: "L'IA dans le quotidien", d: "Les outils d'IA générative s'installent à l'école, au travail et à la maison, et posent de nouvelles questions." },
    { y: 2026, w: 1, t: "Une année qui fait avancer l'humanité", d: "AI for Good à Genève, ICRA à Vienne, le Congrès d'astronautique et la COP31 à Antalya… et la 20e Nuit de l'Info !" },
    { y: 2028, w: 2, t: "Le compagnon d'apprentissage", d: "Scénario : chaque élève apprend avec une IA qui s'adapte à son rythme, tandis que les enseignants gardent la main." },
    { y: 2030, w: 2, t: "Les villes-éponges", d: "Scénario : parcs, toits végétalisés et sols perméables protègent les villes des inondations." },
    { y: 2033, w: 2, t: "L'énergie partagée", d: "Scénario : chaque quartier produit, stocke et échange sa propre électricité renouvelable." },
    { y: 2036, w: 2, t: "La grande coopération", d: "Scénario : les pays partagent leurs données climatiques et médicales ; les alertes partent en quelques minutes." },
    { y: 2039, w: 2, t: "Le numérique sobre", d: "Scénario : les appareils se réparent, durent vingt ans et consomment dix fois moins." },
    { y: 2042, w: 2, t: "Soigner avant d'être malade", d: "Scénario : la prévention commence à la maison, avec des outils que chacun contrôle et comprend." },
    { y: 2046, w: 2, t: "Humanité 2046 : vous êtes ici", d: "Scénario : un musée des réussites de l'Humanité ouvre ses portes… et c'est vous qui l'avez imaginé." }
  ];
  var ERA_NAMES = ["Passé · fait réel", "Présent · événement réel", "Futur · scénario imaginé"];

  var tlModal = $("timeline-modal");
  var tlRange = $("tl-range");
  var tlIndex = 0;

  function renderTimeline() {
    var item = TIMELINE[tlIndex];
    $("tl-era").textContent = ERA_NAMES[item.w];
    $("tl-year").textContent = item.y;
    $("tl-title-item").textContent = item.t;
    $("tl-text").textContent = item.d;
    $("tl-card").setAttribute("data-era", item.w);
    tlRange.setAttribute("aria-valuetext", item.y + " : " + item.t);
    var pct = TIMELINE.length > 1 ? (tlIndex / (TIMELINE.length - 1)) * 100 : 0;
    tlRange.style.setProperty("--tl-pct", pct + "%");
  }

  if (tlModal && tlRange) {
    tlRange.min = 0;
    tlRange.max = TIMELINE.length - 1;
    tlRange.value = 0;
    // repères 2006 / 2026 / 2046 placés à la bonne position sur le curseur
    var scale = tlModal.querySelector(".tl-scale");
    if (scale) {
      scale.innerHTML = "";
      [2006, 2016, 2026, 2036, 2046].forEach(function (year) {
        var idx = 0;
        TIMELINE.forEach(function (it, i) { if (it.y <= year) idx = i; });
        var s = document.createElement("span");
        s.textContent = year;
        s.style.left = (idx / (TIMELINE.length - 1)) * 100 + "%";
        scale.appendChild(s);
      });
    }
    tlRange.addEventListener("input", function () {
      tlIndex = Number(tlRange.value);
      renderTimeline();
    });
    $("timeline-btn").addEventListener("click", function () {
      // on ouvre la frise sur l'époque de la salle actuelle
      var view = currentView();
      var wanted = view === "present" ? 1 : view === "future" ? 2 : -1;
      if (wanted >= 0) {
        TIMELINE.some(function (it, i) { if (it.w === wanted) { tlIndex = i; return true; } return false; });
        tlRange.value = tlIndex;
      }
      renderTimeline();
      openModal(tlModal);
    });
    $("tl-go").addEventListener("click", function () {
      var world = TIMELINE[tlIndex].w;
      closeModal(tlModal);
      goToWorld(world);
    });
    renderTimeline();
  }


  // ===================================================================
  // 4. PANNEAU D'ACCESSIBILITÉ
  // ===================================================================
  var a11yPanel = $("a11y-panel");
  var a11yBtn = $("a11y-btn");
  var A11Y_KEY = "h2046-a11y";
  var a11y = { size: 0, contrast: false, dys: false, still: false, voice: false };
  try { Object.assign(a11y, JSON.parse(localStorage.getItem(A11Y_KEY)) || {}); } catch (e) {}

  // si le système demande moins d'animations, on part de ce réglage
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) a11y.still = true;

  function applyA11y() {
    body.classList.toggle("a11y-size-1", a11y.size === 1);
    body.classList.toggle("a11y-size-2", a11y.size === 2);
    body.classList.toggle("a11y-contrast", a11y.contrast);
    body.classList.toggle("a11y-dys", a11y.dys);
    body.classList.toggle("a11y-still", a11y.still);
    body.classList.toggle("a11y-voice", a11y.voice);
    a11yPanel.querySelectorAll("[data-size]").forEach(function (b) {
      b.setAttribute("aria-pressed", Number(b.getAttribute("data-size")) === a11y.size ? "true" : "false");
    });
    $("a11y-contrast").checked = a11y.contrast;
    $("a11y-dys").checked = a11y.dys;
    $("a11y-still").checked = a11y.still;
    $("a11y-voice").checked = a11y.voice;
    try { localStorage.setItem(A11Y_KEY, JSON.stringify(a11y)); } catch (e) {}
  }

  function openA11y() {
    a11yPanel.hidden = false;
    a11yBtn.setAttribute("aria-expanded", "true");
    var first = a11yPanel.querySelector("[data-size]");
    if (first) first.focus();
  }
  function closeA11y() {
    if (a11yPanel.hidden) return;
    a11yPanel.hidden = true;
    a11yBtn.setAttribute("aria-expanded", "false");
    a11yBtn.focus();
  }

  if (a11yPanel && a11yBtn) {
    a11yBtn.setAttribute("aria-expanded", "false");
    a11yBtn.addEventListener("click", function () { a11yPanel.hidden ? openA11y() : closeA11y(); });
    a11yPanel.querySelectorAll("[data-size]").forEach(function (b) {
      b.addEventListener("click", function () { a11y.size = Number(b.getAttribute("data-size")); applyA11y(); });
    });
    ["contrast", "dys", "still", "voice"].forEach(function (key) {
      $("a11y-" + key).addEventListener("change", function (e) {
        a11y[key] = e.target.checked;
        applyA11y();
        if (key === "voice") {
          if (a11y.voice && !canSpeak) toast("La lecture vocale n'est pas disponible dans ce navigateur.");
          else if (a11y.voice) toast("Lecture vocale activée : cliquez sur un cartel pour l'écouter.");
          else stopSpeaking();
        }
      });
    });
    $("a11y-read").addEventListener("click", function () { speak(readableTextOfView()); });
    $("a11y-reset").addEventListener("click", function () {
      a11y = { size: 0, contrast: false, dys: false, still: false, voice: false };
      stopSpeaking();
      applyA11y();
    });
    // un clic en dehors du panneau le ferme
    document.addEventListener("click", function (e) {
      if (!a11yPanel.hidden && !a11yPanel.contains(e.target) && !a11yBtn.contains(e.target)) {
        a11yPanel.hidden = true;
        a11yBtn.setAttribute("aria-expanded", "false");
      }
    });
    applyA11y();
  }

  // Texte lisible de la salle (ou du hall) affichée
  function readableTextOfView() {
    var view = currentView();
    var root = view === "hall" ? $("hall") : document.querySelector(".room.is-current .room-inner");
    if (!root) return "";
    var parts = [];
    root.querySelectorAll("h1, h2, h3, h4, p, li").forEach(function (el) {
      if (el.closest("[aria-hidden='true'], .history-detail, .pillar-more, form")) return;
      if (el.offsetParent === null) return;
      var t = el.textContent.trim();
      if (t) parts.push(/[.!?…:]$/.test(t) ? t : t + ".");
    });
    return parts.join(" ");
  }

  // Lecture vocale des cartels au clic
  var CARTELS = ".signage, .history-copy, .curio-label, .event-copy, .res-card, .pillar-more, .platform-lead, .night-line li, .hall-panel, .tour, .history-intro, .ephemeral-head, .resilience-lead";
  document.addEventListener("click", function (e) {
    if (!a11y.voice) return;
    if (e.target.closest("a, input, textarea, select, .mem-restore, .modal, .a11y-panel")) return;
    var cartel = e.target.closest(CARTELS);
    if (!cartel) return;
    var clone = cartel.cloneNode(true);
    clone.querySelectorAll("[aria-hidden='true'], button").forEach(function (n) { n.remove(); });
    speak(clone.textContent);
  });


  // ===================================================================
  // 5. « VOS SOUVENIRS DU FUTUR COMMENCENT DÉJÀ À S'EFFACER »
  //    Dans la salle du futur, les souvenirs se brouillent un à un.
  //    Le visiteur les restaure d'un clic ; la jauge montre ce qu'il reste.
  // ===================================================================
  var memItems = Array.prototype.slice.call(document.querySelectorAll("#room-future .mem"));
  var memFill = $("mem-gauge-fill");
  var memValue = $("mem-gauge-value");
  var memGauge = $("mem-gauge");
  var memSeconds = 0;
  var memWarned = false;
  var FADE_EVERY = 7;       // secondes entre deux souvenirs qui s'effacent
  var FIRST_FADE = 5;       // délai avant le premier

  function updateMemGauge() {
    var faded = memItems.filter(function (el) { return el.classList.contains("is-fading"); }).length;
    var pct = memItems.length ? Math.round(((memItems.length - faded) / memItems.length) * 100) : 100;
    if (memFill) memFill.style.width = pct + "%";
    if (memValue) memValue.textContent = pct + " %";
    if (memGauge) {
      memGauge.setAttribute("aria-valuenow", pct);
      memGauge.classList.toggle("is-low", pct <= 50);
    }
    body.classList.toggle("memory-low", pct <= 50);
    return pct;
  }

  function fadeMemory(el) {
    el.classList.add("is-fading");
    if (!el.querySelector(".mem-restore")) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mem-restore";
      var name = (el.querySelector("h4, .pillar-title, figcaption") || {}).textContent || "ce souvenir";
      btn.setAttribute("aria-label", "Restaurer le souvenir : " + name.trim());
      btn.innerHTML = '<span aria-hidden="true">↻</span> Restaurer ce souvenir';
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        restoreMemory(el);
      });
      el.appendChild(btn);
    }
    updateMemGauge();
    if (!memWarned) {
      memWarned = true;
      toast("⚠ Vos souvenirs du futur s'effacent. Le temps presse ! Cliquez sur un souvenir flou pour le restaurer.", 6500);
    }
  }

  function restoreMemory(el) {
    el.classList.remove("is-fading");
    el.classList.add("is-restored");
    var btn = el.querySelector(".mem-restore");
    if (btn) btn.remove();
    setTimeout(function () { el.classList.remove("is-restored"); }, 1100);
    var pct = updateMemGauge();
    if (pct === 100) toast("Mémoire du futur : 100 %. Bravo, le futur est sauvé… pour l'instant !");
  }

  setInterval(function () {
    var active = currentView() === "future" && !a11y.still && !document.hidden &&
                 !openModals().length && intro.hidden;
    if (!active) return;
    memSeconds++;
    var due = memSeconds === FIRST_FADE || (memSeconds > FIRST_FADE && (memSeconds - FIRST_FADE) % FADE_EVERY === 0);
    if (!due) return;
    var intact = memItems.filter(function (el) { return !el.classList.contains("is-fading"); });
    if (!intact.length) return;
    fadeMemory(intact[Math.floor(Math.random() * intact.length)]);
    if (intact.length === 1) toast("Le futur est presque entièrement oublié ! Restaurez vos souvenirs.");
  }, 1000);

  // le mode « arrêter les animations » restaure tout : rien ne doit disparaître
  if (a11yPanel) {
    $("a11y-still").addEventListener("change", function () {
      if (a11y.still) memItems.forEach(function (el) { if (el.classList.contains("is-fading")) restoreMemory(el); });
    });
  }
  updateMemGauge();


  // ===================================================================
  // 6. EXPOSITION ÉPHÉMÈRE « LA NUIT DE L'INFO »
  //    Du jeudi 3 décembre 2026 à 16h39 au vendredi 4 décembre à 8h01 (Paris).
  //    Le ciel passe du crépuscule à l'aube en suivant l'heure réelle ;
  //    chaque étape passée reste marquée, et à 8h01 le soleil se lève.
  // ===================================================================
  var NIGHT_START = new Date("2026-12-03T16:39:00+01:00").getTime();
  var NIGHT_END = new Date("2026-12-04T08:01:00+01:00").getTime();
  var NIGHT_MIN = (NIGHT_END - NIGHT_START) / 60000;           // 922 minutes
  var cdLabel = $("countdown-label");
  var cdValue = $("countdown-value");
  var cdSub = $("countdown-sub");
  var cdBox = $("countdown");
  var sky = $("night-sky");
  var lead = $("ephemeral-lead");
  var replayBtn = $("night-replay");
  var steps = Array.prototype.slice.call(document.querySelectorAll("#night-line li"));
  var stepTimes = steps.map(function (li) { return Number(li.getAttribute("data-t")); });
  var LEAD_LIVE = lead ? lead.textContent : "";
  var LEAD_DONE = "Cette nuit-là, du jeudi 3 décembre à 16h39 au vendredi 4 décembre à 8h01, des milliers d'étudiantes et d'étudiants ont codé jusqu'au lever du jour pour imaginer l'avenir. Voici le récit de leur nuit.";
  var replaying = false;

  function two(n) { return (n < 10 ? "0" : "") + n; }
  function formatDuration(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    var d = Math.floor(s / 86400); s -= d * 86400;
    var h = Math.floor(s / 3600); s -= h * 3600;
    var m = Math.floor(s / 60); s -= m * 60;
    return (d ? d + " j " : "") + two(h) + ":" + two(m) + ":" + two(s);
  }
  function clockOf(minutes) {
    var t = new Date(NIGHT_START + minutes * 60000);
    // heure de Paris, quelle que soit l'heure de l'ordinateur du visiteur
    return t.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" }).replace(":", "h");
  }

  // Position sur le ciel : les 5 étapes sont réparties à 0, 20, 40, 60 et 80 %,
  // les 20 % restants sont le jour qui se lève après 8h01.
  function skyPercent(minutes) {
    if (minutes <= 0) return 0;
    if (minutes >= NIGHT_MIN) return 80;
    for (var i = 0; i < stepTimes.length - 1; i++) {
      if (minutes < stepTimes[i + 1]) {
        var part = (minutes - stepTimes[i]) / (stepTimes[i + 1] - stepTimes[i]);
        return (i + part) * 20;
      }
    }
    return 80;
  }

  // Affiche la nuit telle qu'elle est à « minutes » après 16h39
  function renderNight(minutes) {
    var state = minutes < 0 ? "before" : minutes < NIGHT_MIN ? "live" : "ended";
    if (sky) {
      sky.className = "night-sky is-" + state;
      sky.style.setProperty("--p", (state === "ended" ? 100 : skyPercent(minutes)) + "%");
      sky.style.setProperty("--moon", skyPercent(minutes) + "%");
    }
    steps.forEach(function (li, i) {
      var reached = minutes >= stepTimes[i];
      var next = i + 1 < stepTimes.length ? stepTimes[i + 1] : Infinity;
      li.classList.toggle("is-done", reached && (minutes >= next || state === "ended"));
      li.classList.toggle("is-now", state === "live" && reached && minutes < next);
    });
    return state;
  }

  function updateCountdown() {
    if (!cdValue || replaying) return;
    var now = Date.now();
    var state = renderNight((now - NIGHT_START) / 60000);
    cdSub.textContent = "";
    if (state === "before") {
      cdLabel.textContent = "Ouverture de l'exposition dans";
      cdValue.textContent = formatDuration(NIGHT_START - now);
      cdBox.className = "countdown";
    } else if (state === "live") {
      cdLabel.textContent = "Fermeture de l'exposition dans";
      cdValue.textContent = formatDuration(NIGHT_END - now);
      cdBox.className = "countdown is-live";
    } else {
      cdLabel.textContent = "Exposition terminée · nuit accomplie";
      cdValue.textContent = "15 h 22 min de création";
      cdSub.textContent = "Elle a eu lieu la nuit du 3 au 4 décembre 2026.";
      cdBox.className = "countdown is-ended";
    }
    if (lead) lead.textContent = state === "ended" ? LEAD_DONE : LEAD_LIVE;
  }

  // « Revivre la nuit » : la nuit entière rejouée en quelques secondes
  if (replayBtn) {
    replayBtn.addEventListener("click", function () {
      if (replaying) return;
      replaying = true;
      replayBtn.disabled = true;
      var duration = a11y.still ? 1 : 9000;
      var t0 = performance.now();
      cdBox.className = "countdown is-live is-replay";
      cdLabel.textContent = "La nuit rejouée · heure de Paris";
      cdSub.textContent = "";
      (function frame(t) {
        var k = Math.min(1, (t - t0) / duration);
        var minutes = k * NIGHT_MIN;
        renderNight(k < 1 ? minutes : NIGHT_MIN);
        cdValue.textContent = clockOf(minutes);
        if (k < 1) { requestAnimationFrame(frame); return; }
        setTimeout(function () {
          replaying = false;
          replayBtn.disabled = false;
          updateCountdown();
        }, 1600);
      })(t0);
    });
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);


  // ===================================================================
  // 7. VITRINE SECRÈTE : 20 ANS DE LA NUIT DE L'INFO
  // ===================================================================
  var eggModal = $("egg-modal");
  function openEgg() { openModal(eggModal); }
  document.querySelectorAll(".js-egg").forEach(function (b) { b.addEventListener("click", openEgg); });

  var typed = "";
  document.addEventListener("keydown", function (e) {
    if (isEditable(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!/^[0-9]$/.test(e.key)) { typed = ""; return; }
    typed = (typed + e.key).slice(-2);
    if (typed === "20" && eggModal.hidden) { typed = ""; openEgg(); }
  });


  // ===================================================================
  // 8. GUIDE NOVA : NARRATION ET QUIZ DE FIN DE VISITE
  // ===================================================================
  var voiceBtn = $("tour-voice");
  var narration = false;
  try { narration = localStorage.getItem("h2046-narration") === "1"; } catch (e) {}

  function setNarration(on) {
    narration = on;
    voiceBtn.setAttribute("aria-pressed", on ? "true" : "false");
    voiceBtn.textContent = on ? "🔊 Narration activée" : "🔈 Narration";
    try { localStorage.setItem("h2046-narration", on ? "1" : "0"); } catch (e) {}
    if (!on) stopSpeaking();
  }
  var lastStation = null;
  if (voiceBtn) {
    setNarration(narration);
    voiceBtn.addEventListener("click", function () {
      setNarration(!narration);
      if (narration && lastStation) speak(lastStation.title + ". " + lastStation.text);
    });
  }
  document.addEventListener("tour:station", function (e) {
    lastStation = e.detail;
    if (narration && e.detail) speak(e.detail.title + ". " + e.detail.text);
  });
  $("tour-exit").addEventListener("click", stopSpeaking);

  // --- Quiz ---
  var QUIZ = [
    { q: "Dans quelle ville s'est tenu le sommet AI for Good en juillet 2026 ?", a: ["Vienne", "Genève", "Antalya"], ok: 1,
      why: "Le sommet AI for Good, organisé par l'UIT, s'est tenu à Genève." },
    { q: "Quel physicien a reçu à la fois un prix Ig Nobel et un vrai prix Nobel ?", a: ["Andre Geim", "Albert Einstein", "Marie Curie"], ok: 0,
      why: "Andre Geim : Ig Nobel en 2000 pour la grenouille qui lévite, Nobel en 2010 pour le graphène." },
    { q: "Avec quel objet du quotidien le graphène a-t-il été isolé ?", a: ["Une pince à épiler", "Un aimant", "Du ruban adhésif"], ok: 2,
      why: "Du simple ruban adhésif, pour arracher des couches de graphite d'un atome d'épaisseur." },
    { q: "Qu'ont réussi les joueurs de Foldit en 2011 ?", a: ["Gagner un tournoi d'échecs", "Trouver la structure d'une protéine", "Piloter un robot sur Mars"], ok: 1,
      why: "Ils ont trouvé en quelques semaines la structure d'une protéine liée à un virus." },
    { q: "À quelle heure se termine la Nuit de l'Info 2026 ?", a: ["6h00", "8h01", "12h00"], ok: 1,
      why: "Elle va du jeudi 3 décembre à 16h39 au vendredi 4 décembre à 8h01." }
  ];
  var quizModal = $("quiz-modal");
  var quizBody = $("quiz-body");
  var quizEnd = $("quiz-end");
  var quizStep = 0, quizScore = 0;

  function renderQuestion() {
    var item = QUIZ[quizStep];
    quizBody.innerHTML = "";
    var count = document.createElement("p");
    count.className = "quiz-count";
    count.textContent = "Question " + (quizStep + 1) + " sur " + QUIZ.length;
    var q = document.createElement("p");
    q.className = "quiz-q";
    q.textContent = item.q;
    var list = document.createElement("div");
    list.className = "quiz-options";
    var feedback = document.createElement("p");
    feedback.className = "quiz-feedback";
    feedback.setAttribute("role", "status");
    var next = document.createElement("button");
    next.type = "button";
    next.className = "btn btn-small quiz-next";
    next.hidden = true;
    next.textContent = quizStep === QUIZ.length - 1 ? "Voir mon résultat" : "Question suivante →";

    item.a.forEach(function (answer, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "quiz-option";
      b.textContent = answer;
      b.addEventListener("click", function () {
        list.querySelectorAll("button").forEach(function (x) { x.disabled = true; });
        var good = i === item.ok;
        if (good) quizScore++;
        b.classList.add(good ? "is-good" : "is-bad");
        list.children[item.ok].classList.add("is-good");
        feedback.textContent = (good ? "Bonne réponse ! " : "Raté… ") + item.why;
        next.hidden = false;
        next.focus();
      });
      list.appendChild(b);
    });
    next.addEventListener("click", function () {
      quizStep++;
      if (quizStep < QUIZ.length) renderQuestion();
      else showQuizEnd();
    });
    quizBody.appendChild(count);
    quizBody.appendChild(q);
    quizBody.appendChild(list);
    quizBody.appendChild(feedback);
    quizBody.appendChild(next);
    var firstOpt = list.querySelector("button");
    if (firstOpt) firstOpt.focus();
  }

  function showQuizEnd() {
    quizBody.innerHTML = "";
    quizEnd.hidden = false;
    var msg = quizScore === QUIZ.length ? "Parfait ! Vous êtes un·e véritable voyageur·se du temps."
            : quizScore >= 3 ? "Bravo ! Le futur peut compter sur vous."
            : "Le futur s'efface encore un peu… refaites la visite !";
    $("quiz-score").textContent = "Score : " + quizScore + " / " + QUIZ.length + ". " + msg;
    $("quiz-name").focus();
  }

  function startQuiz() {
    quizStep = 0; quizScore = 0;
    quizEnd.hidden = true;
    openModal(quizModal);
    renderQuestion();
  }
  document.addEventListener("tour:finished", function () {
    stopSpeaking();
    setTimeout(startQuiz, 700);
  });
  $("quiz-retry").addEventListener("click", function () {
    quizStep = 0; quizScore = 0;
    quizEnd.hidden = true;
    renderQuestion();
  });

  // --- Diplôme de la Nuit de l'Info (image PNG dessinée dans un canvas) ---
  $("quiz-diploma").addEventListener("click", function () {
    var name = $("quiz-name").value.trim() || "Participant·e anonyme";
    var c = document.createElement("canvas");
    c.width = 1400; c.height = 990;
    var g = c.getContext("2d");
    var grad = g.createLinearGradient(0, 0, 1400, 990);
    grad.addColorStop(0, "#0b1430"); grad.addColorStop(0.55, "#101c4a"); grad.addColorStop(1, "#05070d");
    g.fillStyle = grad; g.fillRect(0, 0, 1400, 990);
    g.strokeStyle = "#C9A55C"; g.lineWidth = 6; g.strokeRect(40, 40, 1320, 910);
    g.strokeStyle = "rgba(201,165,92,.45)"; g.lineWidth = 2; g.strokeRect(62, 62, 1276, 866);
    g.textAlign = "center";
    g.fillStyle = "#E4CB93"; g.font = "600 30px Georgia, serif";
    g.fillText("HUMANITÉ 2046 · LE MUSÉE DU TEMPS", 700, 170);
    g.fillStyle = "#ffffff"; g.font = "700 70px Georgia, serif";
    g.fillText("Diplôme de la Nuit de l'Info", 700, 290);
    g.fillStyle = "#C5CDDC"; g.font = "32px Georgia, serif";
    g.fillText("décerné à", 700, 380);
    g.fillStyle = "#4FD1E8"; g.font = "italic 700 66px Georgia, serif";
    g.fillText(name, 700, 480);
    g.fillStyle = "#C5CDDC"; g.font = "30px Georgia, serif";
    g.fillText("pour avoir traversé le Passé, le Présent et le Futur", 700, 575);
    g.fillText("et sauvé les souvenirs de 2046.", 700, 620);
    g.fillStyle = "#E4CB93"; g.font = "600 36px Georgia, serif";
    g.fillText("Score au quiz : " + quizScore + " / " + QUIZ.length, 700, 720);
    g.fillStyle = "#8A94A8"; g.font = "24px Georgia, serif";
    g.fillText("Nuit de l'Info 2026 · 20e édition · Signé : NOVA, guide venu de 2046", 700, 850);
    var link = document.createElement("a");
    link.download = "diplome-nuit-de-l-info-2026.png";
    link.href = c.toDataURL("image/png");
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast("Votre diplôme a été téléchargé. Félicitations !");
  });


  // ===================================================================
  // 9. CLAVIER
  //    Échap ferme d'abord la fenêtre ouverte (sans quitter la salle),
  //    et les flèches ne changent plus de salle pendant qu'on écrit.
  // ===================================================================
  function isEditable(el) {
    return el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  }
  window.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (intro && !intro.hidden) { e.stopPropagation(); finishIntro(true); return; }
      var modals = openModals();
      if (modals.length) { e.stopPropagation(); closeModal(modals[modals.length - 1]); return; }
      if (a11yPanel && !a11yPanel.hidden) { e.stopPropagation(); closeA11y(); return; }
      stopSpeaking();
    }
    if ((e.key === "ArrowLeft" || e.key === "ArrowRight") &&
        (isEditable(e.target) || openModals().length || (intro && !intro.hidden))) {
      e.stopPropagation();
    }
  }, true);
});
