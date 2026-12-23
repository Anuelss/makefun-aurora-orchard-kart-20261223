import { pointOnTrack } from './track.js';

export const RACERS = [
  { name: 'You', color: '#ffcf3f', trim: '#173f35', skill: 1 },
  { name: 'Mira', color: '#ff5d73', trim: '#fff1f3', skill: 0.985 },
  { name: 'Juno', color: '#42c7ff', trim: '#102a43', skill: 0.975 },
  { name: 'Pesto', color: '#69d66f', trim: '#123d1c', skill: 0.965 },
  { name: 'Vela', color: '#b78cff', trim: '#2b174d', skill: 0.955 },
  { name: 'Bram', color: '#ff8a3d', trim: '#4a2105', skill: 0.945 },
  { name: 'Suki', color: '#ff7ad9', trim: '#4a1038', skill: 0.935 },
  { name: 'Orin', color: '#e8f4ff', trim: '#31556e', skill: 0.925 },
];

export const ITEMS = {
  boost: { label: 'Solar Boost', icon: '»', color: '#ffd23f' },
  shield: { label: 'Bubble Shield', icon: '◎', color: '#63e6ff' },
  slick: { label: 'Jam Slick', icon: '●', color: '#c94f9e' },
  magnet: { label: 'Comet Magnet', icon: '✦', color: '#9dff8f' },
};

export function createKart(index) {
  const row = Math.floor(index / 2);
  const lane = index % 2 === 0 ? -42 : 42;
  const progress = -18 - row * 17;
  const start = pointOnTrack(progress, lane);
  return {
    id: index,
    ...RACERS[index],
    x: start.x,
    y: start.y,
    angle: start.angle,
    velocityX: 0,
    velocityY: 0,
    speed: 0,
    progress,
    totalProgress: progress,
    nearest: ((Math.round(progress) % 720) + 720) % 720,
    lane,
    lap: 1,
    finished: false,
    finishTime: 0,
    item: null,
    boostTime: 0,
    shieldTime: 0,
    spinTime: 0,
    driftCharge: 0,
    drifting: false,
    offroad: false,
    aiLane: lane,
    aiWobble: index * 1.73,
    itemCooldown: 0,
  };
}

export function rollItem(position, totalRacers, random = Math.random) {
  const comeback = totalRacers <= 1 ? 0 : (position - 1) / (totalRacers - 1);
  const roll = random();
  if (position >= 6 && roll < 0.34) return 'magnet';
  if (roll < 0.38 + comeback * 0.18) return 'boost';
  if (roll < 0.68) return 'shield';
  return 'slick';
}
