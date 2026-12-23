// Aurora Orchard circuit: a closed spline through orchard terraces, a glass
// tunnel bend, a river bridge, and one risky grass shortcut near the finish.
export const CONTROL_POINTS = [
  [0, -620], [360, -590], [650, -430], [760, -170], [650, 60],
  [790, 300], [650, 560], [330, 650], [40, 540], [-260, 650],
  [-590, 540], [-760, 250], [-620, 20], [-790, -260], [-610, -520], [-300, -650],
];

export const TRACK_WIDTH = 178;
export const SAMPLE_COUNT = 720;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildTrackSamples() {
  const samples = [];
  const n = CONTROL_POINTS.length;
  const perSegment = SAMPLE_COUNT / n;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL_POINTS[(i + n - 1) % n];
    const p1 = CONTROL_POINTS[i];
    const p2 = CONTROL_POINTS[(i + 1) % n];
    const p3 = CONTROL_POINTS[(i + 2) % n];
    for (let j = 0; j < perSegment; j++) {
      const [x, y] = catmullRom(p0, p1, p2, p3, j / perSegment);
      samples.push({ x, y, angle: 0, curvature: 0 });
    }
  }
  for (let i = 0; i < samples.length; i++) {
    const prev = samples[(i + samples.length - 1) % samples.length];
    const next = samples[(i + 1) % samples.length];
    samples[i].angle = Math.atan2(next.y - prev.y, next.x - prev.x);
    const a = samples[(i + 14) % samples.length].angle;
    let turn = a - samples[i].angle;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    samples[i].curvature = turn;
  }
  return samples;
}

export const SAMPLES = buildTrackSamples();

export function sampleAt(progress) {
  const wrapped = ((progress % SAMPLE_COUNT) + SAMPLE_COUNT) % SAMPLE_COUNT;
  const index = Math.floor(wrapped);
  const next = (index + 1) % SAMPLE_COUNT;
  const mix = wrapped - index;
  const a = SAMPLES[index];
  const b = SAMPLES[next];
  return {
    x: a.x + (b.x - a.x) * mix,
    y: a.y + (b.y - a.y) * mix,
    angle: a.angle,
    curvature: a.curvature,
    index,
  };
}

export function pointOnTrack(progress, lane = 0) {
  const center = sampleAt(progress);
  return {
    x: center.x + Math.cos(center.angle + Math.PI / 2) * lane,
    y: center.y + Math.sin(center.angle + Math.PI / 2) * lane,
    angle: center.angle,
    curvature: center.curvature,
  };
}

export function nearestTrackPoint(x, y, hint = 0) {
  let best = hint;
  let bestDistance = Infinity;
  // Search a generous window around the last known sample. Karts move far
  // less than this in one frame, and the window keeps shortcut progress sane.
  for (let offset = -90; offset <= 130; offset++) {
    const index = ((hint + offset) % SAMPLE_COUNT + SAMPLE_COUNT) % SAMPLE_COUNT;
    const sample = SAMPLES[index];
    const dx = x - sample.x;
    const dy = y - sample.y;
    const distance = dx * dx + dy * dy;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  }
  const sample = SAMPLES[best];
  const side = Math.sign((x - sample.x) * Math.cos(sample.angle + Math.PI / 2) +
    (y - sample.y) * Math.sin(sample.angle + Math.PI / 2)) || 1;
  return { index: best, distance: Math.sqrt(bestDistance), lane: Math.sqrt(bestDistance) * side, sample };
}

export function progressDelta(from, to) {
  let delta = to - from;
  if (delta > SAMPLE_COUNT / 2) delta -= SAMPLE_COUNT;
  if (delta < -SAMPLE_COUNT / 2) delta += SAMPLE_COUNT;
  return delta;
}

export const ITEM_BOX_SPOTS = [
  { progress: 92, lane: -46 }, { progress: 92, lane: 0 }, { progress: 92, lane: 46 },
  { progress: 255, lane: -42 }, { progress: 255, lane: 42 },
  { progress: 418, lane: -48 }, { progress: 418, lane: 0 }, { progress: 418, lane: 48 },
  { progress: 585, lane: -40 }, { progress: 585, lane: 40 },
];

export const DECORATIONS = Array.from({ length: 170 }, (_, i) => {
  const seed = Math.sin(i * 127.1) * 43758.5453;
  const frac = seed - Math.floor(seed);
  const progress = (i * 41 + frac * 80) % SAMPLE_COUNT;
  const lane = (i % 2 ? 1 : -1) * (150 + frac * 330);
  const point = pointOnTrack(progress, lane);
  return { ...point, size: 18 + frac * 34, kind: i % 5, hue: frac };
});
