// Interacciones ligeras compartidas por todas las páginas de NMO Records.
document.documentElement.classList.add("js");
const year = document.querySelector("#year");
if (year) year.textContent = new Date().getFullYear();

// El trazo superior sigue el avance de lectura sin animar elementos por segundo.
const scrollProgress = document.querySelector(".scroll-progress");
const serviceTimeline = document.querySelector(".service-timeline");
const pinnedHero = document.querySelector('body[data-page="inicio"] .hero');
const pinnedHeroContent = pinnedHero?.querySelector(".hero-content");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const mobileViewport = window.matchMedia("(max-width: 1100px)");
if (scrollProgress) {
  let scrollTick = false;
  const updateScrollProgress = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
    scrollProgress.style.setProperty("--scroll-progress", String(progress));
    scrollProgress.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
    if (serviceTimeline) {
      const timelineRect = serviceTimeline.getBoundingClientRect();
      const viewportMarker = window.innerHeight * 0.62;
      const timelineProgress = Math.max(0, Math.min(1, (viewportMarker - timelineRect.top) / timelineRect.height));
      serviceTimeline.style.setProperty("--timeline-progress", String(timelineProgress));
    }
    if (pinnedHeroContent && !reducedMotion.matches && !mobileViewport.matches) {
      const fadeProgress = Math.min(1, Math.max(0, window.scrollY / Math.max(1, window.innerHeight * 0.82)));
      pinnedHeroContent.style.setProperty("--hero-fade", String(1 - fadeProgress));
      pinnedHeroContent.style.setProperty("--hero-lift", String(-42 * fadeProgress) + "px");
    } else if (pinnedHeroContent) {
      pinnedHeroContent.style.removeProperty("--hero-fade");
      pinnedHeroContent.style.removeProperty("--hero-lift");
    }
    scrollTick = false;
  };
  const requestScrollUpdate = () => {
    if (scrollTick) return;
    scrollTick = true;
    window.requestAnimationFrame(updateScrollProgress);
  };
  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", requestScrollUpdate, { passive: true });
  updateScrollProgress();
}

// El menú solo se expande en pantallas pequeñas y se cierra al elegir una ruta.
const topbar = document.querySelector(".topbar");
const menuButton = document.querySelector(".menu");
const contactLink = document.querySelector(".contact-link");
if (contactLink && document.querySelector("#contacto")) contactLink.setAttribute("href", "#contacto");

if (topbar && menuButton) {
  const menuLabel = (open) => {
    const labels = window.NMOI18n?.ui();
    return open ? (labels?.close || "Cerrar menú") : (labels?.open || "Abrir menú");
  };
  const syncMenuLabel = () => menuButton.setAttribute("aria-label", menuLabel(topbar.classList.contains("nav-open")));
  menuButton.addEventListener("click", () => {
    const isOpen = topbar.classList.toggle("nav-open");
    menuButton.classList.toggle("is-open", isOpen);
    menuButton.setAttribute("aria-expanded", String(isOpen));
    syncMenuLabel();
  });
  const closeMenu = () => {
    topbar.classList.remove("nav-open");
    menuButton.classList.remove("is-open");
    menuButton.setAttribute("aria-expanded", "false");
    syncMenuLabel();
  };
  topbar.querySelectorAll("nav a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });
  contactLink?.addEventListener("click", closeMenu);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && topbar.classList.contains("nav-open")) {
      closeMenu();
      menuButton.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (!topbar.contains(event.target) && topbar.classList.contains("nav-open")) closeMenu();
  });
  window.addEventListener("nmo:languagechange", syncMenuLabel);
}

// Los tres pasos de Inicio se abren bajo demanda, sin cargar texto de más en la vista.
const serviceTriggers = [...document.querySelectorAll(".service-trigger")];
const hoverCards = window.matchMedia("(hover: hover) and (pointer: fine)");
function setServiceCard(trigger, open) {
  serviceTriggers.forEach((other) => {
    const selected = other === trigger && open;
    const panel = document.getElementById(other.getAttribute("aria-controls"));
    other.setAttribute("aria-expanded", String(selected));
    other.closest(".service-card")?.classList.toggle("is-open", selected);
    if (panel) {
      panel.setAttribute("aria-hidden", String(!selected));
      panel.inert = !selected;
    }
  });
}
serviceTriggers.forEach((trigger) => {
  const card = trigger.closest(".service-card");
  card?.addEventListener("pointerenter", (event) => {
    if (hoverCards.matches && event.pointerType === "mouse") setServiceCard(trigger, true);
  });
  card?.addEventListener("pointerleave", (event) => {
    if (hoverCards.matches && event.pointerType === "mouse") {
      if (card.contains(document.activeElement) && !trigger.matches(":focus-visible")) trigger.blur();
      if (!trigger.matches(":focus-visible")) setServiceCard(trigger, false);
    }
  });
  card?.addEventListener("focusin", () => {
    if (hoverCards.matches && trigger.matches(":focus-visible")) setServiceCard(trigger, true);
  });
  card?.addEventListener("focusout", (event) => {
    if (!card.contains(event.relatedTarget) && !card.matches(":hover")) setServiceCard(trigger, false);
  });
  trigger.addEventListener("click", () => {
    if (!hoverCards.matches) setServiceCard(trigger, trigger.getAttribute("aria-expanded") !== "true");
  });
});

