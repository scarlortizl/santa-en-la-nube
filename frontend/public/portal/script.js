/* ============================================================
   ANIMACIÓN DE GAFETE (péndulo + cordón de tela de 10 segmentos + resorte + giro)
   ============================================================ */
function initGafete(stage, opciones = {}) {
  if (!stage || stage.dataset.gafete) return;
  stage.dataset.gafete = "1";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isNarrow = window.matchMedia("(max-width: 900px)").matches;

  const badge = stage.querySelector(".badge");
  const strap = stage.querySelector(".strap");
  const end = stage.querySelector(".badge__end");
  const hinge = stage.querySelector(".badge__hinge");
  const pop = stage.querySelector(".badge__pop");
  const zonaAire = opciones.zonaAire || document.body;
  const textoCordon = opciones.textoCordon || "EN LA NUBE ✦ ELFO OFICIAL ✦ EN LA NUBE ✦";

  // --- Ajustes exactos del movimiento ---
  const SEGS = 10;
  const MAX = isNarrow ? 0.45 : 0.6;
  const GRAVITY = 0.0009;
  const DAMPING = 0.994;
  const FOLLOW = 0.12;
  const LAG = 2;

  // 1) Arma el cordón: 10 segmentos anidados y la tarjeta colgando del último
  const segs = [];
  let parent = strap;
  for (let i = 0; i < SEGS; i++) {
    const seg = document.createElement("div");
    seg.className = "strap-seg";
    seg.style.setProperty("--i", i);
    seg.innerHTML = `<div class="strap-face"><span>${textoCordon}</span></div>`;
    parent.appendChild(seg);
    segs.push(seg);
    parent = seg;
  }
  parent.appendChild(end);

  // --- Estado ---
  let angle = reduceMotion ? 0 : isNarrow ? 0.22 : 0.28;
  let velocity = 0;
  let lag = 0, lagVel = 0;
  let dragging = false, target = 0, downAt = null;
  let paused = false;
  let pivot = { x: 0, y: 0 };
  const history = new Array(SEGS * LAG + 1).fill(angle);
  const clamp = (v, m) => Math.max(-m, Math.min(m, v));

  function angleFromPointer(e) {
    const dx = e.clientX - pivot.x;
    const dy = Math.max(e.clientY - pivot.y, 40);
    return clamp(-Math.atan2(dx, dy), MAX);
  }

  function flip(forceState) {
    const flipped = typeof forceState === "boolean"
      ? badge.classList.toggle("is-flipped", forceState)
      : badge.classList.toggle("is-flipped");
    badge.setAttribute("aria-pressed", flipped);
    pop.classList.remove("is-popping");
    void pop.offsetWidth;
    pop.classList.add("is-popping");
    if (!paused) {
      velocity += 0.016;
      lagVel += (Math.random() > 0.5 ? 1 : -1) * 0.05;
    }
    start();
  }

  function setPaused(nextPaused) {
    paused = Boolean(nextPaused);
    if (paused) {
      dragging = false;
      badge.classList.remove("is-dragging");
      velocity = 0;
      lagVel = 0;
    } else {
      velocity += 0.012;
    }
    start();
    return paused;
  }

  const isFormControl = (el) => Boolean(el.closest("input, button, a, label, form, .input-field, .portal-form"));

  // --- Arrastrar ---
  badge.addEventListener("pointerdown", (e) => {
    if (isFormControl(e.target) || paused) return;
    dragging = true;
    badge.classList.add("is-dragging");
    badge.setPointerCapture(e.pointerId);
    const r = stage.getBoundingClientRect();
    pivot = { x: r.left + r.width / 2, y: r.top };
    target = angle;
    downAt = { x: e.clientX, y: e.clientY, t: performance.now() };
    start();
  });

  badge.addEventListener("pointermove", (e) => {
    if (!dragging || paused) return;
    if (Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6) {
      target = angleFromPointer(e);
    }
  });

  function release(e) {
    if (!dragging) return;
    dragging = false;
    badge.classList.remove("is-dragging");
    if (e && e.type === "pointerup" && downAt) {
      const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
      if (moved < 6 && performance.now() - downAt.t < 400) flip();
    }
  }

  badge.addEventListener("pointerup", release);
  badge.addEventListener("pointercancel", release);
  badge.addEventListener("keydown", (e) => {
    if (isFormControl(e.target)) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      flip();
    }
  });

  // Pasar el mouse cerca mece el gafete como brisa (solo si no está fijado)
  zonaAire.addEventListener("pointermove", (e) => {
    if (dragging || paused || e.pointerType !== "mouse") return;
    velocity += clamp(e.movementX, 40) * 0.00004;
  });

  // --- Bucle de animación ---
  let visible = true, running = false;
  function loop(t) {
    if (paused) {
      // Estabiliza suavemente hacia 0 rad para escribir cómodamente
      angle += (0 - angle) * 0.18;
      lag += (0 - lag) * 0.22;
      if (Math.abs(angle) < 0.0005 && Math.abs(lag) < 0.0005) {
        angle = 0;
        lag = 0;
      }
    } else if (dragging) {
      const prev = angle;
      angle += (target - angle) * FOLLOW;
      velocity = angle - prev;
    } else {
      velocity += -GRAVITY * Math.sin(angle);
      velocity += 0.00003 * Math.sin(t / 1500);
      velocity *= DAMPING;
      angle += velocity;
      if (Math.abs(angle) > MAX) {
        angle = Math.sign(angle) * MAX;
        velocity *= -0.4;
      }
    }

    if (!paused) {
      const lagTarget = clamp(-velocity * 9, 0.35);
      lagVel += (lagTarget - lag) * 0.045;
      lagVel *= 0.9;
      lag += lagVel;
    }

    // Onda por los 10 segmentos del cordón
    history.unshift(angle);
    history.pop();
    for (let i = 1; i < SEGS; i++) {
      segs[i].style.transform = `rotate(${clamp(history[i * LAG] - history[(i - 1) * LAG], 0.18)}rad)`;
    }

    badge.style.transform = `rotate(${angle}rad)`;
    hinge.style.transform = `rotate(${lag}rad)`;

    const settled = paused && angle === 0 && lag === 0 && history.every((v) => Math.abs(v) < 0.0005);
    if ((visible || dragging) && !settled) {
      requestAnimationFrame(loop);
    } else {
      running = false;
    }
  }

  function start() {
    if (!running && !reduceMotion) {
      running = true;
      requestAnimationFrame(loop);
    }
  }

  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    if (visible) start();
  }).observe(stage);

  start();
  return { flip, setPaused, isPaused: () => paused };
}

