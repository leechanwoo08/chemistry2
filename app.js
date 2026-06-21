const canvas = document.querySelector("#particleCanvas");
const ctx = canvas.getContext("2d");

const temperature = document.querySelector("#temperature");
const pressure = document.querySelector("#pressure");
const temperatureValue = document.querySelector("#temperatureValue");
const pressureValue = document.querySelector("#pressureValue");
const speedReadout = document.querySelector("#speedReadout");
const densityReadout = document.querySelector("#densityReadout");
const volumeReadout = document.querySelector("#volumeReadout");
const velocityFormula = document.querySelector("#velocityFormula");
const densityFormula = document.querySelector("#densityFormula");
const alphaFormula = document.querySelector("#alphaFormula");
const burstButton = document.querySelector("#burstButton");
const pauseButton = document.querySelector("#pauseButton");

const state = {
  temperature: Number(temperature.value),
  pressure: Number(pressure.value),
  particles: [],
  paused: false,
  lastTime: performance.now(),
  autoEmitter: 0,
  burstClock: 0,
  averageVolume: 1,
};

const TAU = Math.PI * 2;
const BASE_TEMPERATURE = 300;
const BASE_SPEED = 88;
const GRAVITY = 18;
const BUOYANCY = 42;
const MAX_PARTICLES = 950;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function chemicalModel() {
  const velocity = BASE_SPEED * Math.sqrt(state.temperature / BASE_TEMPERATURE);
  const density = state.pressure / (state.temperature / BASE_TEMPERATURE);
  const emissionRate = clamp(34 + state.pressure * 32 + density * 24, 34, 245);
  const opacityBase = clamp(0.16 + density * 0.2, 0.13, 0.82);
  const expansionRate = clamp(0.46 + Math.sqrt(state.temperature / BASE_TEMPERATURE) * 0.13, 0.45, 1.08);

  return {
    velocity,
    density,
    emissionRate,
    opacityBase,
    expansionRate,
  };
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.floor(rect.width * ratio));
  canvas.height = Math.max(1, Math.floor(rect.height * ratio));
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function origin() {
  return {
    x: canvas.clientWidth * 0.5,
    y: canvas.clientHeight * 0.82,
  };
}

function createParticle(strength = 1) {
  const model = chemicalModel();
  const source = origin();
  const spread = randomBetween(-Math.PI * 0.92, -Math.PI * 0.08);
  const outward = randomBetween(-0.42, 0.42);
  const angle = spread + outward;
  const speed = model.velocity * randomBetween(0.45, 1.28) * strength;
  const densitySize = clamp(model.density, 0.35, 3.5);
  const hot = clamp((state.temperature - 250) / 2350, 0, 1);

  return {
    x: source.x + randomBetween(-16, 16),
    y: source.y + randomBetween(-8, 10),
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed - speed * randomBetween(0.06, 0.22),
    drift: randomBetween(-26, 26),
    curl: randomBetween(0.4, 1.8) * (Math.random() > 0.5 ? 1 : -1),
    age: 0,
    life: randomBetween(3.3, 6.8),
    radius: randomBetween(7, 18) * (0.75 + densitySize * 0.18),
    opacity: model.opacityBase * randomBetween(0.72, 1.12),
    expansionRate: model.expansionRate * randomBetween(0.82, 1.22),
    heat: hot,
    seed: Math.random() * 1000,
  };
}

function emit(count, strength = 1) {
  const available = MAX_PARTICLES - state.particles.length;
  const total = Math.max(0, Math.min(available, Math.floor(count)));

  for (let i = 0; i < total; i += 1) {
    state.particles.push(createParticle(strength));
  }
}

function resetBurst() {
  state.particles = [];
  state.burstClock = 0.7;
  emit(130 + state.pressure * 34, 1.5);
}

function updateLabels() {
  const model = chemicalModel();
  const relativeSpeed = Math.sqrt(state.temperature / BASE_TEMPERATURE);
  const density = state.pressure / (state.temperature / BASE_TEMPERATURE);

  temperatureValue.textContent = `${Math.round(state.temperature)} K`;
  pressureValue.textContent = `${state.pressure.toFixed(2)} atm`;
  speedReadout.textContent = `v = ${Math.round(model.velocity)} px/s`;
  densityReadout.textContent = `rho = ${density.toFixed(2)} rel`;
  volumeReadout.textContent = `V/V0 = ${state.averageVolume.toFixed(2)}`;
  velocityFormula.textContent = `sqrt(${Math.round(state.temperature)} / 300) = ${relativeSpeed.toFixed(2)}배`;
  densityFormula.textContent = `${state.pressure.toFixed(2)} / (${Math.round(state.temperature)} / 300) = ${density.toFixed(2)}`;
  alphaFormula.textContent = `P(t) = ${state.pressure.toFixed(2)} atm / V(t)`;
}

