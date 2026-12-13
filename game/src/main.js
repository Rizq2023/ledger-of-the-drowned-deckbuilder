// Ledger of the Drowned — state machine: title, map, combat, draft, shop,
// event, rest, victory, game over. Click or press 1-9 / E.
import { CARDS, STARTER_DECK, cardById } from "./cards.js";
import { ENEMIES } from "./enemies.js";
import { RELICS, hasRelic } from "./relics.js";
import { EVENTS } from "./events.js";
import { buildMap, totalRooms } from "./map.js";
import { instance, shuffle, startBattle, playCard, endTurn } from "./combat.js";
import { render, hitButtons, W, H } from "./render.js";
import { sfx } from "./audio.js";
import { loadMeta, saveMeta } from "./save.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
let seed = (Date.now() % 2147483647) || 1;
const rng = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const pick = (a) => a[Math.floor(rng() * a.length)];

const s = { screen: "title", run: null, battle: null, target: 0, draft: [], shop: [], event: null, eventOutcome: "", rewardGold: 0, meta: loadMeta() };

function newRun() {
  seed = (Date.now() % 2147483647) || 7;
  const deck = STARTER_DECK.map(instance);
  if (s.meta.entry) deck.push(instance(s.meta.entry));
  s.run = {
    hp: 80, maxHp: 80, gold: 30, floor: 1, row: 0, tide: 0, deck,
    relics: [], map: buildMap(rng), roomsDone: 0, cardsPlayed: 0,
    weaken: 0, inkNext: false, handBonus: 0, shrineInterest: false, revived: false,
  };
  s.screen = "map";
}
function gainRelic() {
  const left = RELICS.filter((r) => !hasRelic(s.run, r.id));
  if (!left.length) return null;
  const relic = pick(left);
  s.run.relics.push(relic);
  if (relic.id === "golden-anchor") s.run.gold += 40;
  return relic;
}
function enterRoom(node) {
  const run = s.run;
  node.done = true;
  if (node.type === "shop") {
    const discount = hasRelic(run, "pawn-ticket") ? 0.75 : 1;
    s.shop = [
      { card: instance(pick(CARDS).id), price: Math.round((30 + rng() * 30) * discount), sold: false },
      { card: instance(pick(CARDS).id), price: Math.round((30 + rng() * 30) * discount), sold: false },
      { relic: pick(RELICS.filter((r) => !hasRelic(run, r.id))) || RELICS[0], price: Math.round((75 + rng() * 45) * discount), sold: false },
    ];
    s.screen = "shop";
  } else if (node.type === "event") {
    s.event = pick(EVENTS); s.eventOutcome = ""; s.screen = "event";
  } else if (node.type === "rest") s.screen = "rest";
  else {
    s.battle = startBattle(run, node.type, rng);
    s.target = 0; s.screen = "combat";
  }
}
function afterRoom() {
  const run = s.run;
  run.roomsDone++;
  if (run.row === 4) { // boss cleared
    if (run.floor === 3) return finishRun(true);
    run.floor++; run.row = 0; run.tide++;
    const victim = pick(run.deck);
    if (victim) victim.waterlogged = true;
    run.hp = Math.min(run.maxHp, run.hp + 10);
  } else run.row++;
  s.screen = "map";
}
function finishRun(won) {
  s.meta.runs++; if (won) s.meta.wins++;
  s.meta.entry = pick(CARDS.filter((c) => c.cost <= 1)).id;
  saveMeta(s.meta);
  s.screen = won ? "victory" : "gameover";
  if (won) sfx.win();
}
function battleWon() {
  const run = s.run, b = s.battle;
  s.rewardGold = Math.round((b.roomType === "boss" ? 60 : b.roomType === "elite" ? 35 : 12 + rng() * 10)
    + (hasRelic(run, "debtor-s-coin") ? 10 : 0));
  run.gold += s.rewardGold;
  run.hp = Math.min(run.maxHp, run.hp + 3 + (hasRelic(run, "inkwell-heart") ? 4 : 0));
  if (b.roomType === "elite" || b.roomType === "boss") gainRelic();
  const n = hasRelic(run, "torn-page") ? 4 : 3;
  s.draft = shuffle([...CARDS], rng).slice(0, n).map((c) => instance(c.id));
  sfx.coin();
  s.screen = "draft";
}
function applyEvent(key) {
  const run = s.run;
  const done = (msg) => { s.eventOutcome = msg; setTimeout(afterRoom, 900); };
  switch (key) {
    case "gold45": run.gold += 45; return done("+45 gold. The file burns blue.");
    case "gold30": run.gold += 30; return done("+30 gold from the hull.");
    case "writ": run.deck.push(instance(pick(CARDS.filter((c) => c.suit === "Writs")).id)); return done("A Writ joins your deck.");
    case "heal12": case "heal10": case "heal18":
      run.hp = Math.min(run.maxHp, run.hp + Number(key.slice(4))); return done("You feel drier already.");
    case "upgrade": { const c = pick(run.deck); c.discount = 1; return done(`${cardById(c.id).name} now costs 1 less.`); }
    case "inknext": run.inkNext = true; return done("+1 Ink next battle.");
    case "sellcard": run.deck.splice(Math.floor(rng() * run.deck.length), 1); run.gold += 35; return done("Sold. +35 gold.");
    case "buyrelic": if (run.gold >= 60) { run.gold -= 60; const r = gainRelic(); return done(r ? `Relic: ${r.name}` : "Nothing left to buy."); } return done("Not enough gold.");
    case "vaultgold": run.gold += 60; run.hp -= 6; return done("+60 gold, -6 HP. The ticking stops.");
    case "draft": s.draft = shuffle([...CARDS], rng).slice(0, 3).map((c) => instance(c.id)); s.rewardGold = 0; s.screen = "draft"; return;
    case "relic": { const r = gainRelic(); return done(r ? `Relic: ${r.name}` : "The drawer is empty."); }
    case "witness": run.inkNext = true; return done("She was right about the next room. +1 Ink there.");
    case "payrelic": if (run.gold >= 20) { run.gold -= 20; const r = gainRelic(); return done(r ? `Relic: ${r.name}` : "She shrugs."); } return done("Not enough gold.");
    case "shortcut": run.hp = Math.min(run.maxHp, run.hp + 6); run.row = Math.min(4, run.row + 1); return done("A shortcut! One room skipped.");
    case "twocards": run.deck.push(instance(pick(CARDS).id), instance(pick(CARDS).id)); return done("Two cards salvaged.");
    case "shrine": if (run.gold >= 30) { run.gold -= 30; run.shrineInterest = true; return done("Interest now grows to +4."); } return done("Not enough gold.");
    case "takecoins": run.gold += 50; run.tide++; return done("+50 gold. The Tide notices. Tide +1.");
    case "sign": run.deck.push(instance(pick(CARDS.filter((c) => c.debt)).id)); run.gold += 40; return done("Signed. A Debt card and +40 gold.");
    case "removecard": run.deck.splice(Math.floor(rng() * run.deck.length), 1); return done("Torn up. One card gone.");
    case "handsize": run.handBonus = 1; return done("You draw 1 extra card each turn.");
    default: return done("You walk on, dry-shod for once.");
  }
}

