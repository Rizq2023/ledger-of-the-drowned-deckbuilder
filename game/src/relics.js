// Eighteen relics salvaged from the vault. Hooks are checked by name in combat.
export const RELICS = [
  ["Brass Seal","Start each battle with 6 Block.","⚜"],
  ["Wet Quill","Interest can grow to +4 instead of +3.","🪶"],
  ["Golden Anchor","Gain 40 gold now; enemies hit 1 harder.","⚓"],
  ["Torn Page","Card drafts offer 4 choices instead of 3.","✂"],
  ["Flood Charm","Tide raises enemy strength 5% less.","🌊"],
  ["Debtor's Coin","Win 10 extra gold after every battle.","🪙"],
  ["Dry Satchel","Draw 6 cards on the first turn of a battle.","🎒"],
  ["Inkwell Heart","Heal 4 HP after every battle.","🫀"],
  ["Second Stamp","Your first Seals card each battle is free.","💮"],
  ["Loose Change","Start each battle with 1 extra Ink.","🪙"],
  ["Glass Abacus","Interest also adds Block when you play a held card.","🧮"],
  ["Pawn Ticket","Shop prices are 25% lower.","🎟"],
  ["Drowned Bell","Elites and bosses start Weakened 2.","🔔"],
  ["Wax Wings","Once per battle, ignore a Debt payment.","🪽"],
  ["Ledger Ribbon","Keep 1 extra card at end of turn.","🎗"],
  ["Salt Ledger","Waterlogged cards cost no extra Ink.","🧂"],
  ["Auditor's Glasses","See intents one turn further (shown in Ledger).","👓"],
  ["The Last Page","Revive once at 20 HP when you would die.","📄"],
].map(([name, text, glyph]) => ({ id: name.toLowerCase().replace(/[^a-z0-9]+/g,"-"), name, text, glyph }));
export const hasRelic = (run, id) => run.relics.some((r) => r.id === id);
