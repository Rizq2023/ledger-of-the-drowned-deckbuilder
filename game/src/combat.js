// Combat: draw five, spend three Ink, hold cards to grow Interest, or play
// Debt cards now and pay next turn. Enemies telegraph every intent.
import { cardById } from "./cards.js";
import { nextIntent, enemiesFor, bossFor } from "./enemies.js";
import { hasRelic } from "./relics.js";

let uid = 1;
export const instance = (id) => ({ uid: uid++, id, held: 0, waterlogged: false, discount: 0 });
export const shuffle = (a, rng) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function startBattle(run, roomType, rng) {
  const tideScale = 1 + run.tide * (hasRelic(run, "flood-charm") ? 0.05 : 0.10);
  const pick = (kind) => {
    const pool = enemiesFor(run.floor, kind);
    return pool[Math.floor(rng() * pool.length)];
  };
  const defs = roomType === "boss" ? [bossFor(run.floor)]
    : roomType === "elite" ? [pick("elite")]
    : rng() < 0.45 ? [pick("normal"), pick("normal")] : [pick("normal")];
  const enemies = defs.map((d) => ({
    ...d, maxHp: Math.round(d.hp * tideScale * 0.9), hp: Math.round(d.hp * tideScale * 0.9),
    block: 0, buff: 0, weaken: 0, vulnerable: 0, stunned: false, turn: 0, phase2: false, intent: null,
  }));
  if ((roomType === "elite" || roomType === "boss") && hasRelic(run, "drowned-bell"))
    enemies.forEach((e) => e.weaken = 2);
  const b = {
    roomType, enemies, draw: shuffle(run.deck.map((c) => ({ ...c, held: 0 })), rng),
    hand: [], discard: [], ink: 3, maxInk: 3, debtDue: 0, turn: 1,
    block: hasRelic(run, "brass-seal") ? 6 : 0, keepBlock: 0, retainHand: false,
    ledger: [], counts: {}, floaters: [], log: [], over: false, won: false,
    firstSealFree: hasRelic(run, "second-stamp"), debtForgiven: hasRelic(run, "wax-wings"),
  };
  if (hasRelic(run, "loose-change")) b.ink += 1;
  if (run.inkNext) { b.ink += 1; run.inkNext = false; }
  enemies.forEach((e) => e.intent = nextIntent(e, b.counts));
  drawCards(run, b, hasRelic(run, "dry-satchel") ? 6 : 5 + (run.handBonus || 0), rng);
  b.log.push(roomType === "boss" ? `${enemies[0].name} rises from the ledger.` : "The debtors refuse to pay.");
  return b;
}

export function drawCards(run, b, n, rng) {
  for (let i = 0; i < n; i++) {
    if (!b.draw.length) { b.draw = shuffle(b.discard.splice(0), rng); b.log.push("Discard reshuffled into the deck."); }
    if (!b.draw.length || b.hand.length >= 9) break;
    b.hand.push(b.draw.pop());
  }
}

export const interestOf = (run, card) => {
  const cap = (hasRelic(run, "wet-quill") || run.shrineInterest) ? 4 : 3;
  return Math.min(cap, card.held);
};
export const costOf = (run, b, card) => {
  const def = cardById(card.id);
  let cost = def.cost - (card.discount || 0);
  if (card.waterlogged && !hasRelic(run, "salt-ledger")) cost += 1;
  if (b && b.firstSealFree && def.suit === "Seals") cost = 0;
  return Math.max(0, cost);
};
export const canPlay = (run, b, card) => {
  const def = cardById(card.id);
  return def.debt || costOf(run, b, card) <= b.ink;
};

