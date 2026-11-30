// Ember Duel bootstrap: read the URL, build the game, run the frame loop.
// ?shot=cover|fight|block|ko stages one frozen screenshot scene (see shots.js).
// ?demo=1 starts an AI-versus-AI attract match; ?cpu=1 starts player vs CPU.
// ?selftest=1 plays a headless AI match and reports the result in #status.
import { Game } from './game.js';
import { Keyboard } from './input.js';
import { stageShot } from './shots.js';
import { SPEAKER_RECT } from './render.js';

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = new Game(canvas, {});
// Debug handle for headless verification (selftest, audio state, staging).
window.__emberDuel = game;
const kb = new Keyboard();

/** A click on the canvas starts the audio (a user gesture) and toggles mute on the speaker icon. */
canvas.addEventListener('click', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) * 960) / rect.width;
  const y = ((event.clientY - rect.top) * 540) / rect.height;
  game.sounds.unlock();
  if (x >= SPEAKER_RECT.x && x <= SPEAKER_RECT.x + SPEAKER_RECT.w
    && y >= SPEAKER_RECT.y && y <= SPEAKER_RECT.y + SPEAKER_RECT.h) {
    game.sounds.toggleMute();
  }
});

/** Play a headless AI-versus-AI match and report whether the rules hold up. */
function runSelfTest() {
  const test = new Game(canvas, { seed: 1234 });
  test.startMatch(false, true);
  let frames = 0;
  try {
    for (; frames < 60 * 60 * 4; frames += 1) {
      test.step(null);
      if (test.stats.roundsEnded >= 2) break;
    }
    const s = test.stats;
    const ok = s.hits > 0 && s.roundsEnded >= 1;
    const report = ok
      ? `SELFTEST OK frames=${frames} hits=${s.hits} blocks=${s.blocks} projectiles=${s.projectiles} throws=${s.throws} maxCombo=${s.maxCombo} rounds=${s.roundsEnded}`
      : `SELFTEST FAIL frames=${frames} hits=${s.hits} blocks=${s.blocks} projectiles=${s.projectiles} throws=${s.throws} maxCombo=${s.maxCombo} rounds=${s.roundsEnded}`;
    status.textContent = report;
    document.title = report;
  } catch (err) {
    const report = `SELFTEST ERROR ${err.message}`;
    status.textContent = report;
    document.title = report;
  }
}

if (params.has('selftest')) {
  runSelfTest();
} else if (params.has('shot')) {
  stageShot(params.get('shot'), game);
  if (params.has('debug')) {
    const [a, b] = game.fighters;
    status.textContent = `DEBUG screen=${game.screen} rakaX=${a.x.toFixed(1)} sintaX=${b.x.toFixed(1)} dist=${Math.abs(b.x - a.x).toFixed(1)} hitstop=${game.hitstop} hits=${game.stats.hits} blocks=${game.stats.blocks}`;
    document.title = status.textContent;
  }
  game.draw();
}

function loop() {
  game.step(kb);
  game.draw();
  kb.endFrame();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
