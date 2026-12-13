// All drawing: a flooded archive of parchment, ink and drowned gold.
// The combat frame shows deck, hand, Ink, enemy intents and the route ahead
// at once — that single frame is the game in miniature.
import { cardById, SUITS } from "./cards.js";
import { intentLabel } from "./enemies.js";
import { ROOM } from "./map.js";
import { costOf, interestOf, canPlay } from "./combat.js";

export const W = 1280, H = 720;
let buttons = [];
export const hitButtons = () => buttons;
function btn(x, y, w, h, action, label, fill = "#8a5a1d") {
  buttons.push({ x, y, w, h, action });
  return { x, y, w, h, label, fill };
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function text(c, s, x, y, size = 18, color = "#f3e9d2", align = "left", bold = false) {
  c.fillStyle = color; c.font = `${bold ? "700 " : ""}${size}px Georgia, serif`;
  c.textAlign = align; c.textBaseline = "middle"; c.fillText(s, x, y);
}
function wrap(c, s, x, y, maxW, size, color, lh = size + 4) {
  c.font = `${size}px Georgia, serif`; c.fillStyle = color; c.textAlign = "center";
  const words = s.split(" "); let line = "", yy = y;
  for (const w of words) {
    if (c.measureText(line + w).width > maxW && line) { c.fillText(line.trim(), x, yy); yy += lh; line = ""; }
    line += w + " ";
  }
  if (line.trim()) c.fillText(line.trim(), x, yy);
  return yy;
}

function backdrop(c, tide = 0) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#1b4a63"); g.addColorStop(0.55, "#256b84"); g.addColorStop(1, "#0e3550");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // drowned shelves
  for (let s = 0; s < 6; s++) {
    const x = 30 + s * 215;
    c.fillStyle = "rgba(94,64,32,0.92)"; c.fillRect(x, 60, 170, 430);
    for (let shelf = 0; shelf < 5; shelf++) {
      c.fillStyle = "#3a2817"; c.fillRect(x, 130 + shelf * 82, 170, 8);
      for (let b = 0; b < 9; b++) {
        const hues = ["#c0503c","#3f83d6","#35a868","#9a5fd0","#d69a2e","#5f87a8"];
        c.fillStyle = hues[(s * 7 + shelf * 3 + b) % hues.length];
        c.globalAlpha = 0.95; c.fillRect(x + 8 + b * 18, 82 + shelf * 82, 13, 48); c.globalAlpha = 1;
      }
    }
  }
  // water
  const wy = 520 - tide * 22;
  const wg = c.createLinearGradient(0, wy, 0, H);
  wg.addColorStop(0, "rgba(80,180,205,0.65)"); wg.addColorStop(1, "rgba(16,80,110,0.94)");
  c.fillStyle = wg; c.fillRect(0, wy, W, H - wy);
  c.strokeStyle = "rgba(180,230,255,0.5)"; c.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const x = (i * 173) % W, y = wy + 8 + ((i * 37) % 60);
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 22, y - 5, x + 46, y); c.stroke();
  }
  // hanging lanterns
  for (const x of [180, 640, 1100]) {
    c.strokeStyle = "#2b1e12"; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 54); c.stroke();
    const lg = c.createRadialGradient(x, 72, 4, x, 72, 90);
    lg.addColorStop(0, "rgba(255,205,110,0.85)"); lg.addColorStop(1, "rgba(255,205,110,0)");
    c.fillStyle = lg; c.beginPath(); c.arc(x, 72, 90, 0, 7); c.fill();
    c.fillStyle = "#ffca6a"; rr(c, x - 11, 56, 22, 30, 6); c.fill();
  }
}

