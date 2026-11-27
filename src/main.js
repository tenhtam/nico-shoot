import * as THREE from 'three';
import { comboMultiplier, GAME_TARGET_RADIUS, makeTargetMotion, nextCombo, ROUND_DURATION_SECONDS, scoreArcadeHit } from './game/arcade-rules.js';
import './styles.css';

const $ = (selector) => document.querySelector(selector);
const sceneRoot = $('#scene');
const scoreNode = $('#score');
const comboNode = $('#combo');
const timerNode = $('#timer');
const statusNode = $('#status');
const hintNode = $('#hint');
const startPanel = $('#start-panel');
const resultPanel = $('#result-panel');
const startButton = $('#start-button');
const restartButton = $('#restart-button');
const panelTitle = $('#panel-title');
const finalScore = $('#final-score');
const finalMessage = $('#final-message');

const scene = new THREE.Scene();
scene.background = new THREE.Color('#061018');
scene.fog = new THREE.FogExp2('#07131c', 0.012);
const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 180);
camera.position.set(0, 1.65, 5);
camera.rotation.order = 'YXZ';
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
sceneRoot.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight('#a3eaff', '#101820', 1.35));
const keyLight = new THREE.DirectionalLight('#d3faff', 2.2);
keyLight.position.set(-5, 12, 4);
scene.add(keyLight);
const pinkLight = new THREE.PointLight('#ff4ba2', 17, 26, 2);
pinkLight.position.set(7, 5, -12);
scene.add(pinkLight);
const cyanLight = new THREE.PointLight('#31dfff', 20, 32, 2);
cyanLight.position.set(-8, 6, -24);
scene.add(cyanLight);

const skyCanvas = document.createElement('canvas');
skyCanvas.width = 2;
skyCanvas.height = 256;
const skyContext = skyCanvas.getContext('2d');
const skyGradient = skyContext.createLinearGradient(0, 0, 0, 256);
skyGradient.addColorStop(0, '#111936');
skyGradient.addColorStop(.55, '#123048');
skyGradient.addColorStop(1, '#07151c');
skyContext.fillStyle = skyGradient;
skyContext.fillRect(0, 0, 2, 256);
scene.add(new THREE.Mesh(new THREE.SphereGeometry(120, 32, 20), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(skyCanvas), side: THREE.BackSide, fog: false })));

const floor = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), new THREE.MeshStandardMaterial({ color: '#101f25', roughness: .88, metalness: .08 }));
floor.rotation.x = -Math.PI / 2;
floor.position.y = -.04;
scene.add(floor);
const grid = new THREE.GridHelper(120, 60, '#35acc1', '#1d4855');
grid.position.y = .005;
scene.add(grid);

const structureMaterial = new THREE.MeshStandardMaterial({ color: '#14282f', roughness: .65, metalness: .42 });
const cyanMaterial = new THREE.MeshStandardMaterial({ color: '#47e8f4', emissive: '#137b8a', emissiveIntensity: 1.8, metalness: .3, roughness: .3 });
const pinkMaterial = new THREE.MeshStandardMaterial({ color: '#ff5cae', emissive: '#941d63', emissiveIntensity: 1.4, metalness: .2, roughness: .35 });
for (const z of [-8, -20, -35, -52]) {
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(.32, 7, .45), structureMaterial);
    pillar.position.set(side * 9.5, 3.4, z);
    scene.add(pillar);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(.08, 3.2, .12), side < 0 ? cyanMaterial : pinkMaterial);
    lamp.position.set(side * 9.29, 3.8, z + .25);
    scene.add(lamp);
  }
  const crossbar = new THREE.Mesh(new THREE.BoxGeometry(19, .22, .45), structureMaterial);
  crossbar.position.set(0, 7, z);
  scene.add(crossbar);
}

const launcher = new THREE.Group();
const launcherBody = new THREE.Mesh(new THREE.BoxGeometry(.24, .16, .55), new THREE.MeshStandardMaterial({ color: '#182b3d', metalness: .7, roughness: .25 }));
launcherBody.position.set(.38, -.32, -.66);
launcher.add(launcherBody);
const launcherCore = new THREE.Mesh(new THREE.CylinderGeometry(.065, .09, .25, 16), cyanMaterial);
launcherCore.rotation.x = Math.PI / 2;
launcherCore.position.set(.38, -.3, -.96);
launcher.add(launcherCore);
const launcherRing = new THREE.Mesh(new THREE.TorusGeometry(.105, .018, 8, 24), pinkMaterial);
launcherRing.position.set(.38, -.3, -.85);
launcher.add(launcherRing);
camera.add(launcher);
scene.add(camera);

const targetColliders = [];
const effects = [];
const raycaster = new THREE.Raycaster();
const center = new THREE.Vector2(0, 0);
const clock = new THREE.Clock();
const state = { running: false, paused: false, score: 0, combo: 0, hits: 0, shots: 0, endAt: 0, target: null, targetIndex: 0, yaw: 0, pitch: 0, wasLocked: false, pausedAt: 0 };
let audioContext;
let statusTimeout;
let lastHudAt = 0;