function damage(run, b, target, amount, label) {
  let dmg = amount;
  if (target.vulnerable) dmg += target.vulnerable;
  const blocked = Math.min(target.block, dmg);
  target.block -= blocked; dmg -= blocked;
  target.hp -= dmg;
  b.floaters.push({ x: target.x || 850, y: 210, text: `-${dmg + blocked}`, color: "#ffd166", t: 0 });
  b.log.push(`${label} hits ${target.name} for ${dmg + blocked}.`);
  if (target.boss && !target.phase2 && target.hp > 0 && target.hp < target.maxHp / 2) {
    target.phase2 = true; target.buff += 2;
    b.log.push(`${target.name} enters phase 2 — the audit deepens!`);
    b.floaters.push({ x: 850, y: 150, text: "PHASE 2!", color: "#ff6b6b", t: 0 });
  }
}

export function playCard(run, b, card, targetIdx, rng) {
  const def = cardById(card.id);
  const cost = costOf(run, b, card);
  if (!canPlay(run, b, card)) return false;
  if (def.debt && cost > b.ink) { b.debtDue += cost - b.ink; b.ink = 0; }
  else if (def.debt) { b.debtDue += cost; } // borrowed Ink is repaid next turn
  else b.ink -= cost;
  if (b.firstSealFree && def.suit === "Seals") b.firstSealFree = false;
  b.hand = b.hand.filter((c) => c !== card);
  b.discard.push({ ...card, held: 0 });
  const interest = interestOf(run, card) * (def.interest && card.held >= 2 ? 2 : 1);
  b.ledger.push(def.name); b.counts[def.suit] = (b.counts[def.suit] || 0) + 1;
  run.cardsPlayed++;
  const target = b.enemies.filter((e) => e.hp > 0)[targetIdx] || b.enemies.find((e) => e.hp > 0);
  const amt = def.amount + (["hit","multi","block","goldhit"].includes(def.kind) ? interest : 0);
  if (interest && hasRelic(run, "glass-abacus")) b.block += interest;
  switch (def.kind) {
    case "hit": damage(run, b, target, amt + (def.extra.includes("vulnbonus") && target.vulnerable ? 4 : 0), def.name); break;
    case "multi": { const hits = def.extra.includes("x3") ? 3 : 2; for (let i = 0; i < hits && target.hp > 0; i++) damage(run, b, target, amt, def.name); break; }
    case "goldhit": damage(run, b, target, Math.min(24, run.gold) + interest, def.name); break;
    case "block": b.block += amt; if (def.extra.includes("retainblock")) b.keepBlock = Math.max(b.keepBlock, amt); break;
    case "draw": drawCards(run, b, def.amount, rng); break;
    case "ink": b.ink += def.amount; break;
    case "weaken": target.weaken += def.amount; break;
    case "vulnerable": target.vulnerable += def.amount; break;
    case "stun": target.stunned = true; target.intent = { kind: "stunned", amount: 0 }; break;
    case "steal": run.gold += def.amount; b.floaters.push({ x: 300, y: 120, text: `+${def.amount} gold`, color: "#ffe08a", t: 0 }); break;
    case "heal": run.hp = Math.min(run.maxHp, run.hp + def.amount); break;
    case "retain": b.retainHand = true; break;
    case "purge": run.weaken = 0; break;
  }
  if (def.extra.includes("draw1")) drawCards(run, b, 1, rng);
  if (def.extra.includes("draw2")) drawCards(run, b, 2, rng);
  if (def.extra.includes("block4")) b.block += 4;
  if (def.extra.includes("block6")) b.block += 6;
  if (def.extra.includes("block3")) b.block += 3;
  if (def.extra.includes("heal2")) run.hp = Math.min(run.maxHp, run.hp + 2);
  if (def.extra.includes("steal6")) run.gold += 6;
  if (def.extra.includes("steal4")) run.gold += 4;
  if (def.extra.includes("weaken1")) target.weaken += 1;
  if (def.extra.includes("vulnerable2")) target.vulnerable += 2;
  if (def.extra.includes("hit6")) damage(run, b, target, 6, def.name);
  if (def.extra.includes("stun1")) { target.stunned = true; target.intent = { kind: "stunned", amount: 0 }; }
  if (def.extra.includes("self2")) run.hp -= 2;
  if (def.extra.includes("self1")) run.hp -= 1;
  checkEnd(run, b);
  return true;
}

