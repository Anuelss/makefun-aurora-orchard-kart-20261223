import { ITEM_BOX_SPOTS, SAMPLE_COUNT, TRACK_WIDTH, nearestTrackPoint, pointOnTrack, progressDelta } from './track.js';
import { createKart, rollItem } from './karts.js';
import { renderGame } from './render.js';

const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  phase: 'grid',
  shot,
  time: 0,
  countdown: 3,
  totalLaps: 3,
  karts: Array.from({ length: 8 }, (_, index) => createKart(index)),
  itemBoxes: ITEM_BOX_SPOTS.map((spot) => ({ ...spot, active: true, respawn: 0 })),
  slicks: [],
  playerPosition: 1,
  message: '',
  submessage: '',
  messageTime: 0,
  raceTime: 0,
};

const keys = new Set();
addEventListener('keydown', (event) => {
  keys.add(event.code);
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
  if ((event.code === 'Enter' || event.code === 'Space') && state.phase === 'grid') startCountdown();
  if (event.code === 'KeyR' && state.phase === 'finished') resetRace();
});
addEventListener('keyup', (event) => keys.delete(event.code));
canvas.addEventListener('pointerdown', () => {
  if (state.phase === 'grid') startCountdown();
  else if (state.phase === 'racing') useItem(state.karts[0]);
});

function resetRace() {
  state.karts = Array.from({ length: 8 }, (_, index) => createKart(index));
  state.itemBoxes.forEach((box) => { box.active = true; box.respawn = 0; });
  state.slicks = [];
  state.phase = 'grid';
  state.raceTime = 0;
  state.messageTime = 0;
}

function startCountdown() {
  if (state.phase !== 'grid') return;
  state.phase = 'countdown';
  state.countdown = 3.2;
}

function showMessage(message, submessage = '') {
  state.message = message;
  state.submessage = submessage;
  state.messageTime = 2.2;
}

function angleDifference(target, current) {
  let difference = target - current;
  while (difference > Math.PI) difference -= Math.PI * 2;
  while (difference < -Math.PI) difference += Math.PI * 2;
  return difference;
}

function updatePositions() {
  const ordered = [...state.karts].sort((a, b) => b.totalProgress - a.totalProgress);
  state.playerPosition = ordered.findIndex((kart) => kart.id === 0) + 1;
  return ordered;
}

function useItem(kart) {
  if (!kart.item || kart.finished) return;
  const item = kart.item;
  kart.item = null;
  if (item === 'boost') {
    kart.boostTime = Math.max(kart.boostTime, 1.65);
    if (kart.id === 0) showMessage('SOLAR BOOST!', 'Clean exit, full send');
  } else if (item === 'shield') {
    kart.shieldTime = 6;
    if (kart.id === 0) showMessage('BUBBLE SHIELD', 'One slick cannot spin you');
  } else if (item === 'slick') {
    state.slicks.push({
      x: kart.x - Math.cos(kart.angle) * 58,
      y: kart.y - Math.sin(kart.angle) * 58,
      angle: kart.angle,
      owner: kart.id,
      life: 18,
    });
    if (kart.id === 0) showMessage('JAM SLICK DROPPED', 'Watch the kart behind you');
  } else if (item === 'magnet') {
    kart.boostTime = Math.max(kart.boostTime, 2.6);
    const ordered = updatePositions();
    const ahead = ordered[Math.max(0, ordered.findIndex((entry) => entry.id === kart.id) - 1)];
    if (ahead && ahead.id !== kart.id) {
      kart.velocityX += Math.cos(kart.angle) * 180;
      kart.velocityY += Math.sin(kart.angle) * 180;
    }
    if (kart.id === 0) showMessage('COMET MAGNET!', 'Comeback boost engaged');
  }
}

function collectItems(kart) {
  if (kart.item) return;
  for (const box of state.itemBoxes) {
    if (!box.active) continue;
    const point = pointOnTrack(box.progress, box.lane);
    const dx = kart.x - point.x;
    const dy = kart.y - point.y;
    if (dx * dx + dy * dy < 48 * 48) {
      box.active = false;
      box.respawn = 7;
      const ordered = updatePositions();
      const position = ordered.findIndex((entry) => entry.id === kart.id) + 1;
      kart.item = rollItem(position, state.karts.length);
      if (kart.id === 0) showMessage('ITEM PICKED UP', 'Press Space when the moment is right');
      break;
    }
  }
}

function hitSlicks(kart) {
  for (const slick of state.slicks) {
    if (slick.owner === kart.id && slick.life > 17.4) continue;
    const dx = kart.x - slick.x;
    const dy = kart.y - slick.y;
    if (dx * dx + dy * dy < 42 * 42 && kart.spinTime <= 0) {
      if (kart.shieldTime > 0) {
        kart.shieldTime = 0;
        slick.life = 0;
        if (kart.id === 0) showMessage('SHIELD SAVED YOU', 'The jam slick popped the bubble');
      } else {
        kart.spinTime = 1.15;
        kart.speed *= 0.22;
        kart.velocityX *= 0.25;
        kart.velocityY *= 0.25;
        slick.life = 0;
        if (kart.id === 0) showMessage('SPUN OUT!', 'One spin, then you are rolling again');
      }
    }
  }
}