document.addEventListener('DOMContentLoaded', () => {
  const stage = document.getElementById('badgeStage');
  const gafete = initGafete(stage, {
    textoCordon: "EN LA NUBE ✦ ELFO OFICIAL ✦ EN LA NUBE ✦",
    zonaAire: document.querySelector(".scene")
  });

  const toBackBtn = document.getElementById('toBackBtn');
  const toFrontBtn = document.getElementById('toFrontBtn');
  const discoverBtn = document.getElementById('discoverBtn');
  const togglePassBtn = document.getElementById('togglePassBtn');
  const elfPassInput = document.getElementById('elfPass');
  const enterBtn = document.getElementById('enterBtn');
  const swingToggleBtn = document.getElementById('swingToggleBtn');
  const swingToggleLabel = document.getElementById('swingToggleLabel');
  const snowfall = document.getElementById('snowfall');
  const cursorSparkles = document.getElementById('cursorSparkles');

  function syncSwingButton(isPausedNow) {
    if (!swingToggleBtn) return;
    swingToggleBtn.setAttribute('aria-pressed', String(isPausedNow));
    if (swingToggleLabel) {
      swingToggleLabel.textContent = isPausedNow ? 'Activar balanceo' : 'Fijar credencial';
    }
  }

  // Botón externo para detener/reanudar el balanceo
  swingToggleBtn?.addEventListener('click', () => {
    const next = !gafete?.isPaused();
    gafete?.setPaused(next);
    syncSwingButton(next);
  });

  // Evita que hacer clic o escribir en los inputs dispare arrastre o giro de la tarjeta
  document.querySelectorAll('.portal-form input, .portal-form button, .portal-form label').forEach((ctrl) => {
    ctrl.addEventListener('pointerdown', (e) => e.stopPropagation());
    ctrl.addEventListener('click', (e) => e.stopPropagation());
  });

  // Botones explícitos de giro
  toBackBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    gafete?.flip(true);
  });
  discoverBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    gafete?.flip(true);
  });
  toFrontBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    gafete?.flip(false);
  });

  // Mostrar / ocultar contraseña
  togglePassBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    elfPassInput.type = elfPassInput.type === 'password' ? 'text' : 'password';
  });

  // Feedback visual en botón sin lógica de backend
  enterBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const prev = enterBtn.innerHTML;
    enterBtn.innerHTML = '<span>ABRIENDO TALLER...</span><span class="spark">✦</span>';
    setTimeout(() => {
      enterBtn.innerHTML = prev;
    }, 1200);
  });

  // 1. Nieve cayendo continuamente
  const snowChars = ['❄', '❅', '•', '✦'];
  for (let i = 0; i < 36; i++) {
    const flake = document.createElement('span');
    flake.className = 'snow-flake';
    flake.textContent = snowChars[i % snowChars.length];
    flake.style.left = `${Math.random() * 100}%`;
    flake.style.fontSize = `${Math.random() * 11 + 8}px`;
    flake.style.opacity = `${Math.random() * 0.55 + 0.25}`;
    flake.style.animationDuration = `${Math.random() * 7 + 6}s`;
    flake.style.animationDelay = `${Math.random() * 6}s`;
    snowfall?.appendChild(flake);
  }

  // 2. Lucecita con brillito mágico cada vez que pasa el cursor
  let lastSparkleTime = 0;
  const sparkleGlyphs = ['✦', '✧', '⋆', '•'];

  document.addEventListener('mousemove', (e) => {
    const now = performance.now();
    if (now - lastSparkleTime < 28) return;
    lastSparkleTime = now;

    const spark = document.createElement('span');
    spark.className = 'magic-sparkle';
    spark.textContent = sparkleGlyphs[Math.floor(Math.random() * sparkleGlyphs.length)];
    spark.style.left = `${e.clientX}px`;
    spark.style.top = `${e.clientY}px`;
    spark.style.fontSize = `${Math.random() * 10 + 9}px`;

    const dx = (Math.random() - 0.5) * 26;
    const dy = (Math.random() - 0.5) * 26;
    spark.style.setProperty('--dx', `${dx}px`);
    spark.style.setProperty('--dy', `${dy}px`);

    cursorSparkles?.appendChild(spark);
    setTimeout(() => spark.remove(), 850);
  });
});

// Puente con el taller (React + Backend)
document.getElementById('enterBtn')?.addEventListener('click', (e) => {
  e.preventDefault();
  e.stopPropagation();
  const elfName = document.getElementById('elfName')?.value?.trim() || '';
  const elfPass = document.getElementById('elfPass')?.value || '';
  window.parent.postMessage({ type: 'ENTER_WORKSHOP', elfName, elfPass }, '*');
});