// Revela cada bloque al entrar en pantalla una sola vez; sin bucles de scroll.
const revealItems = document.querySelectorAll("[data-reveal]");
if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -32px 0px" });
  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

// El reproductor existe solo en la ficha del sencillo.
const player = document.querySelector(".music-player");
if (player) {
  const audio = player.querySelector("#cancion");
  const playButton = player.querySelector("#reproducir");
  const seekBar = player.querySelector("#avance");
  const currentTime = player.querySelector("#tiempo-actual");
  const duration = player.querySelector("#duracion");
  const status = player.querySelector("#estado-audio");
  const canvas = player.querySelector("#visualizador");
  const context = canvas.getContext("2d");
  const playerLabels = () => window.NMOI18n?.ui() || { playing:"SONANDO AHORA", ready:"LISTO PARA ESCUCHAR", play:"Reproducir canción", pause:"Pausar canción", mute:"Silenciar audio", unmute:"Activar sonido", like:"Marcar canción como favorita", unlike:"Quitar de favoritos", failed:"NO SE PUDO ABRIR EL AUDIO", error:"NO SE PUDO CARGAR EL AUDIO" };
  let audioContext;
  let analyser;
  let source;
  let frequencyData;
  let animationFrame;

  const formatTime = (seconds) => {
    if (!Number.isFinite(seconds)) return "0:00";
    return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
  };

  function drawWaveform() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
    }
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, width, height);
    const count = Math.max(22, Math.min(48, Math.floor(width / 10)));
    const gap = 3;
    const barWidth = (width - gap * (count - 1)) / count;
    const center = height / 2;
    const playing = !audio.paused;
    const waveColor = getComputedStyle(player).getPropertyValue("--blue").trim() || "#83d8f2";

    for (let index = 0; index < count; index += 1) {
      const sample = analyser && frequencyData && playing
        ? frequencyData[Math.floor((index / count) * frequencyData.length * 0.72)] / 255
        : 0.12 + Math.abs(Math.sin(index * 0.42)) * 0.2;
      const amplitude = playing ? 5 + sample * height * 0.42 : 5 + sample * 25;
      const x = index * (barWidth + gap);
      context.fillStyle = waveColor;
      context.beginPath();
      if (typeof context.roundRect === "function") context.roundRect(x, center - amplitude, barWidth, amplitude * 2, barWidth / 2);
      else context.rect(x, center - amplitude, barWidth, amplitude * 2);
      context.fill();
    }
  }

  function animateWaveform() {
    if (analyser && frequencyData && !audio.paused) analyser.getByteFrequencyData(frequencyData);
    drawWaveform();
    if (!audio.paused) animationFrame = requestAnimationFrame(animateWaveform);
  }

  async function prepareAnalyser() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass || source) return;
    try {
      audioContext = new AudioContextClass();
      analyser = audioContext.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.82;
      source = audioContext.createMediaElementSource(audio);
      source.connect(analyser);
      analyser.connect(audioContext.destination);
      frequencyData = new Uint8Array(analyser.frequencyBinCount);
    } catch {
      analyser = null;
      frequencyData = null;
    }
  }

  function updatePlayingState() {
    const playing = !audio.paused;
    const labels = playerLabels();
    player.classList.toggle("is-playing", playing);
    playButton.setAttribute("aria-label", playing ? labels.pause : labels.play);
    playButton.title = playing ? labels.pause : labels.play;
    status.textContent = playing ? labels.playing : labels.ready;
  }

  function updateProgress() {
    currentTime.textContent = formatTime(audio.currentTime);
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      const progress = (audio.currentTime / audio.duration) * 100;
      seekBar.value = String(Math.round(progress * 10));
      player.style.setProperty("--played", `${progress}%`);
    }
  }

  playButton.addEventListener("click", async () => {
    if (!audio.paused) {
      audio.pause();
      return;
    }
    try {
      await prepareAnalyser();
      if (audioContext?.state === "suspended") await audioContext.resume();
      await audio.play();
    } catch {
      status.textContent = playerLabels().failed;
    }
  });

  audio.addEventListener("play", () => {
    updatePlayingState();
    cancelAnimationFrame(animationFrame);
    animateWaveform();
  });
  audio.addEventListener("pause", () => {
    updatePlayingState();
    cancelAnimationFrame(animationFrame);
    drawWaveform();
  });
  audio.addEventListener("ended", () => {
    updatePlayingState();
    seekBar.value = "0";
    updateProgress();
  });
  audio.addEventListener("loadedmetadata", () => { duration.textContent = formatTime(audio.duration); });
  audio.addEventListener("durationchange", () => { duration.textContent = formatTime(audio.duration); });
  audio.addEventListener("timeupdate", updateProgress);
  audio.addEventListener("error", () => { status.textContent = playerLabels().error; });
  seekBar.addEventListener("input", () => {
    if (Number.isFinite(audio.duration)) audio.currentTime = (Number(seekBar.value) / 1000) * audio.duration;
  });
  audio.volume = 0.8;
  window.addEventListener("nmo:languagechange", () => {
    updatePlayingState();
  });
  window.addEventListener("resize", drawWaveform, { passive: true });
  drawWaveform();
}