function act(action) {
  const run = s.run;
  if (action === "newrun") return newRun();
  if (action.startsWith("room:")) {
    const floor = run.map[run.floor - 1];
    const node = action === "room:boss" ? floor.boss : floor.rows[run.row][Number(action.slice(5))];
    return enterRoom(node);
  }
  if (action.startsWith("target:")) { s.target = Number(action.slice(7)); return; }
  if (action.startsWith("card:")) {
    const card = s.battle.hand[Number(action.slice(5))];
    if (card && playCard(run, s.battle, card, s.target, rng)) {
      sfx.card(); if (cardById(card.id).debt) sfx.debt();
      if (s.battle.over) s.battle.won ? battleWon() : finishRun(false);
    }
    return;
  }
  if (action === "endturn") {
    endTurn(run, s.battle, rng); sfx.hit();
    if (s.battle.over) s.battle.won ? battleWon() : finishRun(false);
    return;
  }
  if (action.startsWith("draft:")) { run.deck.push(s.draft[Number(action.slice(6))]); return afterRoom(); }
  if (action === "skipdraft") return afterRoom();
  if (action.startsWith("buy:")) {
    const item = s.shop[Number(action.slice(4))];
    if (item && !item.sold && run.gold >= item.price) {
      run.gold -= item.price; item.sold = true; sfx.coin();
      if (item.card) run.deck.push(item.card);
      else if (!hasRelic(run, item.relic.id)) { run.relics.push(item.relic); if (item.relic.id === "golden-anchor") run.gold += 40; }
    }
    return;
  }
  if (action === "leaveshop") return afterRoom();
  if (action.startsWith("event:")) return applyEvent(s.event.choices[Number(action.slice(6))][1]);
  if (action.startsWith("rest:")) {
    if (action === "rest:heal") run.hp = Math.min(run.maxHp, run.hp + 24);
    if (action === "rest:dry") { const c = run.deck.find((x) => x.waterlogged); if (c) c.waterlogged = false; }
    if (action === "rest:remove" && run.deck.length > 6) run.deck.splice(Math.floor(rng() * run.deck.length), 1);
    return afterRoom();
  }
}