function hud(c, run) {
  c.fillStyle = "rgba(4,26,40,0.94)"; c.fillRect(0, 0, W, 54);
  text(c, `❤ HP ${Math.max(0, run.hp)}/${run.maxHp}`, 24, 28, 24, "#ffb3c1", "left", true);
  text(c, `🪙 ${run.gold}`, 215, 28, 23, "#ffe08a", "left", true);
  text(c, `ROOM ${run.roomsDone + 1}/15 · FLOOR ${run.floor}/3`, 320, 28, 21, "#ffffff", "left", true);
  text(c, `🌊 TIDE ${run.tide}`, 650, 28, 21, "#aee6ff", "left", true);
  text(c, `DECK ${run.deck.length}`, 790, 28, 21, "#ffffff", "left", true);
  const relics = run.relics.map((r) => r.glyph).join(" ");
  text(c, relics ? `RELICS ${relics}` : "RELICS —", 1256, 28, 19, "#ffe9b8", "right", true);
}

function objectiveBanner(c, left, right) {
  c.fillStyle = "#f2c14e"; c.fillRect(0, 54, W, 40);
  c.fillStyle = "#8a1f1f"; c.fillRect(0, 92, W, 4);
  text(c, left, 24, 75, 21, "#2b1608", "left", true);
  text(c, right, 1256, 75, 19, "#5c1a1a", "right", true);
}
export function drawCard(c, run, b, card, x, y, w = 152, h = 212, action = null) {
  const def = cardById(card.id), suit = SUITS[def.suit];
  const playable = !b || canPlay(run, b, card);
  c.save();
  c.shadowColor = "rgba(0,0,0,0.55)"; c.shadowBlur = 12; c.shadowOffsetY = 5;
  const g = c.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, "#f6ead0"); g.addColorStop(1, "#e2cfa3");
  c.fillStyle = g; rr(c, x, y, w, h, 12); c.fill(); c.restore();
  c.strokeStyle = suit.color; c.lineWidth = 4; rr(c, x + 3, y + 3, w - 6, h - 6, 10); c.stroke();
  c.fillStyle = suit.color; rr(c, x + 3, y + 3, w - 6, 40, 9); c.fill();
  wrap(c, def.name, x + w / 2 + 18, y + 17, w - 54, 16.5, "#ffffff", 18);
  // cost orb
  c.fillStyle = "#123a5c"; c.beginPath(); c.arc(x + 20, y + 20, 17, 0, 7); c.fill();
  c.strokeStyle = "#8fd3f4"; c.lineWidth = 2; c.stroke();
  text(c, String(b ? costOf(run, b, card) : def.cost), x + 20, y + 21, 20, "#fff", "center", true);
  text(c, `${suit.glyph} ${def.suit.toUpperCase()}`, x + w / 2, y + 56, 14.5, suit.ink, "center", true);
  // art window: suit sigil over waves
  c.fillStyle = suit.color; c.globalAlpha = 0.18; rr(c, x + 14, y + 68, w - 28, 52, 8); c.fill(); c.globalAlpha = 1;
  text(c, suit.glyph, x + w / 2, y + 94, 48, suit.color, "center", true);
  wrap(c, def.text, x + w / 2, y + 134, w - 20, 15, "#1d1408", 19);
  if (card.held > 0) {
    c.fillStyle = "#2e7d4f"; rr(c, x + 10, y + h - 30, w - 20, 22, 8); c.fill();
    text(c, `▲ INTEREST +${interestOf(run, card)}`, x + w / 2, y + h - 19, 14.5, "#fff", "center", true);
  } else if (def.debt) {
    c.fillStyle = "#8a1f1f"; rr(c, x + 10, y + h - 30, w - 20, 22, 8); c.fill();
    text(c, "DEBT — PAY NEXT", x + w / 2, y + h - 19, 14, "#fff", "center", true);
  }
  if (card.waterlogged) text(c, "💧 Waterlogged", x + w / 2, y + h - 42, 12, "#2e5fa3", "center", true);
  if (!playable) { c.fillStyle = "rgba(10,20,30,0.45)"; rr(c, x, y, w, h, 12); c.fill(); }
  if (action) buttons.push({ x, y, w, h, action });
}

