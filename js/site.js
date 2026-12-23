"use strict";
(() => {
  const one = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const pad = number => String(number).padStart(2, "0");
  const wrap = (index, count) => (index + count) % count;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const easeOut = "cubic-bezier(.2,.72,.24,1)";
  const canAnimate = typeof Element.prototype.animate === "function";

  // Content stays in its final position if animations are unsupported or turned off.
  const effects = new Set();
  function animate(element, frames, duration, delay = 0) {
    if (reduced.matches || !canAnimate) return;
    const effect = element.animate(frames, { duration, delay, easing: easeOut, fill: "backwards" });
    effects.add(effect);
    effect.oncancel = effect.onfinish = () => effects.delete(effect);
    return effect;
  }
  reduced.addEventListener("change", () => {
    if (reduced.matches) effects.forEach(effect => effect.finish());
  });

  // Navigation stays in sync with both scroll position and fragment links.
  const header = one(".site-header");
  const menu = one(".menu");
  const links = all("#navigation a");
  const sections = links.map(link => one(link.hash));

  function setMenu(open) {
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    header.classList.toggle("open", open);
  }
  menu.addEventListener("click", () => setMenu(!header.classList.contains("open")));
  document.addEventListener("click", event => {
    if (!menu.contains(event.target) && !event.target.closest(".seasonal-toggle")) setMenu(false);
  });
  document.addEventListener("focusin", event => {
    if (!header.contains(event.target)) setMenu(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && header.classList.contains("open")) {
      setMenu(false);
      menu.focus();
    }
  });
  matchMedia("(min-width: 921px)").addEventListener("change", () => setMenu(false));

  let activeSection = -1;
  function highlightNavigation() {
    const threshold = header.offsetHeight + Math.min(innerHeight * 0.22, 160);
    let current = 0;
    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= threshold) current = index;
    });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) {
      current = sections.length - 1;
    }
    if (current === activeSection) return;
    activeSection = current;
    links.forEach((link, index) => {
      if (index === current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  window.addEventListener("scroll", highlightNavigation, { passive: true });
  window.addEventListener("resize", highlightNavigation);

  one("#year").textContent = new Date().getFullYear();

  function photoImage(photo, sizes = "", priority = "auto") {
    const img = new Image();
    const src = "assets/images/" + photo.file;
    const pair = !photo.file.includes(".");
    img.alt = photo.alt;
    img.decoding = "async";
    img.fetchPriority = priority;
    if (priority === "low") img.loading = "lazy";
    if (pair && sizes) {
      img.sizes = sizes;
      img.srcset = src + "-800.webp 800w, " + src + ".webp " + (photo.width || 2000) + "w";
    }
    img.src = pair ? src + ".webp" : src;
    return img;
  }

  // A swipe must be mostly horizontal, leaving vertical scrolling intact.
  function enableSwipe(element, step) {
    let start;
    element.addEventListener("touchstart", event => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    }, { passive: true });
    element.addEventListener("touchend", event => {
      if (!start) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - start.clientX;
      const dy = end.clientY - start.clientY;
      if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.5)) step(dx > 0 ? -1 : 1);
      start = null;
    }, { passive: true });
  }

  // Keep the previous photograph in place until the next one has decoded.
  const slides = site.featured;
  // A featured file stays exclusive to the slideshow, even if added to both lists.
  const featuredFiles = new Set(slides.map(slide => slide.file));
  const portfolio = site.photos.filter(photo => !featuredFiles.has(photo.file));
  const hero = one(".hero");
  const art = one("#hero-art");
  const playback = one(".playback");
  const progress = one(".track span");
  const slideNotice = one("#slide-notice");
  const allowRotation = canAnimate && slides.length > 1 && "IntersectionObserver" in window;
  let playing = allowRotation && !reduced.matches && !navigator.connection?.saveData;
  let inView = false;
  let clock, drift;
  let currentSlide = 0;
  let displayedSlide = 0;
  let requestId = 0;
  one("#slide-count").textContent = pad(slides.length);
  one(".slider-controls").hidden = slides.length < 2;

  // The progress line is the clock. Pausing it also freezes the camera movement.
  function updatePlayback() {
    playback.hidden = !allowRotation || reduced.matches;
    playback.classList.toggle("playing", playing);
    playback.setAttribute("aria-label", playing ? "Pause slideshow" : "Play slideshow");
    slideNotice.setAttribute("aria-live", playing ? "off" : "polite");
    const running = playing && inView && !document.hidden;
    for (const effect of [clock, drift]) {
      if (!effect) continue;
      if (running) effect.play();
      else effect.pause();
    }
  }
  function startCycle() {
    if (!playing || !art.lastElementChild) return;
    const image = art.lastElementChild.querySelector("img");
    const timing = { duration: 9000, fill: "both" };
    clock = progress.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], timing);
    drift = image.animate([{ scale: "1" }, { scale: "1.055" }], { ...timing, easing: "ease-in-out" });
    clock.onfinish = () => {
      if (playing && inView && !document.hidden) changeSlide(1, true);
    };
    updatePlayback();
  }
  function stopRotation() {
    playing = false;
    updatePlayback();
  }
  playback.addEventListener("click", () => {
    if (playing) return stopRotation();
    playing = true;
    if (clock) updatePlayback();
    else startCycle();
  });
  if (allowRotation) {
    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= .2;
      updatePlayback();
    }, { threshold: .2 });
    visibility.observe(art);
    document.addEventListener("visibilitychange", updatePlayback);
    hero.addEventListener("focusin", event => {
      if (event.target !== playback && event.target.matches(":focus-visible")) stopRotation();
    });
    reduced.addEventListener("change", stopRotation);
  }
  updatePlayback();

  function changeSlide(step, automatic = false) {
    if (!slides.length) return;
    if (step && !automatic) stopRotation();
    const nextSlide = wrap(currentSlide + step, slides.length);
    if (!automatic) currentSlide = nextSlide;
    const slide = slides[nextSlide];
    const request = ++requestId;
    const image = photoImage(slide, "(max-width: 760px) 100vw, 95vw", "high");
    image.style.setProperty("--width", slide.frameWidth || "65%");
    image.style.setProperty("--position", slide.position || "center");
    image.style.setProperty("--mobile", slide.mobile || "center");
    image.style.setProperty("--zoom", slide.zoom || 1);
    const show = () => {
      if (request !== requestId) return;
      if (automatic && (!playing || !inView || document.hidden)) return;
      currentSlide = nextSlide;
      if (clock) {
        clock.onfinish = null;
        clock.cancel();
        clock = null;
        // Freeze the outgoing frame at its current magnification.
        const outgoing = art.lastElementChild.querySelector("img");
        outgoing.style.scale = getComputedStyle(outgoing).scale;
        drift.cancel();
        drift = null;
      }
      const old = art.lastElementChild;
      const frame = document.createElement("div");
      frame.className = "slide";
      frame.append(image);
      if (art.childElementCount > 1) art.firstElementChild.remove();
      art.append(frame);
      if (old) {
        old.setAttribute("aria-hidden", "true");
        old.getAnimations?.().forEach(effect => effect.finish());
        const from = step > 0 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)";
        const wipe = animate(frame, [
          { clipPath: from, transform: "scale(1.055)" },
          { clipPath: "inset(0 0 0 0)", transform: "none" }
        ], 920);
        if (wipe) {
          wipe.addEventListener("finish", () => old.remove(), { once: true });
        } else old.remove();
        animate(one("#current-slide"), [{ opacity: 0, transform: "translateY(45%)" }, { opacity: 1, transform: "none" }], 440);
      }
      displayedSlide = currentSlide;
      one("#current-slide").textContent = pad(currentSlide + 1);
      progress.style.transform = "scaleX(" + (currentSlide + 1) / slides.length + ")";
      slideNotice.textContent = `Photo ${currentSlide + 1} of ${slides.length}. ${slide.alt}`;
      startCycle();
    };
    if (!art.firstElementChild) show();
    else image.decode().then(show).catch(() => {
      if (request !== requestId) return;
      currentSlide = displayedSlide;
      stopRotation();
      slideNotice.textContent = "This photograph could not be loaded.";
    });
  }
  changeSlide(0);
  hero.querySelector(".previous").addEventListener("click", () => changeSlide(-1));
  hero.querySelector(".next").addEventListener("click", () => changeSlide(1));
  enableSwipe(hero, changeSlide);

  // Reveal each row once. No hidden defaults, so deep links and focus always work.
  const reveal = "IntersectionObserver" in window && canAnimate
    ? new IntersectionObserver(entries => {
      let rowTop = -Infinity;
      let delay = 0;
      for (const { target, isIntersecting, boundingClientRect: rect } of entries) {
        if (!isIntersecting) continue;
        reveal.unobserve(target);
        if (reduced.matches || rect.top < header.offsetHeight || target.matches(":focus-within")) continue;
        delay = Math.abs(rect.top - rowTop) < 6 ? Math.min(delay + 65, 195) : 0;
        rowTop = rect.top;
        if (target.matches(".tile, .about-image")) {
          animate(target, [
            { opacity: .15, clipPath: "inset(0 0 42% 0)" },
            { opacity: 1, clipPath: "inset(0 0 0 0)" }
          ], 780, delay);
          if (target.matches(".tile")) {
            animate(target.querySelector("img"), [{ scale: 1.075 }, { scale: 1 }], 990, delay);
          }
        } else {
          animate(target, [
            { opacity: .12, transform: "translateY(19px)" },
            { opacity: 1, transform: "none" }
          ], 670, delay);
        }
      }
    }, { rootMargin: "0px 0px 24px" }) : null;
  for (const element of all(".section-head, #service-title, .service-columns > div, .about-grid > *, .contact-grid > div, #inquiry > h3, .footer-top")) {
    reveal?.observe(element);
  }

  const gallery = one("#gallery");
  const filters = all("[data-filter]");
  const lightbox = one(".lightbox");
  const preview = one("#preview-photo");
  const narrowGallery = matchMedia("(max-width: 760px)");
  const hover = matchMedia("(hover: hover) and (pointer: fine)");
  let visible = [];
  let photoIndex = 0;
  let closing;
  function filterPhotos(category) {
    visible = portfolio.filter(photo => category === "All" || photo.category === category);
    // On small screens the two narrow photos sit above the wide one.
    // Match DOM, focus and preview order to what the visitor sees.
    if (category === "All" && narrowGallery.matches) {
      for (let i = 1; i + 1 < visible.length; i += 6) {
        [visible[i], visible[i + 1]] = [visible[i + 1], visible[i]];
      }
    }
    filters.forEach(button => button.setAttribute("aria-pressed", String(category === button.dataset.filter)));
    gallery.dataset.filter = category;
    for (const tile of gallery.children) reveal?.unobserve(tile);
    gallery.replaceChildren();
    visible.forEach((photo, index) => {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "tile";
      tile.setAttribute("aria-haspopup", "dialog");
      tile.setAttribute("aria-label", "View photo. " + photo.alt);
      const img = photoImage(photo, "auto, (max-width: 760px) 90vw, 45vw", "low");
      img.style.objectPosition = photo.position || "center";
      tile.append(img);
      tile.insertAdjacentHTML("beforeend", '<svg class="icon tile-expand" aria-hidden="true"><use href="#expand"/></svg>');
      // Pan within the extra area of the zoomed photograph, never the button itself.
      tile.addEventListener("pointermove", event => {
        if (reduced.matches || !hover.matches) return;
        const bounds = tile.getBoundingClientRect();
        const pan = fraction => ((.5 - fraction) * 5).toFixed(2) + "%";
        img.style.setProperty("--pan-x", pan((event.clientX - bounds.left) / bounds.width));
        img.style.setProperty("--pan-y", pan((event.clientY - bounds.top) / bounds.height));
      });
      tile.addEventListener("pointerleave", () => {
        img.style.removeProperty("--pan-x");
        img.style.removeProperty("--pan-y");
      });
      tile.addEventListener("click", () => {
        photoIndex = index;
        lightbox.showModal();
        showPhoto(0);
        const source = tile.getBoundingClientRect();
        const frame = preview.getBoundingClientRect();
        const x = source.left + source.width / 2 - frame.left - frame.width / 2;
        const y = source.top + source.height / 2 - frame.top - frame.height / 2;
        const scale = Math.min(source.width / frame.width, source.height / frame.height, 1);
        animate(preview, [
          { transform: `translate(${x}px, ${y}px) scale(${scale})`, opacity: .45 },
          { transform: "none", opacity: 1 }
        ], 520);
      });
      gallery.append(tile);
      reveal?.observe(tile);
    });
    one("#gallery-notice").textContent = category + " — " + visible.length + (visible.length === 1 ? " photograph" : " photographs");
  }
  filters.forEach(button => button.addEventListener("click", () => {
    if (gallery.dataset.filter !== button.dataset.filter) filterPhotos(button.dataset.filter);
  }));
  filterPhotos("All");
  narrowGallery.addEventListener("change", () => {
    if (gallery.dataset.filter !== "All") return;
    const focused = visible[Array.from(gallery.children).indexOf(document.activeElement)];
    const displayed = visible[photoIndex];
    filterPhotos("All");
    if (lightbox.open) {
      photoIndex = visible.indexOf(displayed);
      showPhoto(0);
    } else if (focused) gallery.children[visible.indexOf(focused)].focus({ preventScroll: true });
  });

  function showPhoto(step) {
    if (closing || (step && visible.length === 1)) return;
    preview.getAnimations?.().forEach(effect => effect.cancel());
    if (step) {
      animate(preview, [
        { transform: `translateX(${step * 32}px)`, opacity: .28 },
        { transform: "none", opacity: 1 }
      ], 440);
    }
    photoIndex = wrap(photoIndex + step, visible.length);
    const photo = visible[photoIndex];
    const image = photoImage(photo, "", "high");
    const thumbnail = gallery.children[photoIndex].querySelector("img");
    // Keep the cached gallery image on screen as the larger file decodes.
    preview.style.backgroundImage = thumbnail.currentSrc ? 'url("' + thumbnail.currentSrc + '")' : "";
    preview.replaceChildren(image);
    image.addEventListener("animationend", () => {
      if (image.isConnected) preview.style.backgroundImage = "";
    }, { once: true });
    image.decode().then(() => {
      if (image.isConnected) image.classList.add("enter");
    }).catch(() => {
      if (image.isConnected) one("#preview-error").textContent = "Full resolution unavailable";
    });
    one("#preview-count").textContent = pad(photoIndex + 1) + " / " + pad(visible.length);
    one("#preview-error").textContent = "";
    one("#preview-notice").textContent = `Photo ${photoIndex + 1} of ${visible.length}. ${photo.alt}`;
    lightbox.querySelectorAll(".previous, .next").forEach(button => button.hidden = visible.length < 2);
    // Warm up the next photograph only while browsing at full resolution.
    if (visible.length > 1 && !navigator.connection?.saveData) {
      const next = visible[wrap(photoIndex + (step || 1), visible.length)];
      image.addEventListener("load", () => {
        if (image.isConnected) photoImage(next);
      });
    }
  }
  lightbox.querySelector(".previous").addEventListener("click", () => showPhoto(-1));
  lightbox.querySelector(".next").addEventListener("click", () => showPhoto(1));
  function dismissPhoto() {
    if (closing) return;
    closing = animate(lightbox, [{ opacity: getComputedStyle(lightbox).opacity }, { opacity: 0 }], 230);
    if (!closing) return lightbox.close();
    closing.effect.updateTiming({ fill: "forwards" });
    closing.addEventListener("finish", () => lightbox.close(), { once: true });
  }
  lightbox.querySelector(".dismiss").addEventListener("click", dismissPhoto);
  lightbox.addEventListener("cancel", event => {
    event.preventDefault();
    dismissPhoto();
  });
  lightbox.addEventListener("keydown", event => {
    if (event.key === "ArrowRight") showPhoto(1);
    if (event.key === "ArrowLeft") showPhoto(-1);
  });
  lightbox.addEventListener("click", event => {
    if (event.target === lightbox || event.target === preview) dismissPhoto();
  });
  lightbox.addEventListener("close", () => {
    closing?.cancel();
    closing = null;
    preview.getAnimations?.().forEach(effect => effect.cancel());
    preview.replaceChildren();
    preview.style.backgroundImage = "";
    if (document.activeElement === document.body) gallery.children[photoIndex]?.focus();
  });
  enableSwipe(preview, showPhoto);
  one(".about-image").append(photoImage(site.aboutImage, "(max-width: 760px) 100vw, 42vw", "low"));
  highlightNavigation();
})();
