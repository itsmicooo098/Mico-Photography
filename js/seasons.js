"use strict";

(() => {
  const scene = document.querySelector(".seasonal-scene");
  const toggle = document.querySelector(".seasonal-toggle");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const monthInBucharest = new Intl.DateTimeFormat("en", {
    timeZone: "Europe/Bucharest", month: "numeric"
  });
  const calendar = [
    "winter", "winter", "spring", "spring", "spring", "summer",
    "summer", "summer", "autumn", "autumn", "autumn", "winter"
  ];
  const particles = {
    winter: { count: 18, size: [1.5, 4], duration: [13, 24], opacity: [.28, .64] },
    spring: { count: 8, size: [4, 8], duration: [19, 30], opacity: [.23, .5] },
    autumn: { count: 9, size: [5, 11], duration: [19, 30], opacity: [.28, .53] }
  };
  const preference = "mico-seasonal-effects";
  let enabled = true;
  let renderedSeason;

  try { enabled = localStorage.getItem(preference) !== "off"; }
  catch { /* The switch still works when storage is unavailable. */ }

  function paint() {
    const season = calendar[Number(monthInBucharest.format(new Date())) - 1];
    const animate = enabled && !reduceMotion.matches;
    const state = season + (animate ? "-moving" : "-still");
    scene.dataset.season = season;
    scene.hidden = !enabled;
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

  let inView = true;
  function syncMotion() {
    scene.dataset.paused = String(document.hidden || !inView);
  }
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncMotion();
    });
    observer.observe(document.querySelector(".hero"));
  }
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
