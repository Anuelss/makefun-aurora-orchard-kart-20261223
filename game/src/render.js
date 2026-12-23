import { DECORATIONS, SAMPLES, TRACK_WIDTH, pointOnTrack } from './track.js';
import { ITEMS } from './karts.js';

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

function drawWorldBackground(ctx, camera, width, height) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, '#173f35');
  gradient.addColorStop(0.55, '#1d5c43');
  gradient.addColorStop(1, '#123528');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.translate(width / 2 - camera.x, height / 2 - camera.y);
  ctx.globalAlpha = 0.16;
  for (let i = 0; i < 42; i++) {
    ctx.fillStyle = i % 2 ? '#dfffc9' : '#79d99a';
    ctx.beginPath();
    ctx.ellipse(-1050 + (i % 7) * 350, -850 + Math.floor(i / 7) * 300, 230, 92, i * 0.37, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const decoration of DECORATIONS) drawDecoration(ctx, decoration);
  drawTrack(ctx);
  ctx.restore();
}

function drawDecoration(ctx, item) {
  ctx.save();
  ctx.translate(item.x, item.y);
  if (item.kind === 0 || item.kind === 1) {
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    ctx.beginPath(); ctx.ellipse(8, 12, item.size, item.size * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(-4, 0, 8, item.size * 0.75);
    ctx.fillStyle = item.kind ? '#2f9e5f' : '#ff9f68';
    for (const [x, y, r] of [[0, -item.size * 0.55, item.size], [-item.size * 0.55, -item.size * 0.2, item.size * 0.72], [item.size * 0.55, -item.size * 0.2, item.size * 0.72]]) {
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff3a6';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(Math.sin(i * 2.4 + item.hue * 9) * item.size * 0.7, -item.size * 0.45 + Math.cos(i * 1.7) * item.size * 0.35, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (item.kind === 2) {
    ctx.fillStyle = '#f7e8b0';
    ctx.beginPath(); ctx.arc(0, 0, item.size * 0.42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.moveTo(-item.size * 0.7, 0); ctx.lineTo(0, -item.size); ctx.lineTo(item.size * 0.7, 0); ctx.closePath(); ctx.fill();
  } else if (item.kind === 3) {
    ctx.fillStyle = 'rgba(126,231,255,.55)';
    ctx.beginPath(); ctx.ellipse(0, 0, item.size * 1.5, item.size * 0.55, item.hue, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 3; ctx.stroke();
  } else {
    ctx.fillStyle = '#fff8dc';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(Math.cos(i) * item.size * 0.55, Math.sin(i) * item.size * 0.35, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function strokeTrack(ctx, width, style, dash = []) {
  ctx.beginPath();
  SAMPLES.forEach((sample, index) => {
    if (index === 0) ctx.moveTo(sample.x, sample.y);
    else ctx.lineTo(sample.x, sample.y);
  });
  ctx.closePath();
  ctx.lineWidth = width;
  ctx.strokeStyle = style;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.setLineDash(dash);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawTrack(ctx) {
  strokeTrack(ctx, TRACK_WIDTH + 42, 'rgba(0,0,0,.24)');
  strokeTrack(ctx, TRACK_WIDTH + 24, '#f4e7bd');
  strokeTrack(ctx, TRACK_WIDTH + 10, '#d94f4f');
  strokeTrack(ctx, TRACK_WIDTH, '#334155');
  strokeTrack(ctx, TRACK_WIDTH - 18, '#3d4b63');
  strokeTrack(ctx, 5, 'rgba(255,255,255,.72)', [34, 34]);

  // Shortcut ribbon: tempting, narrow, and visibly rougher than the circuit.
  ctx.save();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 54;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const a = pointOnTrack(612, 58);
  const b = pointOnTrack(660, 150);
  const c = pointOnTrack(704, 62);
  ctx.moveTo(a.x, a.y);
  ctx.quadraticCurveTo(b.x, b.y, c.x, c.y);
  ctx.stroke();
  ctx.fillStyle = '#173f35';
  ctx.font = '900 25px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText('SHORTCUT', b.x, b.y - 42);
  ctx.restore();

  drawStartFinish(ctx);
  drawTrackSigns(ctx);
}

function drawStartFinish(ctx) {
  const center = pointOnTrack(0, 0);
  ctx.save();
  ctx.translate(center.x, center.y);
  ctx.rotate(center.angle);
  const cell = TRACK_WIDTH / 8;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 8; col++) {
      ctx.fillStyle = (row + col) % 2 ? '#111827' : '#ffffff';
      ctx.fillRect(-cell / 2 + row * cell, -TRACK_WIDTH / 2 + col * cell, cell, cell);
    }
  }
  ctx.fillStyle = '#ffcf3f';
  ctx.fillRect(-8, -TRACK_WIDTH / 2 - 34, 16, 34);
  ctx.fillRect(-8, TRACK_WIDTH / 2, 16, 34);
  ctx.restore();
}

function drawTrackSigns(ctx) {
  const signs = [
    [96, -132, 'ITEMS'], [262, 132, 'GLASS BEND'], [426, -132, 'ITEMS'],
    [548, 132, 'RIVER BRIDGE'], [650, -138, 'FINAL TURN'],
  ];
  ctx.save();
  ctx.font = '900 24px system-ui';
  ctx.textAlign = 'center';
  for (const [progress, lane, label] of signs) {
    const point = pointOnTrack(progress, lane);
    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.rotate(point.angle);
    ctx.fillStyle = '#fff8dc';
    roundedRect(ctx, -78, -24, 156, 48, 14); ctx.fill();
    ctx.strokeStyle = '#173f35'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#173f35';
    ctx.fillText(label, 0, 8);
    ctx.restore();
  }
  ctx.restore();
}

export function drawItemBoxes(ctx, boxes, time) {
  for (const box of boxes) {
    if (!box.active) continue;
    const point = pointOnTrack(box.progress, box.lane);
    const bob = Math.sin(time * 4 + box.progress) * 5;
    ctx.save();
    ctx.translate(point.x, point.y + bob);
    ctx.rotate(Math.sin(time * 2 + box.progress) * 0.16);
    ctx.shadowColor = 'rgba(255,210,63,.9)';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#ffcf3f';
    roundedRect(ctx, -24, -24, 48, 48, 12); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = '#173f35';
    ctx.font = '900 34px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 2);
    ctx.restore();
  }
}

export function drawSlicks(ctx, slicks) {
  for (const slick of slicks) {
    ctx.save();
    ctx.translate(slick.x, slick.y);
    ctx.fillStyle = 'rgba(201,79,158,.82)';
    ctx.beginPath(); ctx.ellipse(0, 0, 34, 22, slick.angle, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    ctx.beginPath(); ctx.ellipse(-9, -6, 13, 6, slick.angle, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

export function drawKart(ctx, kart, time) {
  ctx.save();
  ctx.translate(kart.x, kart.y);
  ctx.rotate(kart.angle + (kart.spinTime > 0 ? Math.sin(time * 28) * 0.9 : 0));

  if (kart.boostTime > 0) {
    const flame = 34 + Math.sin(time * 42 + kart.id) * 12;
    const gradient = ctx.createLinearGradient(-28, 0, -28 - flame, 0);
    gradient.addColorStop(0, '#fff7ae');
    gradient.addColorStop(0.45, '#ffb703');
    gradient.addColorStop(1, 'rgba(255,80,0,0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(-27, -13); ctx.lineTo(-28 - flame, 0); ctx.lineTo(-27, 13); ctx.closePath(); ctx.fill();
  }

  ctx.fillStyle = 'rgba(0,0,0,.28)';
  ctx.beginPath(); ctx.ellipse(4, 8, 39, 24, 0, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#111827';
  for (const [x, y] of [[-22, -24], [22, -24], [-22, 24], [22, 24]]) {
    roundedRect(ctx, x - 11, y - 8, 22, 16, 6); ctx.fill();
    ctx.fillStyle = '#e5e7eb';
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111827';
  }

  ctx.fillStyle = kart.color;
  roundedRect(ctx, -34, -24, 68, 48, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = kart.trim;
  roundedRect(ctx, -8, -18, 34, 36, 12); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(34, -15); ctx.lineTo(52, 0); ctx.lineTo(34, 15); ctx.closePath(); ctx.fill();

  ctx.fillStyle = '#ffe0bd';
  ctx.beginPath(); ctx.arc(5, 0, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = kart.color;
  ctx.beginPath(); ctx.arc(2, 0, 14, Math.PI * 0.55, Math.PI * 1.45); ctx.fill();
  ctx.fillStyle = '#173f35';
  ctx.font = '900 15px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(kart.id + 1), -20, 0);

  if (kart.shieldTime > 0) {
    ctx.strokeStyle = 'rgba(99,230,255,.95)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 51 + Math.sin(time * 7) * 3, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(kart.x, kart.y - 58);
  ctx.font = '800 17px system-ui';
  ctx.textAlign = 'center';
  const label = kart.id === 0 ? 'YOU' : kart.name.toUpperCase();
  const width = ctx.measureText(label).width + 22;
  ctx.fillStyle = kart.id === 0 ? '#ffcf3f' : 'rgba(8,32,25,.78)';
  roundedRect(ctx, -width / 2, -16, width, 30, 15); ctx.fill();
  ctx.fillStyle = kart.id === 0 ? '#173f35' : '#ffffff';
  ctx.fillText(label, 0, 6);
  ctx.restore();
}

function drawHud(ctx, state, width) {
  const player = state.karts[0];
  ctx.save();
  ctx.fillStyle = 'rgba(7,30,24,.82)';
  roundedRect(ctx, 24, 22, 430, 118, 24); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px system-ui';
  ctx.fillText('AURORA ORCHARD KART', 48, 66);
  ctx.font = '800 25px system-ui';
  ctx.fillStyle = '#ffcf3f';
  ctx.fillText(`LAP ${Math.min(player.lap, state.totalLaps)}/${state.totalLaps}`, 48, 108);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`POS ${state.playerPosition}/8`, 190, 108);
  ctx.fillText(`${Math.round(Math.abs(player.speed) * 0.36)} km/h`, 318, 108);

  const item = player.item ? ITEMS[player.item] : null;
  ctx.fillStyle = 'rgba(7,30,24,.82)';
  roundedRect(ctx, width - 292, 22, 268, 118, 24); ctx.fill();
  ctx.strokeStyle = item ? item.color : 'rgba(255,255,255,.28)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 20px system-ui';
  ctx.fillText('ITEM  [SPACE]', width - 262, 58);
  ctx.font = '900 27px system-ui';
  ctx.fillStyle = item ? item.color : '#9fb8ad';
  ctx.fillText(item ? `${item.icon} ${item.label}` : 'Drive through ?', width - 262, 104);

  drawMinimap(ctx, state, width);
  drawStandings(ctx, state, width);
  ctx.restore();
}

function drawMinimap(ctx, state, width) {
  const boxX = width - 292;
  const boxY = 470;
  ctx.fillStyle = 'rgba(7,30,24,.78)';
  roundedRect(ctx, boxX, boxY, 268, 218, 24); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.stroke();
  ctx.save();
  ctx.translate(boxX + 134, boxY + 112);
  ctx.scale(0.145, 0.125);
  ctx.beginPath();
  SAMPLES.forEach((sample, index) => index ? ctx.lineTo(sample.x, sample.y) : ctx.moveTo(sample.x, sample.y));
  ctx.closePath();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 34; ctx.stroke();
  ctx.strokeStyle = '#334155'; ctx.lineWidth = 22; ctx.stroke();
  for (const kart of state.karts) {
    ctx.fillStyle = kart.color;
    ctx.beginPath(); ctx.arc(kart.x, kart.y, kart.id === 0 ? 52 : 38, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#10251f'; ctx.lineWidth = 10; ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 18px system-ui';
  ctx.fillText('ORCHARD CIRCUIT', boxX + 24, boxY + 32);
}

function drawStandings(ctx, state, width) {
  const ordered = [...state.karts].sort((a, b) => b.totalProgress - a.totalProgress);
  ctx.fillStyle = 'rgba(7,30,24,.72)';
  roundedRect(ctx, 24, 470, 250, 218, 24); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 20px system-ui';
  ctx.fillText('RACE ORDER', 48, 506);
  ctx.font = '800 19px system-ui';
  ordered.forEach((kart, index) => {
    ctx.fillStyle = kart.color;
    ctx.beginPath(); ctx.arc(58, 536 + index * 19, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = kart.id === 0 ? '#ffcf3f' : '#ffffff';
    ctx.fillText(`${index + 1}. ${kart.name}  L${Math.min(kart.lap, state.totalLaps)}`, 76, 543 + index * 19);
  });
}

function drawCenterMessage(ctx, state, width, height) {
  let title = '';
  let subtitle = '';
  if (state.phase === 'grid') {
    title = 'AURORA ORCHARD KART';
    subtitle = '8 karts on the grid · 3 laps · Click or press Enter to race';
  } else if (state.phase === 'countdown') {
    title = state.countdown > 0.35 ? String(Math.ceil(state.countdown)) : 'GO!';
    subtitle = 'Drift the glass bend, grab items, cross the finish first';
  } else if (state.phase === 'finished') {
    title = state.playerPosition === 1 ? 'YOU WIN!' : `FINISHED ${state.playerPosition}${['st','nd','rd'][state.playerPosition - 1] || 'th'}`;
    subtitle = 'Press R to race again';
  } else if (state.messageTime > 0) {
    title = state.message;
    subtitle = state.submessage;
  }
  if (!title) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,.55)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffffff';
  ctx.font = state.phase === 'countdown' ? '900 132px system-ui' : '900 58px system-ui';
  ctx.fillText(title, width / 2, height * 0.34);
  ctx.font = '800 27px system-ui';
  ctx.fillStyle = '#ffef9f';
  ctx.fillText(subtitle, width / 2, height * 0.34 + 52);
  ctx.restore();
}

export function renderGame(ctx, state, width, height) {
  const player = state.karts[0];
  const lookAhead = state.phase === 'grid' ? 0 : 90;
  const camera = {
    x: player.x + Math.cos(player.angle) * lookAhead,
    y: player.y + Math.sin(player.angle) * lookAhead,
  };
  if (state.shot === 'grid') {
    const start = pointOnTrack(-72, 0);
    camera.x = start.x;
    camera.y = start.y;
  }
  drawWorldBackground(ctx, camera, width, height);
  ctx.save();
  ctx.translate(width / 2 - camera.x, height / 2 - camera.y);
  drawSlicks(ctx, state.slicks);
  drawItemBoxes(ctx, state.itemBoxes, state.time);
  const sorted = [...state.karts].sort((a, b) => a.y - b.y);
  for (const kart of sorted) drawKart(ctx, kart, state.time);
  ctx.restore();
  drawHud(ctx, state, width);
  drawCenterMessage(ctx, state, width, height);
}
