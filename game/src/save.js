// The one thing death cannot take: a Ledger Entry. Each finished run leaves
// a starter card behind for the next collector. localStorage only.
const KEY = "ledger-of-the-drowned:v1";
export function loadMeta() {
  try { return JSON.parse(localStorage.getItem(KEY)) || { runs: 0, wins: 0, entry: null }; }
  catch { return { runs: 0, wins: 0, entry: null }; }
}
export function saveMeta(meta) {
  try { localStorage.setItem(KEY, JSON.stringify(meta)); } catch { /* private mode */ }
}
