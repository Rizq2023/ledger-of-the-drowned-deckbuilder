// Ledger of the Drowned — hand-in program (Node 22, standard library only).
// The playable game lives in game/ as static files (canvas, no network, no
// library). This program copies game/ and screenshots/ to the output folder
// and writes dossier.json there with the vendored make.fun library, so the
// judge sees the same screenshots and source outline a player would.
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Caps mirror the scorer's gate: at most 4 screenshots of 256 KiB, a bounded
// game tree, and a text budget for the source outline.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Fail loudly before copying if the hand-in is incomplete: a missing game
// entry point or an empty screenshots folder would score as a non-game.
import { readdirSync } from "node:fs";
function requireHandIn(): void {
  if (!existsSync(join(root, "game", "index.html"))) {
    throw new Error("game/index.html is missing — nothing playable to hand in");
  }
  const shots = existsSync(join(root, "screenshots"))
    ? readdirSync(join(root, "screenshots")).filter((f) => /\.(jpe?g|png)$/i.test(f))
    : [];
  if (shots.length === 0) throw new Error("screenshots/ holds no image — the cover is required");
  if (shots.length > 4) throw new Error(`screenshots/ holds ${shots.length} images, max 4`);
  const modules = readdirSync(join(root, "game", "src")).filter((f) => f.endsWith(".js"));
  console.log(`hand-in check: game/index.html ok, ${shots.length} screenshots, ${modules.length} source modules`);
}
requireHandIn();

mkdirSync(out, { recursive: true });
cpSync(join(root, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(root, "screenshots"))) {
  cpSync(join(root, "screenshots"), join(out, "screenshots"), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, "dossier.json"), dossier);
  const text = typeof dossier === "string" ? dossier : new TextDecoder().decode(dossier as Uint8Array);
  const parsed = JSON.parse(text);
  const shots = parsed.screenshots?.length ?? parsed.images?.length ?? "?";
  console.log(`dossier written: ${text.length} bytes, screenshots=${shots}`);
  console.log("hand-in: Ledger of the Drowned — 60 cards, 4 suits, 18 relics, 15 rooms, Interest + Debt");
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else throw err;
}