function createTarget() {
  const motion = makeTargetMotion(state.targetIndex++);
  const group = new THREE.Group();
  group.position.set(motion.x, motion.y, motion.z);
  group.userData.motion = motion;
  group.userData.baseY = motion.y;
  const backing = new THREE.Mesh(new THREE.CircleGeometry(GAME_TARGET_RADIUS, 48), new THREE.MeshStandardMaterial({ color: '#0a1722', emissive: '#06111a', side: THREE.DoubleSide, roughness: .4 }));
  backing.position.z = .04;
  group.add(backing);
  const ringSpecs = [[1.02, cyanMaterial], [.72, new THREE.MeshStandardMaterial({ color: '#acd9ff', emissive: '#3578b5', emissiveIntensity: 1.2 })], [.43, pinkMaterial], [.19, new THREE.MeshStandardMaterial({ color: '#fff2a1', emissive: '#df8b21', emissiveIntensity: 2.2 })]];
  for (const [radius, material] of ringSpecs) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, .035, 8, 48), material);
    ring.position.z = .08;
    group.add(ring);
  }
  const core = new THREE.Mesh(new THREE.CircleGeometry(.11, 24), new THREE.MeshBasicMaterial({ color: '#fff9c7' }));
  core.position.z = .1;
  group.add(core);
  const collider = new THREE.Mesh(new THREE.SphereGeometry(GAME_TARGET_RADIUS, 16, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: .001, depthWrite: false }));
  collider.userData.targetGroup = group;
  group.add(collider);
  targetColliders.push(collider);
  scene.add(group);
  state.target = group;
}

function removeTarget() {
  if (!state.target) return;
  const collider = targetColliders.find((item) => item.userData.targetGroup === state.target);
  if (collider) targetColliders.splice(targetColliders.indexOf(collider), 1);
  state.target.traverse((object) => object.geometry?.dispose());
  scene.remove(state.target);
  state.target = null;
}

function showStatus(message, kind = '') {
  statusNode.textContent = message;
  statusNode.dataset.kind = kind;
  clearTimeout(statusTimeout);
  statusTimeout = window.setTimeout(() => { statusNode.textContent = state.running ? 'EN JEU' : 'PRÊT'; statusNode.dataset.kind = ''; }, 950);
}

function playPulse() {
  const AudioContextType = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextType) return;
  audioContext ??= new AudioContextType();
  if (audioContext.state === 'suspended') void audioContext.resume();
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(640, audioContext.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(180, audioContext.currentTime + .12);
  gain.gain.setValueAtTime(.08, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + .13);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + .14);
}

function addBeam(start, end, color) {
  const geometry = new THREE.BufferGeometry().setFromPoints([start, end]);
  const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity: .95 });
  const line = new THREE.Line(geometry, material);
  scene.add(line);
  effects.push({ object: line, life: .12, maxLife: .12, velocity: new THREE.Vector3() });
}

function addBurst(point) {
  for (let i = 0; i < 10; i += 1) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(.045 + Math.random() * .035, 6, 6), i % 2 ? cyanMaterial : pinkMaterial);
    mesh.position.copy(point);
    scene.add(mesh);
    const velocity = new THREE.Vector3((Math.random() - .5) * 4, (Math.random() - .5) * 4, (Math.random() - .5) * 2);
    effects.push({ object: mesh, life: .42, maxLife: .42, velocity });
  }
}

function shoot() {
  if (!state.running) return;
  state.shots += 1;
  playPulse();
  raycaster.setFromCamera(center, camera);
  const origin = camera.getWorldPosition(new THREE.Vector3());
  const hit = raycaster.intersectObjects(targetColliders, false)[0];
  if (!hit) {
    addBeam(origin, origin.clone().add(raycaster.ray.direction.clone().multiplyScalar(72)), '#55dff2');
    state.combo = nextCombo(state.combo, false);
    showStatus('À CÔTÉ', 'miss');
    updateHud(performance.now(), true);
    return;
  }
  const target = hit.object.userData.targetGroup;
  const localHit = target.worldToLocal(hit.point.clone());
  const points = scoreArcadeHit(Math.hypot(localHit.x, localHit.y));
  state.combo = nextCombo(state.combo, points > 0);
  const earned = points * comboMultiplier(state.combo);
  state.score += earned;
  state.hits += 1;
  addBeam(origin, hit.point, '#f3ffff');
  addBurst(hit.point);
  showStatus((points === 10 ? 'CENTRE' : points === 5 ? 'PRÉCIS' : 'TOUCHÉ') + ' +' + earned, points === 10 ? 'perfect' : 'hit');
  removeTarget();
  window.setTimeout(() => { if (state.running && !state.target) createTarget(); }, 180);
  updateHud(performance.now(), true);
}

