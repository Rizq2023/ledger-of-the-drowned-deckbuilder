// Eight flooded rooms where paper still talks. Each choice returns a short
// outcome line; the engine applies the effect key.
export const EVENTS = [
  { title:"The Drowned Debtor's Plea", body:"A clerk surfaces, holding his own file. \"Burn it and I pay. Keep it and I owe you forever.\"",
    choices:[["Burn the file (+45 gold)","gold45"],["Keep the file (gain a Writ)","writ"],["Take his coat (heal 12)","heal12"]] },
  { title:"The Inkwell", body:"A well of black water that reflects a richer you.",
    choices:[["Drink deep (heal 18)","heal18"],["Dip a card (upgrade: -1 cost)","upgrade"],["Fill a flask (+1 max Ink next battle)","inknext"]] },
  { title:"The Pawnbroker's Offer", body:"\"Everything here was someone's. Yours can be too.\"",
    choices:[["Sell a card (+35 gold)","sellcard"],["Buy a mystery relic (60 gold)","buyrelic"],["Leave politely","leave"]] },
  { title:"The Flooded Vault", body:"Three drawers above the waterline. One ticks.",
    choices:[["Open the gold drawer (+60, take 6 damage)","vaultgold"],["Open the paper drawer (draft a card)","draft"],["Open the quiet drawer (relic)","relic"]] },
  { title:"The Silent Witness", body:"She points at the next room, then at your deck, then smiles.",
    choices:[["Trust her (next enemy Weakened 3)","witness"],["Pay her 20 gold (gain a relic)","payrelic"],["Walk on","leave"]] },
  { title:"A Boat Made of Forms", body:"It floats. Bureaucracy, at last, is buoyant.",
    choices:[["Sail to a shortcut (skip a room, heal 6)","shortcut"],["Strip it for paper (gain 2 cards)","twocards"],["Sink it (+30 gold from the hull)","gold30"]] },
  { title:"The Interest Shrine", body:"Coins grow here like barnacles. Yours could too.",
    choices:[["Leave 30 gold (gain Wet Quill effect: Interest +4)","shrine"],["Take the coins (+50, Tide +1)","takecoins"],["Pray (heal 10)","heal10"]] },
  { title:"Your Own Signature", body:"A contract in your handwriting. You do not remember signing. The date is tomorrow.",
    choices:[["Sign again (gain a Debt card, +40 gold)","sign"],["Tear it up (remove a card)","removecard"],["Read the fine print (draw power: +1 hand size)","handsize"]] },
];
