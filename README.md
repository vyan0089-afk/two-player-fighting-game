# Ember Duel — Raka vs Sinta

[![Ember Duel](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/vyan0089-afk/two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/vyan0089-afk/two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

A complete, original two-player fighting game for the [make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200). Two fighters share one screen on a bamboo bridge at dusk: **Raka**, the Ember Brawler, against **Sinta**, the Frost Striker. First to two rounds takes the match.

Both fighters are drawn as whole people — gi tops, hakama and skirt, boots, faces, flame hair and a headband for Raka, long ice-blue hair and a ponytail for Sinta — with a different silhouette and palette each, so the two read apart at a glance even mid-exchange. The bridge is alive: paper lanterns flicker, cherry petals and bamboo leaves drift, clouds cross the sunset, torches burn on the posts and a river runs below the deck with the sun's reflection on it. The fight has sound: synthesised WebAudio effects plus a looping taiko-drum soundtrack (140 BPM) with a tense minor-key riff, all generated at run time — no audio files, no network.

## How it plays

- **Health bars, a 60-second timer, round pips and meter bars** are always on screen. Meter builds as you land hits; 30 meter pays for a special.
- **Every move has its own reach and recovery**, so rounds reward reading your rival:
  - **Jab** — fast, short reach, small damage.
  - **Medium** — a rising knee with more reach and damage.
  - **Heavy** — an overhead smash: the longest reach and the hardest hit, but the slowest recovery.
  - **Special** — a fireball (Raka) or ice shard (Sinta) that travels the whole stage; projectiles clash and cancel each other.
  - **Dive kick** — press jab in the air.
- **Block** (hold the block key, or hold away) soaks a hit for 1 chip damage with a readable blue block spark. Blocking never dies to chip damage.
- **Feel**: hits freeze the action for a few frames (hitstop), heavy hits shake the screen, sparks and an impact ring mark every landing blow, and floating damage numbers show what connected. Synthesised WebAudio sound effects plus a looping taiko fight soundtrack (140 BPM, drums + bass + lead riff), no audio files. **M** mutes, **-** / **=** turn the volume down and up, and the speaker icon at the bottom-right of the screen is clickable; the music starts on your first key press or click.
- **Modes**: 2 players on one keyboard, player vs CPU, or a demo attract mode (AI vs AI). The game also stages its own screenshot scenes (`?shot=cover|fight|block|ko`) by playing the real rules forward — the screenshots are renders of the game's own code.

## Controls

| | Player 1 — Raka | Player 2 — Sinta |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Jab | F | K |
| Medium | G | L |
| Heavy | H | ; |
| Special | T | ' |

On the title screen: **Enter** starts 2 players, **1** starts vs CPU, **D** starts the demo. After a match, **R** rematches and **Enter** returns to the title.

## Run it

Serve `game/` with any static server and open `game/index.html` in desktop Chrome. No build step, no network request: every file the game loads lives under `game/`.

## Files

- `game/index.html` — the page; `game/css/style.css` — page chrome.
- `game/js/config` is split by job: `moves.js` (move frame data), `fighter.js` (fighter state machine), `stage.js` (the bamboo bridge at dusk), `particles.js` (sparks, rings, damage numbers), `audio.js` (synthesised sound), `input.js` (keyboard), `ai.js` (CPU opponent), `game.js` (screens, rounds, hits, HUD), `render.js` (fighter poses and HUD drawing), `shots.js` (screenshot staging), `main.js` (bootstrap), `rng.js` (seeded random).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.
- `screenshots/` — four real renders of the game: the cover, a heavy hit landing, a blocked knee, and the K.O.
