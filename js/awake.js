// Keeps the screen on while you play. The device only counts touches, so without this it dims in the middle of a piece.
const IDLE = 10 * 60 * 1000; // after ten minutes without a key or a touch, the screen may sleep again
let lock = null, asking = false, last = -Infinity, timer = 0;
export const state = { refused: false, onchange: () => {} };
const refused = yes => { if (state.refused !== yes) { state.refused = yes; state.onchange(); } };

async function hold() {
  if (lock || asking || document.hidden) return;
  if (!navigator.wakeLock) return refused(true);
  asking = true;
  try {
    const got = await navigator.wakeLock.request('screen');
    lock = got;
    got.addEventListener('release', () => { if (lock === got) lock = null; });
    refused(false);
  } catch { if (!document.hidden) refused(true); } // asked again at the next key or touch
  asking = false;
}
function rest() {
  const left = last + IDLE - performance.now();
  if (left > 0) { timer = setTimeout(rest, left); return; }
  timer = 0;
  lock?.release();
  lock = null;
}
// Call this for every sign that someone is here
export function stir() {
  last = performance.now();
  timer ||= setTimeout(rest, IDLE);
  hold();
}
// The browser lets go whenever the page is hidden, so take hold again on the way back
document.addEventListener('visibilitychange', () => { if (!document.hidden && timer) stir(); });