function updateHud(now, force = false) {
  if (!force && now - lastHudAt < 100) return;
  lastHudAt = now;
  const remaining = Math.max(0, (state.endAt - now) / 1000);
  scoreNode.textContent = String(state.score).padStart(4, '0');
  comboNode.textContent = '×' + comboMultiplier(state.combo);
  timerNode.textContent = String(Math.ceil(remaining)).padStart(2, '0');
  timerNode.classList.toggle('urgent', remaining <= 10);
}

function startGame() {
  state.score = 0;
  state.combo = 0;
  state.hits = 0;
  state.shots = 0;
  state.targetIndex = 0;
  state.endAt = performance.now() + ROUND_DURATION_SECONDS * 1000;
  state.running = true;
  state.paused = false;
  state.yaw = 0;
  state.pitch = 0;
  camera.rotation.set(0, 0, 0, 'YXZ');
  removeTarget();
  createTarget();
  resultPanel.classList.add('hidden');
  startPanel.classList.add('hidden');
  hintNode.textContent = 'Bouge la souris pour viser · clic pour tirer';
  statusNode.textContent = 'EN JEU';
  updateHud(performance.now(), true);
  if (renderer.domElement.requestPointerLock) {
    const request = renderer.domElement.requestPointerLock();
    if (request?.catch) request.catch(() => { hintNode.textContent = 'Visée souris activée · Échap pour mettre en pause'; });
  }
}

function pauseGame() {
  if (!state.running) return;
  state.running = false;
  state.paused = true;
  state.pausedAt = performance.now();
  document.exitPointerLock?.();
  panelTitle.textContent = 'Pause';
  startButton.textContent = 'REPRENDRE LA PARTIE';
  startPanel.classList.remove('hidden');
  statusNode.textContent = 'PAUSE';
}

function endGame() {
  state.running = false;
  state.paused = false;
  document.exitPointerLock?.();
  panelTitle.textContent = 'Défi Neon';
  finalScore.textContent = String(state.score);
  finalMessage.textContent = state.hits + ' cibles touchées sur ' + state.shots + ' impulsions.';
  resultPanel.classList.remove('hidden');
  statusNode.textContent = 'TERMINÉ';
}

startButton.addEventListener('click', () => {
  if (state.paused) {
    state.paused = false;
    state.running = true;
    state.endAt += performance.now() - state.pausedAt;
    startPanel.classList.add('hidden');
    if (renderer.domElement.requestPointerLock) renderer.domElement.requestPointerLock();
    return;
  }
  startGame();
});
restartButton.addEventListener('click', startGame);
renderer.domElement.addEventListener('pointerdown', (event) => { if (event.button === 0) shoot(); });
document.addEventListener('mousemove', (event) => {
  if (!state.running || (!document.pointerLockElement && event.buttons === 0)) return;
  const sensitivity = document.pointerLockElement ? .0018 : .003;
  state.yaw -= event.movementX * sensitivity;
  state.pitch = THREE.MathUtils.clamp(state.pitch - event.movementY * sensitivity, -1.15, 1.15);
  camera.rotation.set(state.pitch, state.yaw, 0, 'YXZ');
});
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === renderer.domElement;
  if (state.wasLocked && !locked && state.running) pauseGame();
  state.wasLocked = locked;
});
document.addEventListener('keydown', (event) => {
  if (event.key.toLowerCase() === 'r' && state.running) {
    state.yaw = 0;
    state.pitch = 0;
    camera.rotation.set(0, 0, 0, 'YXZ');
    showStatus('VISÉE RECENTRÉE');
  }
  if (event.key === 'Escape' && state.running) pauseGame();
});
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
});

function animate() {
  const now = performance.now();
  const delta = Math.min(clock.getDelta(), .05);
  const elapsed = clock.elapsedTime;
  if (state.running) {
    if (state.target) {
      const motion = state.target.userData.motion;
      state.target.position.x = motion.x + Math.sin(elapsed * motion.speed + motion.phase) * motion.amplitude;
      state.target.position.y = state.target.userData.baseY + Math.sin(elapsed * motion.speed * .72 + motion.phase) * .35;
      state.target.rotation.z = Math.sin(elapsed * .45 + motion.phase) * .06;
    }
    updateHud(now);
    if (now >= state.endAt) endGame();
  }
  for (let i = effects.length - 1; i >= 0; i -= 1) {
    const effect = effects[i];
    effect.life -= delta;
    effect.object.position.addScaledVector(effect.velocity, delta);
    if (effect.object.material.transparent) effect.object.material.opacity = Math.max(0, effect.life / effect.maxLife);
    if (effect.life <= 0) {
      scene.remove(effect.object);
      effect.object.geometry.dispose();
      if (effect.object.material !== cyanMaterial && effect.object.material !== pinkMaterial) effect.object.material.dispose();
      effects.splice(i, 1);
    }
  }
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(animate);