export function endTurn(run, b, rng) {
  // Held cards grow Interest; the rest are discarded.
  const keep = b.retainHand ? b.hand.length : (hasRelic(run, "ledger-ribbon") ? 1 : 0);
  b.hand.forEach((c, i) => { if (i < keep) c.held++; else b.discard.push({ ...c, held: 0 }); });
  b.hand = b.hand.slice(0, keep);
  b.retainHand = false;
  for (const e of [...b.enemies]) {
    if (e.hp <= 0 || !e.intent) continue;
    e.block = 0;
    if (e.stunned) { e.stunned = false; b.log.push(`${e.name} is stunned and skips.`); }
    else {
      const i = e.intent;
      if (i.kind === "attack") {
        let dmg = Math.max(0, i.amount - e.weaken + (run.weaken ? 0 : 0));
        if (hasRelic(run, "golden-anchor")) dmg += 1;
        const blocked = Math.min(b.block, dmg); b.block -= blocked; dmg -= blocked;
        run.hp -= dmg;
        b.floaters.push({ x: 240, y: 300, text: dmg ? `-${dmg} HP` : "BLOCKED", color: "#ff8fa3", t: 0 });
        b.log.push(`${e.name} attacks for ${i.amount}${blocked ? ` (${blocked} blocked)` : ""}.`);
      } else if (i.kind === "block") { e.block += i.amount; b.log.push(`${e.name} blocks ${i.amount}${i.counter ? ` — countering your ${i.counter}` : ""}.`); }
      else if (i.kind === "buff") { e.buff += i.amount; b.log.push(`${e.name} buffs +${i.amount}.`); }
      else if (i.kind === "weaken") { run.weaken = (run.weaken || 0) + i.amount; b.log.push(`${e.name} weakens you.`); }
      else if (i.kind === "summon" && b.enemies.filter((x) => x.hp > 0).length < 3) {
        const pool = enemiesFor(run.floor, "normal");
        const d = pool[Math.floor(rng() * pool.length)];
        b.enemies.push({ ...d, maxHp: d.hp, hp: d.hp, block: 0, buff: 0, weaken: 0, vulnerable: 0, stunned: false, turn: 0, phase2: false, intent: null });
        b.log.push(`${e.name} summons ${d.name}!`);
      }
    }
    e.turn++;
    if (e.weaken) e.weaken = Math.max(0, e.weaken - 1);
    if (e.vulnerable) e.vulnerable = Math.max(0, e.vulnerable - 1);
    e.intent = nextIntent(e, b.counts);
  }
  b.enemies.filter((e) => !e.intent).forEach((e) => e.intent = nextIntent(e, b.counts));
  if (run.hp <= 0 && hasRelic(run, "the-last-page") && !run.revived) {
    run.revived = true; run.hp = 20; b.log.push("The Last Page burns — you revive at 20 HP!");
  }
  b.block = b.keepBlock; b.keepBlock = 0;
  b.turn++;
  let ink = b.maxInk;
  if (b.debtDue > 0) {
    if (b.debtForgiven) { b.debtForgiven = false; b.log.push("Wax Wings: your Debt is forgiven."); }
    else { ink = Math.max(0, ink - b.debtDue); b.log.push(`Debt collected: -${b.debtDue} Ink this turn.`); }
    b.debtDue = 0;
  }
  b.ink = ink;
  drawCards(run, b, 5 + (run.handBonus || 0), rng);
  checkEnd(run, b);
}

function checkEnd(run, b) {
  if (b.enemies.every((e) => e.hp <= 0)) { b.over = true; b.won = true; }
  if (run.hp <= 0) { b.over = true; b.won = false; }
}
