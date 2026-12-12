// The sixty-card pool. Four suits, fifteen cards each. A card is a plain
// record: cost in Ink, a kind the combat engine understands, and numbers.
// debt:true cards may be played on credit; interest:true cards pay double
// their Interest bonus when they have been held for two turns or more.
export const SUITS = {
  Claims:   { color: "#b3392e", ink: "#5e1710", glyph: "⚔", blurb: "collect what is owed" },
  Seals:    { color: "#2e5fa3", ink: "#122c4e", glyph: "⛨", blurb: "stamp it shut" },
  Receipts: { color: "#2e7d4f", ink: "#113d24", glyph: "✎", blurb: "proof, kept dry" },
  Writs:    { color: "#6d3fa0", ink: "#33194f", glyph: "§", blurb: "paper that bites" },
};

// [name, cost, kind, amount, extra, flags]  kind: hit block draw ink weaken
// vulnerable stun steal heal retain purge multi goldhit blockdraw
const RAW = {
  Claims: [
    ["Demand Note",1,"hit",7],["Second Notice",1,"hit",6,"draw1"],
    ["Final Notice",2,"hit",13],["Knuckle Ledger",1,"multi",4,"x2"],
    ["Overdue Blow",1,"hit",9,"vulnbonus"],["Repo Man",2,"hit",11,"steal6"],
    ["Interest Due",1,"hit",5,"interest"],["Compound Claim",2,"hit",8,"interest"],
    ["Bailiff's Boot",1,"hit",8],["Seize the Till",2,"goldhit",0],
    ["Paper Cut Army",1,"multi",3,"x3"],["Blood Signature",0,"hit",5,"self2"],
    ["Foreclosure",3,"hit",19,"debt"],["Writ of Ruin",2,"hit",14,"debt"],
    ["The Whole Debt",3,"hit",16,"interest"],
  ],
  Seals: [
    ["Wax Seal",1,"block",7],["Double Stamp",1,"block",5,"draw1"],
    ["Iron Filing Cabinet",2,"block",13],["Sealed Vault",2,"block",10,"retainblock"],
    ["Notary's Shield",1,"block",6,"heal2"],["Blue Ribbon",0,"block",4],
    ["Archive Door",2,"block",12],["Stamp of Refusal",1,"block",8,"interest"],
    ["Lead Seal",1,"block",9,"self1"],["Counter-Seal",1,"block",6,"weaken1"],
    ["Floodgate Seal",2,"block",11,"draw1"],["Quiet Quittance",1,"block",7,"purge"],
    ["The Great Seal",3,"block",20,"debt"],["Seal of the Deep",2,"block",14,"interest"],
    ["Unbreakable Clause",2,"block",10,"retainblock"],
  ],
  Receipts: [
    ["Dry Receipt",0,"draw",2],["Carbon Copy",1,"draw",3],
    ["Petty Cash",0,"ink",1],["Refund Slip",1,"ink",2,"draw1"],
    ["Keep the Stub",1,"retain",0,"draw2"],["Filing Day",1,"draw",2,"block4"],
    ["Duplicate Ledger",2,"draw",4],["Small Change",0,"ink",1,"block3"],
    ["Paid in Full",1,"heal",6],["Tip the Clerk",1,"draw",2,"steal4"],
    ["Hold the Receipt",0,"retain",0,"interest"],["Ledger Page",1,"draw",2,"interest"],
    ["Borrowed Ink",0,"ink",2,"debt"],["Advance Payment",1,"ink",3,"debt"],
    ["Audit Trail",2,"draw",3,"block6"],
  ],
  Writs: [
    ["Summons",1,"weaken",2],["Injunction",1,"vulnerable",2],
    ["Cease and Desist",2,"stun",1],["Subpoena",1,"steal",12],
    ["Void the Contract",1,"purge",0,"draw1"],["Red Tape",1,"weaken",3],
    ["Legal Drowning",2,"vulnerable",3],["Adjourned",1,"stun",1,"block4"],
    ["Fine Print",0,"weaken",1,"draw1"],["Counterclaim",1,"hit",6,"weaken1"],
    ["Stay of Execution",1,"block",8,"purge"],["Hostile Takeover",2,"steal",20,"hit6"],
    ["Writ of Drowning",2,"hit",10,"vulnerable2 debt"],["Final Judgment",3,"hit",15,"stun1 debt"],
    ["The Auditor's Eye",1,"vulnerable",2,"interest"],
  ],
};

export const CARDS = [];
for (const [suit, rows] of Object.entries(RAW)) {
  for (const [name, cost, kind, amount, extra = ""] of rows) {
    const flags = String(extra);
    CARDS.push({
      id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      name, suit, cost, kind, amount,
      debt: flags.includes("debt"),
      interest: flags.includes("interest"),
      extra: flags.replace(/debt|interest/g, "").trim(),
      text: describe(kind, amount, flags),
    });
  }
}
export const cardById = (id) => CARDS.find((c) => c.id === id);

function describe(kind, n, flags) {
  const base = {
    hit: `Deal ${n} damage.`, multi: `Deal ${n} damage ${flags.includes("x3") ? "3" : "2"} times.`,
    block: `Gain ${n} Block.`, draw: `Draw ${n} cards.`, ink: `Gain ${n} Ink.`,
    weaken: `Enemy deals ${n} less damage for 2 turns.`,
    vulnerable: `Enemy takes +${n} damage from each hit for 2 turns.`,
    stun: `Enemy skips its next intent.`, steal: `Steal ${n} gold.`,
    heal: `Heal ${n} HP.`, retain: `Keep your whole hand this turn.`,
    purge: `Remove your Weakened.`, goldhit: `Damage equal to your gold (max 24).`,
  }[kind] || "";
  const tail = [];
  if (flags.includes("draw1")) tail.push("Draw 1.");
  if (flags.includes("block4")) tail.push("Gain 4 Block.");
  if (flags.includes("block6")) tail.push("Gain 6 Block.");
  if (flags.includes("block3")) tail.push("Gain 3 Block.");
  if (flags.includes("heal2")) tail.push("Heal 2.");
  if (flags.includes("steal6")) tail.push("Steal 6 gold.");
  if (flags.includes("steal4")) tail.push("Steal 4 gold.");
  if (flags.includes("weaken1")) tail.push("Weaken 1.");
  if (flags.includes("vulnerable2")) tail.push("Vulnerable 2.");
  if (flags.includes("hit6")) tail.push("Deal 6 damage.");
  if (flags.includes("stun1")) tail.push("Stun.");
  if (flags.includes("retainblock")) tail.push("Block lasts 2 turns.");
  if (flags.includes("vulnbonus")) tail.push("+4 if enemy is Vulnerable.");
  if (flags.includes("self2")) tail.push("Lose 2 HP.");
  if (flags.includes("self1")) tail.push("Lose 1 HP.");
  if (flags.includes("draw2")) tail.push("Draw 2.");
  if (flags.includes("interest")) tail.push("Interest counts double after 2 held turns.");
  if (flags.includes("debt")) tail.push("DEBT: pay its Ink next turn.");
  return [base, ...tail].join(" ");
}

export const STARTER_DECK = [
  "demand-note","demand-note","bailiff-s-boot","wax-seal","wax-seal","blue-ribbon",
  "dry-receipt","petty-cash","summons","fine-print",
];