function drawEnemy(c, e, x, y, scale = 1) {
  const hues = { normal: "#3d5a73", elite: "#6d3fa0", boss: "#8a1f1f" };
  const col = hues[e.kind] || "#3d5a73";
  c.save(); c.translate(x, y); c.scale(scale, scale);
  // cloak
  c.fillStyle = col; c.beginPath();
  c.moveTo(-58, 120); c.quadraticCurveTo(-70, -30, 0, -78);
  c.quadraticCurveTo(70, -30, 58, 120); c.closePath(); c.fill();
  c.fillStyle = "rgba(0,0,0,0.25)"; c.beginPath();
  c.moveTo(0, -78); c.quadraticCurveTo(70, -30, 58, 120); c.lineTo(0, 120); c.closePath(); c.fill();
  // face + eyes
  c.fillStyle = "#e8dcc0"; c.beginPath(); c.arc(0, -42, 30, 0, 7); c.fill();
  c.fillStyle = "#101820";
  c.beginPath(); c.arc(-11, -46, 4.5, 0, 7); c.arc(11, -46, 4.5, 0, 7); c.fill();
  c.strokeStyle = "#101820"; c.lineWidth = 3;
  c.beginPath(); c.arc(0, -24, 10, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  // hat / crown
  if (e.kind === "boss") { c.fillStyle = "#e9b949"; c.beginPath(); c.moveTo(-28,-66); c.lineTo(-28,-92); c.lineTo(-12,-74); c.lineTo(0,-98); c.lineTo(12,-74); c.lineTo(28,-92); c.lineTo(28,-66); c.closePath(); c.fill(); }
  else { c.fillStyle = "#1d2c3a"; c.fillRect(-36, -74, 72, 10); c.fillRect(-22, -100, 44, 28); }
  // ledger book in hands
  c.fillStyle = "#f0e2c4"; rr(c, -34, 34, 68, 48, 4); c.fill();
  c.strokeStyle = "#8a5a1d"; c.lineWidth = 2; rr(c, -34, 34, 68, 48, 4); c.stroke();
  c.beginPath(); c.moveTo(0, 34); c.lineTo(0, 82); c.stroke();
  text(c, "§ §", 0, 58, 18, "#8a1f1f", "center", true);
  c.restore();
  // intent pill
  if (e.intent) {
    const label = intentLabel(e.intent) + (e.intent.counter ? ` vs ${e.intent.counter}` : "");
    c.font = "700 22px Georgia, serif";
    const w = c.measureText(label).width + 40;
    c.fillStyle = e.intent.kind === "attack" ? "#8a1f1f" : "#1d4e5f";
    rr(c, x - w / 2, y - 176 * scale, w, 44, 22); c.fill();
    c.strokeStyle = "#ffffff"; c.lineWidth = 3; c.stroke();
    text(c, label, x, y - 153 * scale, 22, "#ffffff", "center", true);
  }
  text(c, e.name, x, y + 140 * scale, 23, "#ffffff", "center", true);
  // hp bar
  const bw = 170 * scale;
  c.fillStyle = "rgba(0,0,0,0.6)"; rr(c, x - bw / 2, y + 154 * scale, bw, 26, 11); c.fill();
  c.fillStyle = e.hp / e.maxHp > 0.35 ? "#c0392b" : "#ff6b6b";
  rr(c, x - bw / 2 + 2, y + 156 * scale, Math.max(0, (bw - 4) * e.hp / e.maxHp), 22, 10); c.fill();
  text(c, `${Math.max(0, e.hp)}/${e.maxHp}${e.block ? `  ⛨${e.block}` : ""}${e.weaken ? `  weak${e.weaken}` : ""}${e.vulnerable ? `  vuln${e.vulnerable}` : ""}`,
    x, y + 168 * scale, 17, "#fff", "center", true);
}

function drawButton(c, b) {
  c.save(); c.shadowColor = "rgba(0,0,0,0.5)"; c.shadowBlur = 8; c.shadowOffsetY = 3;
  c.fillStyle = b.fill; rr(c, b.x, b.y, b.w, b.h, 12); c.fill(); c.restore();
  c.strokeStyle = "#f3e9d2"; c.lineWidth = 1.5; rr(c, b.x, b.y, b.w, b.h, 12); c.stroke();
  text(c, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 19, "#fff8e7", "center", true);
}

export function render(c, s) {
  buttons = [];
  const run = s.run;
  backdrop(c, run ? run.tide : 0);
  if (s.screen === "title") {
    text(c, "LEDGER OF THE DROWNED", 640, 150, 64, "#f6ead0", "center", true);
    text(c, "A roguelike deckbuilder in a flooded bank", 640, 205, 26, "#8fd3f4", "center");
    wrap(c, "60 cards · 4 suits · 12 debtors + 3 elites + 3 bosses · 18 relics · 8 events · 15 rooms a run. Hold cards to grow Interest. Play Debt cards now, pay Ink next turn. The Tide rises every floor — and the Ledger remembers your favourite suit.",
      640, 275, 880, 21, "#f3e9d2", 30);
    drawButton(c, btn(490, 400, 300, 64, "newrun", "▶  NEW RUN"));
    text(c, "Click cards to play · keys 1-9 play · E ends turn · click an enemy to target it", 640, 510, 18, "#cfe6f5", "center");
    if (s.meta.runs) text(c, `Runs ${s.meta.runs} · Wins ${s.meta.wins}${s.meta.entry ? " · a Ledger Entry waits in your starter deck" : ""}`, 640, 550, 17, "#ffe08a", "center");
    return;
  }
  hud(c, run);
  if (s.screen === "combat") return renderCombat(c, s);
  if (s.screen === "map") return renderMap(c, s);
  if (s.screen === "draft") return renderDraft(c, s);
  if (s.screen === "shop") return renderShop(c, s);
  if (s.screen === "event") return renderEvent(c, s);
  if (s.screen === "rest") return renderRest(c, s);
  if (s.screen === "victory" || s.screen === "gameover") {
    const win = s.screen === "victory";
    text(c, win ? "THE BOOKS ARE BALANCED" : "THE LEDGER CLOSES ON YOU", 640, 190, 52, win ? "#ffe08a" : "#ff8fa3", "center", true);
    wrap(c, win ? "The Auditor Supreme signs, sinks, and is filed under Paid. The water, for once, goes down."
      : "Your deck drifts away page by page. But one Ledger Entry survives — the next collector starts stronger.",
      640, 265, 820, 22, "#f3e9d2", 32);
    text(c, `Floors cleared ${win ? 3 : run.floor - 1} · Rooms ${run.roomsDone}/15 · Cards played ${run.cardsPlayed} · Gold left ${run.gold} · Final Tide ${run.tide} · Relics ${run.relics.length}`,
      640, 360, 21, "#cfe6f5", "center", true);
    drawButton(c, btn(490, 430, 300, 64, "newrun", "▶  NEW RUN"));
    return;
  }
}

function renderCombat(c, s) {
  const run = s.run, b = s.battle;
  objectiveBanner(c, "🎯 OBJECTIVE: CLEAR 15 ROOMS — BEAT THE AUDITOR SUPREME",
    "60 CARDS · 18 RELICS · 18 ENEMIES");
  // route strip: rooms ahead to the boss
  const route = [];
  for (let f = run.floor; f <= 3; f++) route.push(`Floor ${f} ⚔⚔⚔⚔ 👑`);
  c.fillStyle = "rgba(4,26,40,0.85)"; rr(c, 16, 102, 580, 32, 9); c.fill();
  text(c, `ROUTE  ${route.join("  →  ")}`, 28, 119, 16, "#cfeeff", "left", true);
  // player: the Collector, a gold-hooded figure holding the master ledger
  c.save(); c.translate(150, 292);
  c.fillStyle = "#0f766e"; c.beginPath();
  c.moveTo(-62, 108); c.quadraticCurveTo(-74, -34, 0, -86);
  c.quadraticCurveTo(74, -34, 62, 108); c.closePath(); c.fill();
  c.strokeStyle = "#f2c14e"; c.lineWidth = 5; c.stroke();
  c.fillStyle = "#ffe3b3"; c.beginPath(); c.arc(0, -46, 32, 0, 7); c.fill();
  c.fillStyle = "#12303f";
  c.beginPath(); c.arc(-12, -50, 5, 0, 7); c.arc(12, -50, 5, 0, 7); c.fill();
  c.strokeStyle = "#12303f"; c.lineWidth = 3.5;
  c.beginPath(); c.arc(0, -28, 11, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  c.fillStyle = "#f2c14e"; c.beginPath();
  c.moveTo(-34, -70); c.quadraticCurveTo(0, -112, 34, -70); c.quadraticCurveTo(0, -84, -34, -70); c.fill();
  c.fillStyle = "#fff3d6"; rr(c, -38, 30, 76, 54, 5); c.fill();
  c.strokeStyle = "#8a5a1d"; c.lineWidth = 3; rr(c, -38, 30, 76, 54, 5); c.stroke();
  c.beginPath(); c.moveTo(0, 30); c.lineTo(0, 84); c.stroke();
  text(c, "§ §", 0, 57, 20, "#8a1f1f", "center", true);
  c.restore();
  text(c, "THE COLLECTOR (YOU)", 154, 420, 17, "#ffffff", "center", true);
  c.fillStyle = "#8a1f1f"; rr(c, 52, 432, 196, 34, 10); c.fill();
  c.strokeStyle = "#ffffff"; c.lineWidth = 2; c.stroke();
  text(c, `❤ ${Math.max(0, run.hp)}/${run.maxHp}   ⛨ BLOCK ${b.block}`, 150, 450, 19, "#ffffff", "center", true);
  if (run.weaken) text(c, `WEAKENED ${run.weaken}`, 150, 482, 15, "#ffb3c1", "center", true);
  // enemies
  const alive = b.enemies.filter((e) => e.hp > 0);
  alive.forEach((e, i) => {
    const x = alive.length === 1 ? 830 : 640 + i * 320;
    e.x = x;
    if (i === s.target) { c.strokeStyle = "#ffd166"; c.lineWidth = 3; c.setLineDash([8, 6]); rr(c, x - 108, 104, 216, 356, 16); c.stroke(); c.setLineDash([]); }
    drawEnemy(c, e, x, 285, e.kind === "boss" ? 1.18 : 1);
    buttons.push({ x: x - 108, y: 104, w: 216, h: 356, action: `target:${i}` });
  });
  // ledger panel
  c.fillStyle = "rgba(4,26,40,0.94)"; rr(c, 1052, 104, 214, 300, 12); c.fill();
  c.strokeStyle = "#8a5a1d"; c.stroke();
  text(c, "📒 THE LEDGER", 1159, 128, 19, "#ffe08a", "center", true);
  text(c, "PLAYED THIS FIGHT:", 1159, 154, 14, "#cfeeff", "center", true);
  const counts = Object.entries(b.counts);
  if (!counts.length) text(c, "(nothing yet)", 1159, 166, 13, "#9db8c9", "center");
  counts.forEach(([suit, n], i) =>
    text(c, `${SUITS[suit].glyph} ${suit} × ${n}`, 1159, 182 + i * 27, 18, "#ffffff", "center", true));
  text(c, "⚠ COUNTER-READERS", 1159, 306, 15, "#ffb3c1", "center", true);
  text(c, "punish your favourite suit", 1159, 328, 14, "#ffb3c1", "center", true);
  text(c, `TURN ${b.turn}`, 1159, 362, 20, "#aee6ff", "center", true);
  if (b.debtDue) text(c, `⚠ DEBT DUE: ${b.debtDue} INK`, 1159, 388, 15, "#ffb3c1", "center", true);
  // log line
  const logLine = b.log[b.log.length - 1] || "";
  if (logLine) { c.fillStyle = "rgba(4,26,40,0.88)"; rr(c, 240, 460, 520, 32, 10); c.fill();
    text(c, logLine, 500, 477, 17, "#ffffff", "center", true); }
  // deck / discard piles
  const pile = (x, label, n, glyph) => {
    c.fillStyle = "#f0e2c4"; rr(c, x, 540, 86, 118, 9); c.fill();
    c.strokeStyle = "#8a5a1d"; c.lineWidth = 3; rr(c, x, 540, 86, 118, 9); c.stroke();
    text(c, glyph, x + 43, 578, 34, "#8a5a1d", "center", true);
    text(c, label, x + 43, 618, 15, "#2b2118", "center", true);
    text(c, String(n), x + 43, 640, 17, "#8a1f1f", "center", true);
  };
  pile(28, "DECK", b.draw.length, "🂠");
  pile(1166, "DISCARD", b.discard.length, "🗑");
  // Ink counter
  c.fillStyle = "#123a5c"; c.beginPath(); c.arc(168, 600, 50, 0, 7); c.fill();
  c.strokeStyle = "#8fd3f4"; c.lineWidth = 4; c.stroke();
  text(c, "INK", 168, 578, 15, "#8fd3f4", "center", true);
  text(c, `${b.ink}/${b.maxInk}`, 168, 608, 34, "#fff", "center", true);
  // hand
  const n = b.hand.length, cw = 152, gap = n > 5 ? Math.min(128, 760 / n) : 162;
  const x0 = 640 - ((n - 1) * gap + cw) / 2;
  b.hand.forEach((card, i) => drawCard(c, run, b, card, x0 + i * gap, 496, cw, 212, `card:${i}`));
  drawButton(c, btn(1052, 452, 200, 62, "endturn", "END TURN ⏭", "#8a1f1f"));
  // floaters
  for (const f of b.floaters) text(c, f.text, f.x, f.y - f.t * 46, 30, f.color, "center", true);
}

function renderMap(c, s) {
  const run = s.run;
  objectiveBanner(c, "🎯 OBJECTIVE: REACH THE AUDITOR SUPREME IN ROOM 15", "15 ROOMS · 3 BOSSES · 18 RELICS");
  text(c, "3 floors × 4 rooms + a boss each — the Tide rises when a floor falls.", 640, 118, 19, "#eaf7ff", "center", true);
  run.map.forEach((floor, fi) => {
    const x0 = 150 + fi * 370;
    text(c, `FLOOR ${floor.floor}${floor.floor === run.floor ? " ← YOU" : ""}`, x0 + 130, 152, 24,
      floor.floor === run.floor ? "#ffe08a" : "#9db8c9", "center", true);
    floor.rows.forEach((row, ri) => {
      row.forEach((node, ci) => {
        const x = x0 + 40 + ci * 92, y = 198 + ri * 84;
        const active = floor.floor === run.floor && ri === run.row;
        c.fillStyle = node.done ? "#2e7d4f" : active ? "#8a5a1d" : "rgba(20,44,64,0.9)";
        c.beginPath(); c.arc(x, y, 38, 0, 7); c.fill();
        c.strokeStyle = active ? "#ffd166" : "#5b7d94"; c.lineWidth = active ? 4 : 2; c.stroke();
        text(c, node.done ? "✓" : ROOM[node.type].glyph, x, y - 12, 28, "#ffffff", "center", true);
        text(c, ROOM[node.type].label, x, y + 20, 12.5, active ? "#ffe08a" : "#ffffff", "center", true);
        if (active) buttons.push({ x: x - 38, y: y - 38, w: 76, h: 88, action: `room:${ci}` });
        if (ri < 3) { c.strokeStyle = "rgba(143,211,244,0.45)"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + 36); c.lineTo(x, y + 52); c.stroke(); }
      });
    });
    const bx = x0 + 130, by = 198 + 4 * 84;
    const bossActive = floor.floor === run.floor && run.row === 4;
    c.fillStyle = floor.boss.done ? "#2e7d4f" : bossActive ? "#8a1f1f" : "rgba(60,20,20,0.9)";
    c.beginPath(); c.arc(bx, by, 44, 0, 7); c.fill();
    c.strokeStyle = bossActive ? "#ffd166" : "#8a5a1d"; c.lineWidth = 3; c.stroke();
    text(c, floor.boss.done ? "✓" : "👑", bx, by - 4, 30, "#fff8e7", "center", true);
    text(c, ["THE BAILIFF","THE DROWNED AUDITOR","THE AUDITOR SUPREME"][fi], bx, by + 62, 16, "#ffe08a", "center", true);
    if (bossActive) buttons.push({ x: bx - 44, y: by - 44, w: 88, h: 100, action: "room:boss" });
  });
}

function panel(c, title, sub) {
  c.fillStyle = "rgba(8,48,70,0.95)"; rr(c, 140, 90, 1000, 540, 18); c.fill();
  c.strokeStyle = "#8a5a1d"; c.lineWidth = 2; c.stroke();
  text(c, title, 640, 140, 40, "#ffffff", "center", true);
  if (sub) wrap(c, sub, 640, 185, 900, 19, "#cfe6f5", 26);
}
function renderDraft(c, s) {
  panel(c, "THE DEBT IS PAID — DRAFT A CARD", `You won ${s.rewardGold} gold. Take one card into your deck, or skip. Relics held: ${s.run.relics.map((r) => r.glyph + " " + r.name).join(" · ") || "none yet"}`);
  const n = s.draft.length, gap = 190, x0 = 640 - ((n - 1) * gap + 168) / 2;
  s.draft.forEach((card, i) => drawCard(c, s.run, null, card, x0 + i * gap, 250, 168, 234, `draft:${i}`));
  drawButton(c, btn(540, 540, 200, 56, "skipdraft", "SKIP", "#44586b"));
}
function renderShop(c, s) {
  panel(c, "THE PAWNBROKER", `"Everything here was someone's." You have ${s.run.gold} gold.`);
  s.shop.forEach((item, i) => {
    const x = 230 + i * 285;
    if (item.card) drawCard(c, s.run, null, item.card, x, 235, 168, 234, item.sold ? null : `buy:${i}`);
    else {
      c.fillStyle = "#f6ead0"; rr(c, x, 235, 168, 234, 12); c.fill();
      text(c, item.relic.glyph, x + 84, 300, 54, "#8a5a1d", "center");
      wrap(c, item.relic.name, x + 84, 360, 150, 18, "#2b2118", 22);
      wrap(c, item.relic.text, x + 84, 410, 148, 14, "#2b2118", 19);
      if (!item.sold) buttons.push({ x, y: 235, w: 168, h: 234, action: `buy:${i}` });
    }
    text(c, item.sold ? "SOLD" : `🪙 ${item.price}`, x + 84, 505, 22, item.sold ? "#9db8c9" : "#ffe08a", "center", true);
  });
  drawButton(c, btn(515, 548, 250, 56, "leaveshop", "LEAVE SHOP →", "#44586b"));
}
function renderEvent(c, s) {
  panel(c, s.event.title.toUpperCase(), s.event.body);
  s.event.choices.forEach(([label], i) =>
    drawButton(c, btn(340, 300 + i * 92, 600, 68, `event:${i}`, label, i === 0 ? "#8a5a1d" : "#274b63")));
  if (s.eventOutcome) text(c, s.eventOutcome, 640, 592, 19, "#ffe08a", "center", true);
}
function renderRest(c, s) {
  panel(c, "THE INKWELL REST", "Dry paper, a lit candle, water that for once is only water. Choose one:");
  drawButton(c, btn(340, 300, 600, 68, "rest:heal", "🕯  Rest — heal 24 HP"));
  drawButton(c, btn(340, 392, 600, 68, "rest:dry", "🧂  Dry a Waterlogged card (cost back to normal)", "#274b63"));
  drawButton(c, btn(340, 484, 600, 68, "rest:remove", "✂  Tear out a card (remove a random starter)", "#44586b"));
}
