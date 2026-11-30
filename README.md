# Ember Duel — Raka vs Sinta

[![Ember Duel](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/vyan0089-afk/two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/vyan0089-afk/two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

A complete, original two-player fighting game for the [make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200). Four fighters share one screen on a bamboo bridge at dusk: **Raka**, the Ember Brawler, **Sinta**, the Frost Striker, **Bara**, the Stone Peak Brawler, and **Kilat**, the Gale Striker. Pick your fighter on the character-select screen — each has its own silhouette, palette, reach, speed and damage — then fight: first to two rounds takes the match.

Both fighters are drawn as whole people — gi tops, hakama and skirt, boots, faces, flame hair and a headband for Raka, long ice-blue hair and a ponytail for Sinta, a topknot and mountain emblem for Bara, swept spikes and a lightning emblem for Kilat — with a different silhouette and palette each, so the two read apart at a glance even mid-exchange. The bridge is alive: a hot arcade sunset, paper lanterns flickering, cherry petals and bamboo leaves drifting, clouds crossing the sky, a crowd cheering from the far bank, market stalls at the edges, torches burning on the posts and a river running below the deck with the sun's reflection on it. Titles and the HUD are drawn in a bold arcade display type — heavy capitals with a thick outline, a yellow-to-orange gradient and a hard shadow. The fight has sound: synthesised WebAudio effects plus a looping taiko-drum soundtrack (140 BPM) with a tense minor-key riff, all generated at run time — no audio files, no network.

## How it plays

- **Health bars, a 60-second timer, round pips and meter bars** are always on screen. Meter builds as you land hits; 30 meter pays for a special.
- **Character select** — four fighters, each with its own stats: Raka hits hard and reaches far, Sinta is quick with a long knee, Bara is the slowest and the hardest hitter, Kilat is the fastest with the softest buttons. P1 moves with A/D and locks with F; P2 with ←/→ and K; against the CPU its cursor flickers and locks on its own.
- **Every move has its own reach and recovery**, so rounds reward reading your rival:
  - **Jab** — fast, short reach, small damage.
  - **Medium** — a rising knee with more reach and damage.
  - **Heavy** — an overhead smash: the longest reach and the hardest hit, but the slowest recovery.
  - **Special** — a fireball (Raka), ice shard (Sinta), abyss orb (Bara) or gale blade (Kilat) that travels the whole stage; projectiles clash and cancel each other.
  - **Throw** — a close-range grab that beats a block outright: step in close and press E (P1) or / (P2).
  - **Dive kick** — press jab in the air.
- **Combos** — hits chained inside a short window build a combo counter ("3 HITS") on your side of the screen; later hits in a chain deal less damage, down to 55%, so long chains are rewarded but never one-sided. Getting hit breaks your own chain.
- **Block** (hold the block key, or hold away) soaks a hit for 1 chip damage with a readable blue block spark. Blocking never dies to chip damage — but a throw goes straight through it.
- **Feel**: hits freeze the action for a few frames (hitstop), heavy hits shake the screen, sparks and an impact ring mark every landing blow, and floating damage numbers show what connected. Synthesised WebAudio sound effects plus a looping taiko fight soundtrack (140 BPM, drums + bass + lead riff), no audio files. **M** mutes, **-** / **=** turn the volume down and up, and the speaker icon at the bottom-right of the screen is clickable; the music starts on your first key press or click.
- **Modes**: 2 players on one keyboard, player vs CPU, or a demo attract mode (AI vs AI). The game also stages its own screenshot scenes (`?shot=cover|fight|block|ko`) by playing the real rules forward — the screenshots are renders of the game's own code.

## Controls

| | Player 1 | Player 2 |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Jab | F | K |
| Medium | G | L |
| Heavy | H | ; |
| Special | T | ' |
| Throw | E | / |

On the title screen: **Enter** starts 2 players, **1** starts vs CPU, **D** starts the demo. On the select screen: **A/D + F** pick and lock Player 1, **←/→ + K** pick and lock Player 2. After a match, **R** rematches and **Enter** returns to the title.

## Run it

Serve `game/` with any static server and open `game/index.html` in desktop Chrome. No build step, no network request: every file the game loads lives under `game/`.

## Files

- `game/index.html` — the page; `game/css/style.css` — page chrome.
- `game/js/config` is split by job: `moves.js` (move frame data and the four fighter definitions), `fighter.js` (fighter state machine), `stage.js` (the bamboo bridge at dusk), `particles.js` (sparks, rings, damage numbers), `audio.js` (synthesised sound), `input.js` (keyboard), `ai.js` (CPU opponent), `game.js` (screens, rounds, hits, combos, character select, HUD), `render.js` (fighter poses, HUD drawing and the select screen), `font.js` (the arcade display type), `shots.js` (screenshot staging), `main.js` (bootstrap), `rng.js` (seeded random).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.
- `screenshots/` — four real renders of the game: the cover, a 3-hit combo landing (Bara vs Kilat), a blocked knee, and the K.O.