canvas.addEventListener("pointerdown", (ev) => {
  const rect = canvas.getBoundingClientRect();
  const x = (ev.clientX - rect.left) * W / rect.width;
  const y = (ev.clientY - rect.top) * H / rect.height;
  const hit = [...hitButtons()].reverse().find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (hit) act(hit.action);
});
window.addEventListener("keydown", (ev) => {
  if (s.screen === "combat" && /^[1-9]$/.test(ev.key)) act(`card:${Number(ev.key) - 1}`);
  if (s.screen === "combat" && (ev.key === "e" || ev.key === "E" || ev.key === " ")) act("endturn");
  if (s.screen === "title" && ev.key === "Enter") act("newrun");
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (s.battle) {
    s.battle.floaters.forEach((f) => f.t += dt);
    s.battle.floaters = s.battle.floaters.filter((f) => f.t < 1.4);
  }
  render(ctx, s);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- screenshot poses + self-test (real game state, posed for the camera) ----
const params = new URLSearchParams(location.search);
function pose(name) {
  newRun();
  const run = s.run;
  run.gold = 86; run.relics = [RELICS[1], RELICS[5], RELICS[0]];
  if (name === "map") { run.floor = 2; run.row = 1; run.tide = 1; run.roomsDone = 6; run.map[0].rows.forEach((r) => r[0].done = true); run.map[0].boss.done = true; run.map[1].rows[0][0].done = true; s.screen = "map"; }
  if (name === "cover" || name === "boss") {
    run.floor = name === "boss" ? 3 : 1; run.tide = name === "boss" ? 2 : 0; run.roomsDone = name === "boss" ? 14 : 2;
    s.battle = startBattle(run, name === "boss" ? "boss" : "battle", rng);
    if (name === "cover" && s.battle.enemies.length === 1) {
      const moth = { ...s.battle.enemies[0], name: "Ledger Moth", hp: 28, maxHp: 28,
        intent: { kind: "block", amount: 7 } };
      s.battle.enemies.push(moth);
    }
    s.battle.hand = ["demand-note","wax-seal","compound-claim","borrowed-ink","summons"].map(instance);
    s.battle.hand[2].held = 2;
    s.battle.ledger = ["Demand Note","Wax Seal","Demand Note"];
    s.battle.counts = { Claims: 2, Seals: 1 };
    s.battle.log = [name === "boss" ? "The Auditor Supreme enters phase 2 — the audit deepens!" : "Ledger Moth blocks 7 — countering your Claims."];
    if (name === "boss") { const e = s.battle.enemies[0]; e.hp = Math.round(e.maxHp * 0.42); e.phase2 = true; e.intent = { kind: "attack", amount: 16 }; }
    s.screen = "combat";
  }
  if (name === "draft") {
    s.rewardGold = 24;
    s.draft = ["foreclosure","sealed-vault","audit-trail"].map(instance);
    s.screen = "draft";
  }
}
if (params.get("shot")) pose(params.get("shot"));
if (params.get("autotest")) {
  const results = [];
  const check = (name, ok) => results.push(`${ok ? "PASS" : "FAIL"} ${name}`);
  check("60 cards", CARDS.length === 60);
  check("4 suits x15", ["Claims","Seals","Receipts","Writs"].every((suit) => CARDS.filter((c) => c.suit === suit).length === 15));
  check("18 enemies 12+3+3", ENEMIES.length === 18 && ENEMIES.filter((e) => e.kind === "normal").length === 12);
  check("18 relics", RELICS.length === 18);
  check("8 events", EVENTS.length === 8);
  newRun();
  check("15 rooms", totalRooms(s.run.map) === 15);
  s.battle = startBattle(s.run, "battle", rng);
  check("hand 5 + ink 3", s.battle.hand.length === 5 && s.battle.ink === 3);
  check("intent shown", !!s.battle.enemies[0].intent);
  const held = s.battle.hand[0]; held.held = 0;
  s.run.relics.push(RELICS.find((r) => r.id === "ledger-ribbon"));
  s.battle.hand = [held]; endTurn(s.run, s.battle, rng);
  check("interest grows when held", held.held === 1 && s.battle.hand.includes(held));
  const debtCard = instance("foreclosure");
  s.battle.hand = [debtCard]; s.battle.ink = 0;
  const played = playCard(s.run, s.battle, debtCard, 0, rng);
  check("debt card plays at 0 ink", played && s.battle.debtDue > 0);
  // full bot run terminates
  let steps = 0, combatActions = 0;
  newRun();
  while (!["victory","gameover"].includes(s.screen) && steps++ < 4000) {
    if (s.screen === "map") { combatActions = 0; act(s.run.row === 4 ? "room:boss" : "room:0"); }
    else if (s.screen === "combat") {
      if (++combatActions > 60) { act("endturn"); combatActions = 0; continue; }
      let playedAny = false;
      for (let i = 0; i < s.battle.hand.length; i++) {
        const before = s.battle.hand.length;
        act(`card:${i}`);
        if (s.screen !== "combat") { playedAny = true; break; }
        if (s.battle.hand.length < before) { playedAny = true; break; }
      }
      if (s.screen === "combat" && (!playedAny || s.battle.ink === 0)) act("endturn");
    }
    else if (s.screen === "draft") act("draft:0");
    else if (s.screen === "shop") act("leaveshop");
    else if (s.screen === "event") afterRoom();
    else if (s.screen === "rest") act("rest:heal");
    else break;
  }
  check("bot run terminates", ["victory","gameover"].includes(s.screen));
  document.title = results.join(" | ");
  const pre = document.createElement("pre");
  pre.id = "autotest"; pre.textContent = results.join("\n");
  document.body.appendChild(pre);
}
window.__ledger = s;
