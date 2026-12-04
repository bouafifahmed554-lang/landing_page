document.addEventListener("DOMContentLoaded", function () {
  "use strict";

  // =====================================================
  // 1. ELEMENTS PRINCIPAUX
  // =====================================================

  var body = document.body;
  var hall = document.getElementById("hall");

  var rooms = [
    document.getElementById("room-past"),
    document.getElementById("room-present"),
    document.getElementById("room-future")
  ];

  var worldButtons = document.querySelectorAll(".world-btn");
  var brandButton = document.getElementById("brand-btn");
  var entranceButton = document.getElementById("entrance-btn");
  var previousButton = document.getElementById("edge-prev");
  var nextButton = document.getElementById("edge-next");
  var veil = document.getElementById("veil");

  var currentWorld = -1;
  var currentZone = null;
  var worldNames = ["Past", "Present", "Future"];

  // =====================================================
  // 2. NAVIGATION
  // =====================================================

  function updateNavigation() {
    worldButtons.forEach(function (button) {
      var index = Number(button.getAttribute("data-world"));
      button.classList.toggle("active", index === currentWorld);
    });

    if (previousButton) {
      previousButton.classList.toggle("is-hidden", currentWorld <= 0);
    }

    if (nextButton) {
      nextButton.classList.toggle(
        "is-hidden",
        currentWorld < 0 || currentWorld >= 2
      );
    }

    var rail = document.getElementById("rail-cover");

    if (rail) {
      if (currentWorld === -1) {
        rail.style.width = "0%";
      } else if (currentWorld === 0) {
        rail.style.width = "33.33%";
      } else if (currentWorld === 1) {
        rail.style.width = "66.66%";
      } else {
        rail.style.width = "100%";
      }
    }
  }

  function closePlacards() {
    document.querySelectorAll(".placard").forEach(function (item) {
      item.classList.remove("open");
    });
  }

  function closeTour() {
    var tour = document.getElementById("tour");

    if (tour) {
      tour.hidden = true;
      tour.classList.remove("is-open");
    }
  }

  // =====================================================
  // 3. PASSAGE ENTRE LES SALLES
  // =====================================================

  function showWorld(index) {
    if (index < 0 || index > 2) return;

    if (veil) {
      veil.classList.add("on");
      veil.setAttribute(
        "data-tone",
        worldNames[index].toLowerCase()
      );
    }

    window.setTimeout(function () {
      if (hall) {
        hall.classList.add("is-away");
      }

      rooms.forEach(function (room, roomIndex) {
        if (!room) return;

        room.classList.remove("is-current");

        if (roomIndex === index) {
          room.classList.add("is-current");
        }

        var scroller = room.querySelector(".room-scroll");

        if (scroller) {
          scroller.scrollTop = 0;
        }
      });

      currentWorld = index;

      body.setAttribute(
        "data-view",
        worldNames[index].toLowerCase()
      );

      updateNavigation();
      closePlacards();

      window.setTimeout(function () {
        if (veil) {
          veil.classList.remove("on");
        }
      }, 180);

    }, 220);
  }

  function showHall() {
    if (veil) {
      veil.classList.add("on");
      veil.setAttribute("data-tone", "dark");
    }

    window.setTimeout(function () {
      rooms.forEach(function (room) {
        if (room) {
          room.classList.remove("is-current");
        }
      });

      if (hall) {
        hall.classList.remove("is-away");
      }

      currentWorld = -1;
      currentZone = null;

      body.setAttribute("data-view", "hall");

      updateNavigation();
      closePlacards();
      closeTour();
      hideHallPanel();

      window.setTimeout(function () {
        if (veil) {
          veil.classList.remove("on");
        }
      }, 180);

    }, 220);
  }

  worldButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      var index = Number(button.getAttribute("data-world"));
      showWorld(index);
    });
  });

  if (brandButton) {
    brandButton.addEventListener("click", showHall);
  }

  if (entranceButton) {
    entranceButton.addEventListener("click", showHall);
  }

  if (previousButton) {
    previousButton.addEventListener("click", function () {
      showWorld(currentWorld - 1);
    });
  }

  if (nextButton) {
    nextButton.addEventListener("click", function () {
      showWorld(currentWorld + 1);
    });
  }

  // =====================================================
  // 4. MAIN HALL : ZONES INTERACTIVES
  // =====================================================

  var zones = {
    past: {
      period: "PASSÉ · 2006–2025",
      title: "Les Galeries Historiques",
      challenge: "L'histoire de la technologie",
      text: "Voyagez à travers l'évolution de l'informatique, de la communication, de notre relation à la planète et de la mémoire numérique.",
      world: 0
    },

    present: {
      period: "PRÉSENT · 2026",
      title: "Une année qui fait avancer l'humanité",
      challenge: "Quatre événements internationaux",
      text: "Découvrez les grandes rencontres de 2026 consacrées à l'intelligence artificielle, à la robotique, à l'action climatique et à l'exploration spatiale.",
      world: 1
    },

    future: {
      period: "FUTUR · 2046",
      title: "L'Humanité, 2046",
      challenge: "Imaginer la prochaine ère",
      text: "Explorez des technologies imaginées, des environnements futurs et des idées qui pourraient transformer l'humanité.",
      world: 2
    },

    bridge: {
      period: "EXPÉRIENCE GUIDÉE",
      title: "Le Pont de l'innovation",
      challenge: "Passé → Présent → Futur",
      text: "Suivez un parcours qui part des technologies qui ont façonné notre passé, traverse les grands événements de 2026 et mène vers des futurs possibles.",
      world: -1
    }
  };

  var hotspots = document.querySelectorAll(".hs");

  var hallPanel = document.getElementById("hall-panel");
  var panelPeriod = document.getElementById("hp-period");
  var panelTitle = document.getElementById("hp-title");
  var panelChallenge = document.getElementById("hp-challenge");
  var panelText = document.getElementById("hp-text");
  var panelButton = document.getElementById("hp-btn");

  function hideHallPanel() {
    if (hallPanel) {
      hallPanel.classList.remove("visible");
    }

    hotspots.forEach(function (item) {
      item.classList.remove("is-active");
    });
  }

  function activateZone(name) {
    var zone = zones[name];

    if (!zone) return;

    currentZone = name;

    if (panelPeriod) {
      panelPeriod.textContent = zone.period;
    }

    if (panelTitle) {
      panelTitle.textContent = zone.title;
    }

    if (panelChallenge) {
      panelChallenge.textContent = zone.challenge;
    }

    if (panelText) {
      panelText.textContent = zone.text;
    }

    if (hallPanel) {
      hallPanel.classList.add("visible");
    }

    hotspots.forEach(function (item) {
      item.classList.toggle(
        "is-active",
        item.getAttribute("data-zone") === name
      );
    });
  }

  hotspots.forEach(function (hotspot) {
    var name = hotspot.getAttribute("data-zone");

    hotspot.addEventListener("mouseenter", function () {
      activateZone(name);
    });

    hotspot.addEventListener("focus", function () {
      activateZone(name);
    });

    hotspot.addEventListener("click", function () {
      activateZone(name);

      if (name === "bridge") {
        startTour();
      } else {
        showWorld(zones[name].world);
      }
    });

    hotspot.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        hotspot.click();
      }
    });
  });

  if (panelButton) {
    panelButton.addEventListener("click", function () {
      if (currentZone === "bridge") {
        startTour();
      } else if (currentZone && zones[currentZone]) {
        showWorld(zones[currentZone].world);
      }
    });
  }

  // =====================================================
  // 5. PAST : COLLECTIONS INTERACTIVES
  // =====================================================

  document.querySelectorAll(".history-toggle").forEach(function (button) {
    button.addEventListener("click", function () {
      var card = button.closest(".history-card");

      if (!card) return;

      var open = card.classList.toggle("expanded");

      button.setAttribute(
        "aria-expanded",
        open ? "true" : "false"
      );

      var symbol = button.querySelector("span");

      if (symbol) {
        symbol.textContent = open ? "－" : "＋";
      }
    });
  });

  // =====================================================
  // 6. FUTURE : PILIERS INTERACTIFS
  // =====================================================

  document.querySelectorAll(".pillar-btn").forEach(function (button) {
    button.addEventListener("click", function () {
      var pillar = button.parentElement;

      var open = pillar.classList.toggle("open");

      button.setAttribute(
        "aria-expanded",
        open ? "true" : "false"
      );
    });
  });

  // =====================================================
  // 7. FUTURE : GALERIE DES IDEES
  // =====================================================

  var ideaForm = document.getElementById("idea-form");
  var ideaText = document.getElementById("idea-text");
  var ideaCount = document.getElementById("idea-count");
  var ideaGallery = document.getElementById("idea-gallery");
  var ideaMessage = document.getElementById("idea-msg");
  var clearIdeasButton = document.getElementById("idea-clear");

  var storageKey = "humanity2046-ideas";

  function getIdeas() {
    try {
      var saved = localStorage.getItem(storageKey);

      return saved ? JSON.parse(saved) : [];

    } catch (error) {
      return [];
    }
  }

  function saveIdeas(ideas) {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify(ideas)
      );

    } catch (error) {
      if (ideaMessage) {
        ideaMessage.textContent =
          "Votre navigateur n'a pas pu enregistrer cette idée.";
      }
    }
  }

  function displayIdeas() {
    if (!ideaGallery) return;

    ideaGallery.innerHTML = "";

    var ideas = getIdeas();

    ideas.forEach(function (idea) {
      var item = document.createElement("li");

      item.textContent = idea;

      ideaGallery.appendChild(item);
    });

    if (clearIdeasButton) {
      clearIdeasButton.hidden = ideas.length === 0;
    }
  }

  if (ideaText && ideaCount) {
    ideaText.addEventListener("input", function () {
      ideaCount.textContent =
        ideaText.value.length + " / 160";
    });
  }

  if (ideaForm) {
    ideaForm.addEventListener("submit", function (event) {
      event.preventDefault();

      var idea = ideaText.value.trim();

      if (idea.length < 5) {
        if (ideaMessage) {
          ideaMessage.textContent =
            "Merci de décrire votre idée un peu plus en détail.";
        }

        return;
      }

      var ideas = getIdeas();

      ideas.push(idea);

      saveIdeas(ideas);

      ideaText.value = "";

      if (ideaCount) {
        ideaCount.textContent = "0 / 160";
      }

      if (ideaMessage) {
        ideaMessage.textContent =
          "Votre idée a été ajoutée à votre galerie personnelle !";
      }

      displayIdeas();
    });
  }

  if (clearIdeasButton) {
    clearIdeasButton.addEventListener("click", function () {
      localStorage.removeItem(storageKey);

      displayIdeas();

      if (ideaMessage) {
        ideaMessage.textContent =
          "Votre galerie a été vidée.";
      }
    });
  }

  displayIdeas();

  // =====================================================
  // 8. INNOVATION BRIDGE : VISITE GUIDEE
  // =====================================================

  var tour = document.getElementById("tour");
  var tourKicker = document.getElementById("tour-kicker");
  var tourTitle = document.getElementById("tour-title");
  var tourText = document.getElementById("tour-text");

  var tourBack = document.getElementById("tour-back");
  var tourNext = document.getElementById("tour-next");
  var tourExit = document.getElementById("tour-exit");

  var tourIndex = 0;

  var tourStations = [
    {
      world: 0,
      kicker: "ÉTAPE 01 · PASSÉ",
      title: "Les origines de l'innovation numérique",
      text: "Découvrez comment l'informatique, la communication et la technologie ont changé la vie humaine, des débuts de l'ère numérique à aujourd'hui."
    },

    {
      world: 1,
      kicker: "ÉTAPE 02 · PRÉSENT",
      title: "Un monde qui se rencontre en 2026",
      text: "Découvrez quatre événements internationaux où l'on s'est réuni pour faire progresser l'IA, la robotique, l'action climatique et l'exploration spatiale."
    },

    {
      world: 2,
      kicker: "ÉTAPE 03 · FUTUR",
      title: "Imaginez le monde de 2046",
      text: "Imaginez maintenant comment les innovations d'aujourd'hui pourraient inspirer les technologies et les expériences humaines de demain."
    }
  ];

  function displayTourStation() {
    var station = tourStations[tourIndex];

    if (tourKicker) {
      tourKicker.textContent = station.kicker;
    }

    if (tourTitle) {
      tourTitle.textContent = station.title;
    }

    if (tourText) {
      tourText.textContent = station.text;
    }

    document.querySelectorAll(".tour-dot").forEach(function (dot, index) {
      dot.classList.toggle(
        "active",
        index === tourIndex
      );
    });

    if (tourBack) {
      tourBack.disabled = tourIndex === 0;
    }

    if (tourNext) {
      tourNext.textContent =
        tourIndex === 2 ? "Terminer la visite" : "Étape suivante →";
    }
    // Signal pour extras.js (narration du guide NOVA)
    document.dispatchEvent(new CustomEvent("tour:station", { detail: station }));
  }

  function startTour() {
    tourIndex = 0;

    if (tour) {
      tour.hidden = false;
      tour.classList.add("is-open");
    }

    showWorld(0);
    displayTourStation();
  }

  if (tourBack) {
    tourBack.addEventListener("click", function () {
      if (tourIndex > 0) {
        tourIndex--;

        showWorld(tourStations[tourIndex].world);

        displayTourStation();
      }
    });
  }

  if (tourNext) {
    tourNext.addEventListener("click", function () {
      if (tourIndex < 2) {
        tourIndex++;

        showWorld(tourStations[tourIndex].world);

        displayTourStation();

      } else {
        closeTour();
        showHall();
        // Signal pour extras.js (quiz et diplôme de fin de visite)
        document.dispatchEvent(new CustomEvent("tour:finished"));
      }
    });
  }

  if (tourExit) {
    tourExit.addEventListener("click", closeTour);
  }

  document.querySelectorAll(".js-start-tour, .station").forEach(function (button) {
    button.addEventListener("click", startTour);
  });

  // =====================================================
  // 9. CLAVIER
  // =====================================================

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      closePlacards();
      closeTour();

      if (currentWorld >= 0) {
        showHall();
      } else {
        hideHallPanel();
      }
    }

    if (event.key === "ArrowRight" && currentWorld >= 0) {
      showWorld(Math.min(2, currentWorld + 1));
    }

    if (event.key === "ArrowLeft" && currentWorld >= 0) {
      showWorld(Math.max(0, currentWorld - 1));
    }
  });

  // =====================================================
  // 10. INITIALISATION
  // =====================================================

  rooms.forEach(function (room) {
    if (room) {
      room.classList.remove("is-current");
    }
  });

  if (hall) {
    hall.classList.remove("is-away");
  }

  body.setAttribute("data-view", "hall");

  updateNavigation();

  console.log("Le musée HUMANITÉ 2046 est prêt !");

});