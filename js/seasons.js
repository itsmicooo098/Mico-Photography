"use strict";

(() => {
  const scene = document.querySelector(".seasonal-scene");
  const trim = document.querySelector(".seasonal-trim");
  const toggle = document.querySelector(".seasonal-toggle");
  const navigation = document.querySelector("#navigation");
  const toggleHome = toggle.parentElement;
  const mobileNavigation = matchMedia("(max-width: 920px)");

  // Relocate the same button rather than duplicate its state or listeners.
  function placeToggle() {
    if (!navigation) return;
    const destination = mobileNavigation.matches ? navigation : toggleHome;
    if (toggle.parentElement !== destination) destination.append(toggle);
  }
  mobileNavigation.addEventListener("change", placeToggle);
  placeToggle();
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const dateInBucharest = new Intl.DateTimeFormat("en", {
    timeZone: "Europe/Bucharest", month: "numeric", day: "numeric"
  });
  const calendar = [
    "winter", "winter", "spring", "spring", "spring", "summer",
    "summer", "summer", "autumn", "autumn", "autumn", "winter"
  ];
  const particles = {
    winter: { count: 26, size: [1.5, 4], duration: [13, 24], opacity: [.28, .64] },
    spring: { count: 16, size: [4, 8], duration: [19, 30], opacity: [.23, .5] },
    autumn: { count: 14, size: [7, 15], duration: [19, 32], opacity: [.4, .73] },
    christmas: { count: 36, size: [2, 6], duration: [13, 27], opacity: [.34, .78] },
    halloween: { count: 14, size: [2, 5], duration: [21, 33], opacity: [.22, .61] }
  };
  const preference = "mico-seasonal-effects";
  let enabled = true;
  let renderedSeason;

  try { enabled = localStorage.getItem(preference) !== "off"; }
  catch { /* The switch still works when storage is unavailable. */ }

  function currentSeason() {
    const parts = dateInBucharest.formatToParts(new Date());
    const month = Number(parts.find(part => part.type === "month").value);
    const day = Number(parts.find(part => part.type === "day").value);
    if (month === 12 || (month === 1 && day <= 6)) return "christmas";
    if ((month === 10 && day >= 20) || (month === 11 && day <= 2)) return "halloween";
    return calendar[month - 1];
  }

  function paint() {
    const season = currentSeason();
    const animate = enabled && !reduceMotion.matches;
    const state = season + (animate ? "-moving" : "-still");
    if (enabled) document.documentElement.dataset.season = season;
    else delete document.documentElement.dataset.season;
    scene.hidden = !animate;
    trim.hidden = !enabled || !["christmas", "halloween"].includes(season);
    toggle.setAttribute("aria-pressed", String(enabled));

    if (renderedSeason === state) return;
    renderedSeason = state;
    scene.replaceChildren();
    const settings = particles[season];
    if (!animate || !settings) return;

    const fragment = document.createDocumentFragment();
    const between = (min, max) => min + Math.random() * (max - min);
    for (let index = 0; index < settings.count; index++) {
      const particle = document.createElement("span");
      const sway = between(-30, 30);
      const duration = between(...settings.duration);
      const position = (index + Math.random()) / settings.count;
      particle.className = "seasonal-particle";
      particle.style.setProperty("--start", (4 + position * 91) + "%");
      particle.style.setProperty("--size", between(...settings.size) + "px");
      particle.style.setProperty("--duration", duration + "s");
      particle.style.setProperty("--delay", (-duration * Math.random()) + "s");
      particle.style.setProperty("--sway", sway + "px");
      particle.style.setProperty("--end", (sway * 1.65) + "px");
      particle.style.setProperty("--angle", between(0, 180) + "deg");
      particle.style.setProperty("--strength", between(...settings.opacity));
      fragment.append(particle);
    }
    scene.append(fragment);
  }


  function syncMotion() {
    scene.dataset.paused = String(document.hidden);
  }
  window.addEventListener("storage", event => {
    if (event.key !== preference && event.key !== null) return;
    enabled = event.newValue !== "off";
    paint();
  });
  document.addEventListener("visibilitychange", () => {
    syncMotion();
    if (!document.hidden) paint();
  });
  window.addEventListener("pageshow", paint);
  reduceMotion.addEventListener("change", paint);
  toggle.addEventListener("click", () => {
    enabled = !enabled;
    try { localStorage.setItem(preference, enabled ? "on" : "off"); }
    catch { /* Keep the choice for this page visit. */ }
    paint();
  });

  paint();
  syncMotion();
  toggle.hidden = false;
  window.setInterval(paint, 60_000);
})();