function drivePlayer(kart, dt) {
  const throttle = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
    (keys.has('KeyS') || keys.has('ArrowDown') ? 0.72 : 0);
  const steering = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
    (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  const wantsDrift = keys.has('ShiftLeft') || keys.has('ShiftRight');
  return { throttle, steering, wantsDrift };
}

function driveAi(kart, dt) {
  const ordered = updatePositions();
  const position = ordered.findIndex((entry) => entry.id === kart.id) + 1;
  const rubberBand = position >= 6 ? 1.045 : position === 1 ? 0.982 : 1;
  const lookAhead = 46 + Math.abs(kart.speed) * 0.11;
  const targetLane = Math.sin(state.time * 0.55 + kart.aiWobble) * 38;
  const target = pointOnTrack(kart.totalProgress + lookAhead, targetLane);
  const desired = Math.atan2(target.y - kart.y, target.x - kart.x);
  const steering = Math.max(-1, Math.min(1, angleDifference(desired, kart.angle) * 2.4));
  const bend = Math.abs(target.curvature);
  const throttle = bend > 0.72 ? 0.58 : bend > 0.42 ? 0.78 : 1;
  kart.itemCooldown -= dt;
  if (kart.item && kart.itemCooldown <= 0 && Math.random() < dt * 0.22) {
    useItem(kart);
    kart.itemCooldown = 4;
  }
  return { throttle, steering, wantsDrift: bend > 0.5 && Math.abs(steering) > 0.45, pace: kart.skill * rubberBand };
}

function updateKart(kart, dt) {
  if (kart.finished) {
    kart.speed *= Math.pow(0.35, dt);
  }
  const control = kart.id === 0 ? drivePlayer(kart, dt) : driveAi(kart, dt);
  const pace = control.pace || 1;
  const nearest = nearestTrackPoint(kart.x, kart.y, kart.nearest);
  kart.nearest = nearest.index;
  kart.lane = nearest.lane;
  kart.offroad = nearest.distance > TRACK_WIDTH / 2;
  const shortcutLane = nearest.index > 600 && nearest.index < 715 && nearest.lane > 55 && nearest.lane < 190;
  const surfaceDrag = kart.offroad && !shortcutLane ? 0.48 : 1;

  kart.boostTime = Math.max(0, kart.boostTime - dt);
  kart.shieldTime = Math.max(0, kart.shieldTime - dt);
  kart.spinTime = Math.max(0, kart.spinTime - dt);

  const topSpeed = (kart.boostTime > 0 ? 560 : 405) * pace * surfaceDrag;
  const acceleration = (kart.boostTime > 0 ? 430 : 285) * pace;
  if (state.phase === 'racing' && kart.spinTime <= 0 && !kart.finished) {
    kart.speed += control.throttle * acceleration * dt;
  }
  kart.speed -= kart.speed * (kart.offroad && !shortcutLane ? 1.45 : 0.42) * dt;
  kart.speed = Math.max(-125, Math.min(topSpeed, kart.speed));

  const speedFactor = Math.min(1, Math.abs(kart.speed) / 210);
  kart.drifting = Boolean(control.wantsDrift && Math.abs(control.steering) > 0.2 && Math.abs(kart.speed) > 190 && kart.spinTime <= 0);
  const turnRate = (kart.drifting ? 3.15 : 2.18) * speedFactor * Math.sign(kart.speed || 1);
  if (kart.spinTime <= 0) kart.angle += control.steering * turnRate * dt;

  if (kart.drifting) {
    kart.driftCharge = Math.min(1.4, kart.driftCharge + dt);
    kart.speed *= Math.pow(0.82, dt);
  } else if (kart.driftCharge > 0.42) {
    kart.boostTime = Math.max(kart.boostTime, 0.55 + kart.driftCharge * 0.55);
    if (kart.id === 0) showMessage('DRIFT BOOST!', 'Released at exactly the right time');
    kart.driftCharge = 0;
  } else {
    kart.driftCharge = Math.max(0, kart.driftCharge - dt * 2);
  }

  const grip = kart.drifting ? 3.2 : 8.5;
  const desiredX = Math.cos(kart.angle) * kart.speed;
  const desiredY = Math.sin(kart.angle) * kart.speed;
  const blend = 1 - Math.exp(-grip * dt);
  kart.velocityX += (desiredX - kart.velocityX) * blend;
  kart.velocityY += (desiredY - kart.velocityY) * blend;
  kart.x += kart.velocityX * dt;
  kart.y += kart.velocityY * dt;

  const after = nearestTrackPoint(kart.x, kart.y, kart.nearest);
  const delta = progressDelta(kart.progress, after.index);
  if (Math.abs(delta) < 80) kart.totalProgress += delta;
  kart.progress = after.index;
  kart.nearest = after.index;

  const completedLaps = Math.floor(Math.max(0, kart.totalProgress) / SAMPLE_COUNT);
  const newLap = Math.min(state.totalLaps + 1, completedLaps + 1);
  if (newLap !== kart.lap) {
    kart.lap = newLap;
    if (kart.id === 0 && kart.lap <= state.totalLaps) {
      showMessage(kart.lap === state.totalLaps ? 'FINAL LAP!' : `LAP ${kart.lap}`, 'The finish line is waiting');
    }
  }
  if (!kart.finished && kart.totalProgress >= SAMPLE_COUNT * state.totalLaps) {
    kart.finished = true;
    kart.finishTime = state.raceTime;
    if (kart.id === 0) {
      updatePositions();
      state.phase = 'finished';
    }
  }

  collectItems(kart);
  hitSlicks(kart);
}

function separateKarts() {
  for (let i = 0; i < state.karts.length; i++) {
    for (let j = i + 1; j < state.karts.length; j++) {
      const a = state.karts[i];
      const b = state.karts[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 0 && distance < 58) {
        const push = (58 - distance) / 2;
        const nx = dx / distance;
        const ny = dy / distance;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
        const bump = 55;
        a.velocityX -= nx * bump; a.velocityY -= ny * bump;
        b.velocityX += nx * bump; b.velocityY += ny * bump;
      }
    }
  }
}

function update(dt) {
  state.time += dt;
  state.messageTime = Math.max(0, state.messageTime - dt);
  if (state.phase === 'countdown') {
    state.countdown -= dt;
    if (state.countdown <= 0) {
      state.phase = 'racing';
      showMessage('GO!', 'First to cross the finish after 3 laps');
    }
  }
  if (state.phase === 'racing' || state.phase === 'finished') {
    state.raceTime += dt;
    for (const kart of state.karts) updateKart(kart, dt);
    separateKarts();
  }
  for (const box of state.itemBoxes) {
    if (!box.active) {
      box.respawn -= dt;
      if (box.respawn <= 0) box.active = true;
    }
  }
  state.slicks = state.slicks.filter((slick) => (slick.life -= dt) > 0);
  updatePositions();
}

function stageShot(name) {
  if (!name) return;
  state.phase = 'racing';
  state.raceTime = 48;
  const placements = {
    grid: [-24, -41, -58, -75, -92, -109, -126, -143],
    race: [118, 132, 104, 86, 70, 52, 34, 16],
    item: [408, 438, 392, 370, 344, 318, 292, 266],
    finish: [2148, 2118, 2084, 2048, 2008, 1968, 1924, 1878],
  };
  const progress = placements[name] || placements.race;
  state.karts.forEach((kart, index) => {
    const lane = [-42, 42, -48, 48, -30, 30, -54, 54][index];
    const point = pointOnTrack(progress[index], lane);
    kart.x = point.x; kart.y = point.y; kart.angle = point.angle;
    kart.progress = ((progress[index] % SAMPLE_COUNT) + SAMPLE_COUNT) % SAMPLE_COUNT;
    kart.totalProgress = progress[index];
    kart.nearest = Math.round(kart.progress);
    kart.lap = Math.min(3, Math.floor(Math.max(0, progress[index]) / SAMPLE_COUNT) + 1);
    kart.speed = name === 'grid' ? 0 : 330 - index * 13;
    kart.velocityX = Math.cos(point.angle) * kart.speed;
    kart.velocityY = Math.sin(point.angle) * kart.speed;
  });
  if (name === 'grid') state.phase = 'grid';
  if (name === 'race') {
    state.karts[0].item = 'boost';
    state.karts[0].boostTime = 1.2;
    showMessage('DRIFT BOOST!', 'Solar boost ready on Space');
  }
  if (name === 'item') {
    state.karts[0].item = 'magnet';
    state.karts[1].shieldTime = 5;
    state.slicks.push({ x: state.karts[3].x - 70, y: state.karts[3].y + 24, angle: 0.4, owner: 2, life: 12 });
    showMessage('ITEMS IN PLAY', 'Magnet, shield, and a jam slick');
  }
  if (name === 'finish') {
    state.karts[0].boostTime = 1.4;
    state.karts[0].item = 'shield';
    showMessage('FINAL LAP!', 'Cross the chequered finish first');
  }
  updatePositions();
}

stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, Math.max(0, (now - last) / 1000));
  last = now;
  if (!shot) update(dt);
  else state.time += dt;
  renderGame(ctx, state, canvas.width, canvas.height);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
