"use strict";
(() => {
  const one = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const pad = number => String(number).padStart(2, "0");
  const wrap = (index, count) => (index + count) % count;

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
    if (!menu.contains(event.target)) setMenu(false);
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

  // Featured shots change only on request. The old photo stays until its replacement loads.
  const slides = site.featured;
  // A featured file stays exclusive to the slideshow, even if added to both lists.
  const featuredFiles = new Set(slides.map(slide => slide.file));
  const portfolio = site.photos.filter(photo => !featuredFiles.has(photo.file));
  const hero = one(".hero");
  const art = one("#hero-art");
  let currentSlide = 0;
  let requestId = 0;
  one("#slide-count").textContent = pad(slides.length);
  one(".slider-controls").hidden = slides.length < 2;
  function changeSlide(step) {
    if (!slides.length) return;
    currentSlide = wrap(currentSlide + step, slides.length);
    const slide = slides[currentSlide];
    const request = ++requestId;
    const image = photoImage(slide, "(max-width: 760px) 100vw, 95vw", "high");
    image.style.setProperty("--width", slide.frameWidth || "65%");
    image.style.setProperty("--position", slide.position || "center");
    image.style.setProperty("--mobile", slide.mobile || "center");
    image.style.setProperty("--zoom", slide.zoom || 1);
    const show = () => {
      if (request !== requestId) return;
      const old = art.lastElementChild;
      art.append(image);
      if (old) {
        image.classList.add("enter");
        old.classList.add("leave");
        setTimeout(() => old.remove(), 650);
      }
      one("#current-slide").textContent = pad(currentSlide + 1);
      one(".track").style.setProperty("--progress", (currentSlide + 1) / slides.length);
      one("#slide-notice").textContent = `Photo ${currentSlide + 1} of ${slides.length}. ${slide.alt}`;
    };
    if (!art.firstElementChild) show();
    else image.decode().then(show).catch(() => {
      if (request === requestId) one("#slide-notice").textContent = "This photograph could not be loaded.";
    });
  }
  changeSlide(0);
  hero.querySelector(".previous").addEventListener("click", () => changeSlide(-1));
  hero.querySelector(".next").addEventListener("click", () => changeSlide(1));
  enableSwipe(hero, changeSlide);

  const gallery = one("#gallery");
  const filters = all("[data-filter]");
  const lightbox = one(".lightbox");
  const preview = one("#preview-photo");
  const narrowGallery = matchMedia("(max-width: 760px)");
  let visible = [];
  let photoIndex = 0;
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
      tile.addEventListener("click", () => {
        photoIndex = index;
        lightbox.showModal();
        showPhoto(0);
      });
      gallery.append(tile);
    });
    one("#gallery-notice").textContent = category + " — " + visible.length + (visible.length === 1 ? " photograph" : " photographs");
  }
  filters.forEach(button => button.addEventListener("click", () => filterPhotos(button.dataset.filter)));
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
    if (step && visible.length === 1) return;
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
  lightbox.querySelector(".dismiss").addEventListener("click", () => lightbox.close());
  lightbox.addEventListener("keydown", event => {
    if (event.key === "ArrowRight") showPhoto(1);
    if (event.key === "ArrowLeft") showPhoto(-1);
  });
  lightbox.addEventListener("click", event => {
    if (event.target === lightbox || event.target === preview) lightbox.close();
  });
  lightbox.addEventListener("close", () => {
    preview.replaceChildren();
    preview.style.backgroundImage = "";
    if (document.activeElement === document.body) gallery.children[photoIndex]?.focus();
  });
  enableSwipe(preview, showPhoto);
  one(".about-image").append(photoImage(site.aboutImage, "(max-width: 760px) 100vw, 42vw", "low"));
  highlightNavigation();
})();
