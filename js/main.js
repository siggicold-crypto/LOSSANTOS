import * as THREE from "three";
import { CONFIG } from "./config.js";
import { SoundEngine } from "./audio.js";
import { InputManager } from "./input.js";
import { buildCity } from "./world.js";
import { createPlayerMesh, createSportsCar, spawnTraffic } from "./entities.js";
import { MissionManager } from "./missions.js";

const canvas = document.getElementById("game-canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 800);

const hemiLight = new THREE.HemisphereLight(0xffffff, 0x334155, 0.85);
scene.add(hemiLight);

const sun = new THREE.DirectionalLight(0xfff5e0, 2.2);
sun.position.set(80, 140, 60);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -180;
sun.shadow.camera.right = 180;
sun.shadow.camera.top = 180;
sun.shadow.camera.bottom = -180;
scene.add(sun);

function setTimeOfDay(mode) {
  const p = CONFIG.lighting[mode];
  scene.background = new THREE.Color(p.sky);
  scene.fog = new THREE.FogExp2(p.fog, 0.0028);
  sun.color.setHex(p.sunColor);
  sun.intensity = p.sunIntensity;
  hemiLight.intensity = p.ambientIntensity;
  document.querySelectorAll("#time-controls button").forEach((b) => b.classList.remove("active"));
  document.getElementById(`btn-${mode}`).classList.add("active");
}
setTimeOfDay("day");

["day", "sunset", "night"].forEach((mode) => {
  document.getElementById(`btn-${mode}`).addEventListener("click", () => setTimeOfDay(mode));
});

const { colliders, half, stride } = buildCity(scene);
const sound = new SoundEngine();
const input = new InputManager(document.getElementById("gamepad-status"));

const player = createPlayerMesh();
player.position.set(0, 0, 0);
scene.add(player);

const playerCar = createSportsCar(0x101319);
playerCar.position.set(6, 0, 4);
scene.add(playerCar);

const traffic = spawnTraffic(scene, 10, half, stride);

const cashEl = document.getElementById("cash-display");
const missions = new MissionManager(scene, (newCash) => {
  cashEl.textContent = `$${newCash.toLocaleString()}`;
  sound.playChime();
});

const state = {
  inCar: false,
  carSpeed: 0,
  nitro: 100,
  velY: 0,
  camYaw: Math.PI,
  camPitch: 0.22,
  walkPhase: 0
};

function resolveCollision(pos, radius) {
  for (const b of colliders) {
    if (
      pos.x + radius > b.minX && pos.x - radius < b.maxX &&
      pos.z + radius > b.minZ && pos.z - radius < b.maxZ
    ) {
      const dx1 = Math.abs(pos.x + radius - b.minX);
      const dx2 = Math.abs(b.maxX - (pos.x - radius));
      const dz1 = Math.abs(pos.z + radius - b.minZ);
      const dz2 = Math.abs(b.maxZ - (pos.z - radius));
      const m = Math.min(dx1, dx2, dz1, dz2);
      if (m === dx1) pos.x = b.minX - radius;
      else if (m === dx2) pos.x = b.maxX + radius;
      else if (m === dz1) pos.z = b.minZ - radius;
      else pos.z = b.maxZ + radius;
    }
  }
}

const minimapCtx = document.getElementById("minimap").getContext("2d");
function drawMinimap(activePos) {
  minimapCtx.fillStyle = "#111827";
  minimapCtx.fillRect(0, 0, 180, 180);

  const scale = 0.7;
  const cx = 90;
  const cy = 90;

  // Mission beacon dot
  const mx = cx + (missions.current.pos.x - activePos.x) * scale;
  const mz = cy + (missions.current.pos.z - activePos.z) * scale;
  minimapCtx.fillStyle = "#f5b942";
  minimapCtx.beginPath();
  minimapCtx.arc(Math.max(8, Math.min(172, mx)), Math.max(8, Math.min(172, mz)), 5, 0, Math.PI * 2);
  minimapCtx.fill();

  // Player dot
  minimapCtx.fillStyle = "#3aa0ff";
  minimapCtx.beginPath();
  minimapCtx.arc(cx, cy, 4.5, 0, Math.PI * 2);
  minimapCtx.fill();
}

const actionPrompt = document.getElementById("action-prompt");
const vehicleHud = document.getElementById("vehicle-hud");
const speedVal = document.getElementById("speed-value");
const nitroFill = document.getElementById("nitro-fill");
const missionTitle = document.getElementById("mission-title");
const missionDesc = document.getElementById("mission-desc");
const missionDist = document.getElementById("mission-dist");

let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  const inp = input.sample();
  state.camYaw -= inp.lookX;
  state.camPitch = Math.max(-0.2, Math.min(0.75, state.camPitch + inp.lookY));

  if (inp.horn && state.inCar) sound.playHorn();

  const distToCar = player.position.distanceTo(playerCar.position);
  if (!state.inCar && distToCar < 4.5) {
    actionPrompt.classList.remove("hidden");
    if (inp.interact) {
      sound.init();
      state.inCar = true;
      player.visible = false;
      vehicleHud.classList.remove("hidden");
      actionPrompt.classList.add("hidden");
    }
  } else {
    actionPrompt.classList.add("hidden");
    if (state.inCar && inp.interact) {
      state.inCar = false;
      player.visible = true;
      player.position.copy(playerCar.position).add(new THREE.Vector3(-2.6, 0, 0));
      vehicleHud.classList.add("hidden");
    }
  }

  let focusPos = player.position;
  if (state.inCar) {
    focusPos = playerCar.position;
    let maxSpd = CONFIG.vehicle.maxSpeed;
    if (inp.sprint && state.nitro > 0 && inp.throttle > 0) {
      maxSpd *= CONFIG.vehicle.nitroBoost;
      state.nitro = Math.max(0, state.nitro - 28 * dt);
    } else {
      state.nitro = Math.min(100, state.nitro + 12 * dt);
    }

    if (inp.throttle > 0) state.carSpeed += CONFIG.vehicle.accel * inp.throttle * dt;
    if (inp.brake > 0) state.carSpeed -= CONFIG.vehicle.brake * inp.brake * dt;
    if (inp.jump) state.carSpeed *= Math.pow(0.25, dt);
    state.carSpeed *= Math.pow(0.72, dt);
    state.carSpeed = Math.max(-CONFIG.vehicle.reverseSpeed, Math.min(maxSpd, state.carSpeed));

    const steerFactor = Math.min(1, Math.abs(state.carSpeed) / 10);
    playerCar.rotation.y -= inp.moveX * CONFIG.vehicle.turnRate * steerFactor * Math.sign(state.carSpeed || 1) * dt;
    playerCar.position.x += Math.sin(playerCar.rotation.y) * state.carSpeed * dt;
    playerCar.position.z += Math.cos(playerCar.rotation.y) * state.carSpeed * dt;
    resolveCollision(playerCar.position, 2.0);

    const speedRatio = Math.abs(state.carSpeed) / CONFIG.vehicle.maxSpeed;
    sound.updateEngine(speedRatio, true);
    speedVal.textContent = Math.round(Math.abs(state.carSpeed) * 2.4);
    nitroFill.style.width = `${state.nitro}%`;
    camera.fov = THREE.MathUtils.lerp(camera.fov, 65 + speedRatio * 18, 0.1);
    camera.updateProjectionMatrix();

    state.camYaw = THREE.MathUtils.lerp(state.camYaw, playerCar.rotation.y, 0.06);
  } else {
    sound.updateEngine(0, false);
    camera.fov = THREE.MathUtils.lerp(camera.fov, 65, 0.1);
    camera.updateProjectionMatrix();

    const forward = new THREE.Vector3(-Math.sin(state.camYaw), 0, -Math.cos(state.camYaw));
    const right = new THREE.Vector3(Math.cos(state.camYaw), 0, -Math.sin(state.camYaw));
    const move = new THREE.Vector3()
      .addScaledVector(forward, inp.moveY)
      .addScaledVector(right, inp.moveX);

    if (move.lengthSq() > 0.01) {
      move.normalize();
      const spd = inp.sprint ? CONFIG.player.sprintSpeed : CONFIG.player.walkSpeed;
      player.position.addScaledVector(move, spd * dt);
      player.rotation.y = Math.atan2(move.x, move.z);
      state.walkPhase += dt * (inp.sprint ? 12 : 8);
      const s = Math.sin(state.walkPhase) * 0.5;
      player.userData.leftLeg.rotation.x = s;
      player.userData.rightLeg.rotation.x = -s;
      player.userData.leftArm.rotation.x = -s;
      player.userData.rightArm.rotation.x = s;
    }
    if (inp.jump && player.position.y <= 0.01) state.velY = CONFIG.player.jumpForce;
    state.velY -= CONFIG.player.gravity * dt;
    player.position.y += state.velY * dt;
    if (player.position.y < 0) { player.position.y = 0; state.velY = 0; }
    resolveCollision(player.position, 0.6);
  }

  // Update AI traffic
  for (const t of traffic) {
    t.mesh.position.x += t.speed * dt;
    if (t.mesh.position.x > half) t.mesh.position.x = -half;
  }

  // Update missions & minimap
  missions.update(focusPos, missionTitle, missionDesc, missionDist);
  drawMinimap(focusPos);

  // Third-person camera orbit
  const dist = state.inCar ? 10.5 : 6.2;
  const height = state.inCar ? 3.8 : 2.9;
  const camX = focusPos.x + Math.sin(state.camYaw) * dist;
  const camZ = focusPos.z + Math.cos(state.camYaw) * dist;
  const camY = focusPos.y + height + state.camPitch * 4.5;
  camera.position.lerp(new THREE.Vector3(camX, camY, camZ), 0.14);
  camera.lookAt(focusPos.x, focusPos.y + 1.5, focusPos.z);

  renderer.render(scene, camera);
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

setTimeout(() => {
  document.getElementById("loading-screen").classList.add("fade-out");
}, 600);

requestAnimationFrame(animate);
