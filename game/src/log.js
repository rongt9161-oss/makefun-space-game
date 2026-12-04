// The discovery log. One job: keep what was found, with the mission clock on each line.
export function formatClock(totalSeconds) {
  const t = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(t / 60);
  const s = t % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function addLog(state, text) {
  state.log.unshift({ at: state.time, text });
  if (state.log.length > 40) state.log.length = 40;
}
