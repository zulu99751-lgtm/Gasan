/* ============================================================
   С днём рождения, Гасан — логика
   1) 3D-фон с парящими частицами (Three.js)
   2) Reveal при прокрутке + прогресс-бар
   3) Салют / конфетти на канвасе
   4) Кнопка "Загадать желание"
   ============================================================ */

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------- Лоадер ---------------- */
window.addEventListener("load", () => {
  setTimeout(() => {
    document.getElementById("loader").classList.add("is-done");
    launchFireworks(3); // приветственный салют
  }, 900);
});

/* ---------------- 3D-фон: парящие огоньки ---------------- */
(function initScene() {
  const canvas = document.getElementById("scene");
  if (!window.THREE || reduceMotion) return;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.z = 26;

  // облако частиц-огоньков
  const COUNT = 900;
  const positions = new Float32Array(COUNT * 3);
  const speeds = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    positions[i * 3]     = (Math.random() - 0.5) * 70;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 70;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 50;
    speeds[i] = 0.004 + Math.random() * 0.012;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  // мягкая круглая текстура частицы
  const tex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,225,160,1)");
    grad.addColorStop(0.4, "rgba(246,198,103,0.6)");
    grad.addColorStop(1, "rgba(246,198,103,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();

  const mat = new THREE.PointsMaterial({
    size: 0.9,
    map: tex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  scene.add(points);

  // лёгкая реакция на курсор
  let mx = 0, my = 0;
  window.addEventListener("pointermove", (e) => {
    mx = (e.clientX / window.innerWidth - 0.5);
    my = (e.clientY / window.innerHeight - 0.5);
  });

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  resize();

  function animate() {
    const pos = geo.attributes.position.array;
    for (let i = 0; i < COUNT; i++) {
      pos[i * 3 + 1] += speeds[i];           // частицы плывут вверх
      if (pos[i * 3 + 1] > 35) pos[i * 3 + 1] = -35;
    }
    geo.attributes.position.needsUpdate = true;
    points.rotation.y += 0.0006;
    camera.position.x += (mx * 6 - camera.position.x) * 0.04;
    camera.position.y += (-my * 6 - camera.position.y) * 0.04;
    camera.lookAt(scene.position);
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  animate();
})();

/* ---------------- Reveal при прокрутке ---------------- */
(function initReveal() {
  const items = document.querySelectorAll(".reveal");
  if (reduceMotion) { items.forEach((el) => el.classList.add("is-in")); return; }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );
  items.forEach((el) => io.observe(el));
})();

/* ---------------- Прогресс-бар прокрутки ---------------- */
const progress = document.getElementById("progress");
window.addEventListener("scroll", () => {
  const h = document.documentElement;
  const scrolled = h.scrollTop / (h.scrollHeight - h.clientHeight);
  progress.style.width = (scrolled * 100).toFixed(1) + "%";
}, { passive: true });

/* ---------------- Салют / конфетти ---------------- */
const fx = document.getElementById("fx");
const ctx = fx.getContext("2d");
let particles = [];
const COLORS = ["#f6c667", "#ffd98a", "#ff7a9c", "#fdf6ec", "#b06bff"];

function sizeFx() {
  fx.width = window.innerWidth;
  fx.height = window.innerHeight;
}
window.addEventListener("resize", sizeFx);
sizeFx();

function burst(x, y) {
  const n = reduceMotion ? 24 : 70;
  for (let i = 0; i < n; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2 + Math.random() * 6;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2,
      g: 0.08 + Math.random() * 0.05,
      life: 1,
      decay: 0.008 + Math.random() * 0.012,
      size: 2 + Math.random() * 3,
      color: COLORS[(Math.random() * COLORS.length) | 0],
    });
  }
}

function launchFireworks(rounds = 1) {
  let r = 0;
  const fire = () => {
    burst(
      window.innerWidth * (0.2 + Math.random() * 0.6),
      window.innerHeight * (0.2 + Math.random() * 0.4)
    );
    if (++r < rounds) setTimeout(fire, 350);
  };
  fire();
}

let rafRunning = false;
function loopFx() {
  ctx.clearRect(0, 0, fx.width, fx.height);
  particles.forEach((p) => {
    p.vy += p.g;
    p.x += p.vx;
    p.y += p.vy;
    p.life -= p.decay;
    ctx.globalAlpha = Math.max(p.life, 0);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  particles = particles.filter((p) => p.life > 0 && p.y < fx.height + 20);
  if (particles.length > 0) {
    requestAnimationFrame(loopFx);
  } else {
    rafRunning = false;
    ctx.clearRect(0, 0, fx.width, fx.height);
  }
}
function ensureLoop() {
  if (!rafRunning) { rafRunning = true; requestAnimationFrame(loopFx); }
}

/* запуск салюта по кнопкам */
function fireShow() { launchFireworks(reduceMotion ? 2 : 5); ensureLoop(); }
document.getElementById("fireworks-btn").addEventListener("click", fireShow);
document.getElementById("finale-btn").addEventListener("click", fireShow);

/* салют по клику в любом месте экрана */
window.addEventListener("click", (e) => {
  if (e.target.closest(".btn")) return; // у кнопок свой обработчик
  burst(e.clientX, e.clientY);
  ensureLoop();
});

/* ---------------- Загадать желание ---------------- */
const WISHES = [
  "Желание принято. Звёзды уже взялись за работу ✨",
  "Готово! Самое доброе из них точно сбудется 🌟",
  "Записали в большую книгу удачи. Держись крепче, брат!",
  "Желание улетело вверх вместе с огоньками 🎆",
  "Засчитано. А теперь — за тортом 🎂",
];
const toast = document.getElementById("wish-toast");
let toastTimer;
function showWish() {
  toast.textContent = WISHES[(Math.random() * WISHES.length) | 0];
  toast.classList.add("is-visible");
  launchFireworks(2);
  ensureLoop();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 4000);
}
document.getElementById("wish-btn").addEventListener("click", showWish);
