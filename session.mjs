export const durations = [1, 3, 5];
const pattern = [
  { name: 'Breathe in', seconds: 4, scaleFrom: .75, scaleTo: 1.18 },
  { name: 'Hold gently', seconds: 2, scaleFrom: 1.18, scaleTo: 1.18 },
  { name: 'Breathe out', seconds: 6, scaleFrom: 1.18, scaleTo: .75 },
];
const cycleSeconds = pattern.reduce((total, phase) => total + phase.seconds, 0);

export function breathAt(milliseconds) {
  let seconds = Math.max(0, milliseconds) / 1000 % cycleSeconds;
  for (const phase of pattern) {
    if (seconds < phase.seconds) {
      const progress = seconds / phase.seconds;
      const eased = (1 - Math.cos(progress * Math.PI)) / 2;
      return { name: phase.name, scale: phase.scaleFrom + (phase.scaleTo - phase.scaleFrom) * eased };
    }
    seconds -= phase.seconds;
  }
  return { name: pattern[0].name, scale: pattern[0].scaleFrom };
}

export function createTimer(minutes = 3, now = () => performance.now()) {
  let total = minutes * 60_000;
  let elapsed = 0;
  let startedAt = 0;
  let state = 'ready';

  function read() {
    const current = state === 'running' ? elapsed + Math.max(0, now() - startedAt) : elapsed;
    if (state === 'running' && current >= total) {
      state = 'complete';
      elapsed = total;
    }
    return { state, elapsed: Math.min(current, total), remaining: Math.max(0, total - current), minutes: total / 60_000 };
  }

  return {
    read,
    start() {
      const current = read();
      if (current.state === 'running') return current;
      if (current.state === 'complete') elapsed = 0;
      startedAt = now();
      state = 'running';
      return read();
    },
    pause() {
      const current = read();
      if (current.state === 'running') {
        elapsed = current.elapsed;
        state = 'paused';
      }
      return read();
    },
    reset(nextMinutes = total / 60_000) {
      if (!durations.includes(nextMinutes)) throw new RangeError('Choose 1, 3 or 5 minutes.');
      total = nextMinutes * 60_000;
      elapsed = 0;
      state = 'ready';
      return read();
    },
  };
}

export function displayTime(milliseconds) {
  const seconds = Math.ceil(Math.max(0, milliseconds) / 1000);
  return [Math.floor(seconds / 60), seconds % 60].map(part => String(part).padStart(2, '0')).join(':');
}

export function dayKey(date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
}