function updateParticle(particle, dt) {
  particle.age += dt;
  const randomWalk = Math.sin(particle.age * 4.1 + particle.seed) * particle.curl;
  const turbulence = (randomWalk + Math.cos(particle.age * 2.2 + particle.seed)) * 18;

  particle.vx += (particle.drift + turbulence) * dt * 0.28;
  particle.vy += (GRAVITY - BUOYANCY * (0.85 + particle.heat)) * dt;
  particle.vx *= 1 - dt * 0.18;
  particle.vy *= 1 - dt * 0.1;
  particle.x += particle.vx * dt;
  particle.y += particle.vy * dt;
}

function drawBackground(width, height) {
  ctx.clearRect(0, 0, width, height);

  const source = origin();
  const glow = ctx.createRadialGradient(source.x, source.y, 0, source.x, source.y, width * 0.36);
  glow.addColorStop(0, "rgba(243, 180, 72, 0.24)");
  glow.addColorStop(0.24, "rgba(239, 111, 94, 0.15)");
  glow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.globalAlpha = 0.46;
  ctx.strokeStyle = "rgba(112, 214, 207, 0.13)";
  ctx.lineWidth = 1;
  const grid = 42;
  for (let x = source.x % grid; x < width; x += grid) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = source.y % grid; y < height; y += grid) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticle(particle) {
  const progress = particle.age / particle.life;
  const volumeRatio = Math.pow(1 + particle.expansionRate * progress * 2.2, 3);
  const pressureRatio = 1 / volumeRatio;
  const fade = Math.pow(1 - progress, 1.25);
  const alpha = particle.opacity * pressureRatio * fade;
  const radius = particle.radius * (1 + progress * 4.4);

  if (alpha <= 0.004) return volumeRatio;

  const hotCore = clamp(1 - progress * 5, 0, 1) * particle.heat;
  const gradient = ctx.createRadialGradient(
    particle.x,
    particle.y,
    0,
    particle.x,
    particle.y,
    radius,
  );

  gradient.addColorStop(0, `rgba(255, ${Math.round(184 - particle.heat * 44)}, 76, ${alpha * (0.45 + hotCore)})`);
  gradient.addColorStop(0.28, `rgba(180, 188, 176, ${alpha * 0.52})`);
  gradient.addColorStop(0.7, `rgba(92, 105, 103, ${alpha * 0.35})`);
  gradient.addColorStop(1, "rgba(22, 24, 24, 0)");

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(particle.x, particle.y, radius, 0, TAU);
  ctx.fill();

  return volumeRatio;
}

function step(now) {
  const dt = Math.min((now - state.lastTime) / 1000, 0.033);
  state.lastTime = now;

  const width = canvas.clientWidth;
  const height = canvas.clientHeight;

  if (!state.paused) {
    const model = chemicalModel();
    state.autoEmitter += model.emissionRate * dt;
    state.burstClock = Math.max(0, state.burstClock - dt);

    if (state.autoEmitter >= 1) {
      emit(state.autoEmitter, state.burstClock > 0 ? 1.2 : 0.72);
      state.autoEmitter %= 1;
    }

    state.particles.forEach((particle) => updateParticle(particle, dt));
    state.particles = state.particles.filter((particle) => {
      const margin = 180;
      return (
        particle.age < particle.life &&
        particle.x > -margin &&
        particle.x < width + margin &&
        particle.y > -margin &&
        particle.y < height + margin
      );
    });
  }

  drawBackground(width, height);

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  let volumeTotal = 0;
  let visible = 0;
  state.particles
    .slice()
    .sort((a, b) => b.radius - a.radius)
    .forEach((particle) => {
      volumeTotal += drawParticle(particle);
      visible += 1;
    });
  ctx.restore();

  state.averageVolume = visible > 0 ? volumeTotal / visible : 1;
  updateLabels();
  requestAnimationFrame(step);
}

function syncStateFromInputs() {
  state.temperature = Number(temperature.value);
  state.pressure = Number(pressure.value);
  updateLabels();
}

temperature.addEventListener("input", syncStateFromInputs);
pressure.addEventListener("input", syncStateFromInputs);
burstButton.addEventListener("click", resetBurst);
pauseButton.addEventListener("click", () => {
  state.paused = !state.paused;
  pauseButton.textContent = state.paused ? "계속 재생" : "일시정지";
});

window.addEventListener("resize", resizeCanvas);

resizeCanvas();
syncStateFromInputs();
resetBurst();
requestAnimationFrame(step);
