// Eighteen debtors who would rather drown you than pay. Each has a readable
// intent cycle; three of them read your Ledger and counter your favourite suit.
// intent kinds: attack block buff weaken summon
const E = (name, hp, floor, kind, cycle, note, extra = {}) =>
  ({ name, hp, floor, kind, cycle, note, ...extra });

export const ENEMIES = [
  E("Drowned Clerk", 26, 1, "normal", [["attack",7],["block",6],["attack",9]], "Still filing. Still furious."),
  E("Ink Drinker", 22, 1, "normal", [["attack",6],["buff",2],["attack",10]], "Drinks what you write with."),
  E("Toll Keeper", 30, 1, "normal", [["block",8],["attack",8],["attack",8]], "Exact change only."),
  E("Paper Cutthroat", 24, 1, "normal", [["attack",5],["attack",5],["attack",11]], "A thousand small cuts."),
  E("Flood Rat", 20, 2, "normal", [["attack",8],["attack",6],["block",5]], "Owns three boats now."),
  E("Bailiff's Hound", 34, 2, "normal", [["attack",10],["weaken",1],["attack",12]], "Fetches collateral."),
  E("Soggy Broker", 32, 2, "normal", [["buff",3],["attack",11],["block",9]], "Sold you the flood insurance."),
  E("Ledger Moth", 28, 2, "normal", [["attack",9],["block",7],["attack",12]], "Eats the page you play most.", { counters: true }),
  E("Debt Collector Jr.", 38, 3, "normal", [["attack",12],["attack",9],["buff",2]], "Learning the family trade."),
  E("Rust Anchor", 46, 3, "normal", [["block",12],["attack",14],["attack",10]], "It holds the bank down."),
  E("Wet Witness", 34, 3, "normal", [["weaken",2],["attack",13],["attack",13]], "Saw everything. Signed nothing."),
  E("Stampede Clerk", 40, 3, "normal", [["attack",11],["block",10],["attack",15]], "Counters your favourite suit.", { counters: true }),
  E("The Pawnbroker's Twin", 62, 1, "elite", [["attack",11],["block",10],["attack",14],["buff",2]], "One buys. One collects."),
  E("The Flood Herald", 72, 2, "elite", [["attack",13],["summon",1],["attack",16],["block",12]], "Announces the water, then the bill."),
  E("The Ink Judge", 84, 3, "elite", [["attack",14],["block",14],["attack",18],["weaken",2]], "Reads your Ledger aloud.", { counters: true }),
  E("The Bailiff", 95, 1, "boss", [["attack",12],["block",12],["attack",16],["buff",2]], "Boss of floor 1. Phase 2 summons help.", { boss: true }),
  E("The Drowned Auditor", 135, 2, "boss", [["attack",15],["weaken",2],["attack",19],["block",14]], "Boss of floor 2. Audits with a hook.", { boss: true }),
  E("The Auditor Supreme", 185, 3, "boss", [["attack",16],["block",16],["attack",21],["summon",1]], "Final boss. The books end here.", { boss: true }),
];

export const enemiesFor = (floor, kind) =>
  ENEMIES.filter((e) => e.floor === floor && e.kind === kind);
export const bossFor = (floor) => ENEMIES.find((e) => e.boss && e.floor === floor);

// What the enemy will do next. Counter-readers swap an attack for a block
// when you have leaned on one suit all fight: the Ledger gives you away.
export function nextIntent(enemy, ledgerCounts) {
  const [kind, amount] = enemy.cycle[enemy.turn % enemy.cycle.length];
  if (enemy.counters && kind === "attack") {
    const top = Object.entries(ledgerCounts).sort((a, b) => b[1] - a[1])[0];
    if (top && top[1] >= 3) return { kind: "block", amount: amount + 4, counter: top[0] };
  }
  if (enemy.phase2 && kind === "block") return { kind: "summon", amount: 1 };
  return { kind, amount: amount + (enemy.buff || 0) * (kind === "attack" ? 1 : 0) };
}
export const intentLabel = (i) => ({
  attack: `⚔ ATTACK ${i.amount}`, block: `⛨ BLOCK ${i.amount}`,
  buff: `▲ BUFF +${i.amount}`, weaken: `§ WEAKEN ${i.amount}`,
  summon: `✚ SUMMON`, stunned: `✦ STUNNED`,
}[i.kind] || i.kind.toUpperCase());
