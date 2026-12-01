import { breathAt, createTimer, dayKey, displayTime, durations } from './session.mjs';
import { createSoundscape } from './sound.mjs';

const timer = createTimer();
const soundscape = createSoundscape();
const byId = id => document.getElementById(id);
const clock = byId('clock');
const timerLabel = byId('timer-label');
const phase = byId('phase');
const guide = byId('guide');
const primary = byId('primary');
const reset = byId('reset');
const sound = byId('sound');
const volume = byId('volume');
const status = byId('status');
const optionButtons = [...document.querySelectorAll('[data-minutes]')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const historyKey = 'tidal-hours.sessions.v1';
let frame;
let previousState;
let soundRequest = 0;

function loadHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(historyKey) ?? '[]');
    return Array.isArray(saved) ? saved.filter(session =>
      session && Number.isFinite(session.at) && durations.includes(session.minutes),
    ) : [];
  } catch {
    return [];
  }
}

let history = loadHistory();

function renderHistory(now = new Date()) {
  const week = byId('week');
  const total = { sessions: 0, minutes: 0 };
  const sessionsByDay = new Map();
  for (const session of history) {
    const key = dayKey(new Date(session.at));
    const day = sessionsByDay.get(key) ?? { count: 0, minutes: 0 };
    day.count++;
    day.minutes += session.minutes;
    sessionsByDay.set(key, day);
  }
  const days = [];
  for (let offset = 6; offset >= 0; offset--) {
    const date = new Date(now);
    date.setDate(date.getDate() - offset);
    const day = sessionsByDay.get(dayKey(date)) ?? { count: 0, minutes: 0 };
    total.sessions += day.count;
    total.minutes += day.minutes;
    const item = document.createElement('li');
    item.classList.toggle('filled', day.count > 0);
    item.classList.toggle('today', offset === 0);
    const count = document.createElement('span');
    count.className = 'count';
    count.textContent = day.count;
    const label = document.createElement('span');
    label.textContent = date.toLocaleDateString('en', { weekday: 'short' });
    item.setAttribute('aria-label', date.toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' }) + ', ' + day.count + ' completed');
    item.append(count, label);
    days.push(item);
  }
  week.replaceChildren(...days);
  byId('history-summary').textContent = total.sessions
    ? total.sessions + ' completed · ' + total.minutes + ' min in the past week'
    : 'Your completed sessions stay in this browser.';
}

function complete(minutes) {
  history = [...history.slice(-364), { at: Date.now(), minutes }];
  try {
    localStorage.setItem(historyKey, JSON.stringify(history));
    status.textContent = 'Session complete. Saved on this device.';
  } catch {
    status.textContent = 'Session complete. This browser could not save your history.';
  }
  renderHistory();
}

const label = {
  ready: ['READY WHEN YOU ARE', 'Begin session', 'A quiet place to pause', '▷'],
  running: ['SESSION IN PROGRESS', 'Pause', '', 'Ⅱ'],
  paused: ['SESSION PAUSED', 'Resume', 'Take your time', '▷'],
  complete: ['SESSION COMPLETE', 'Begin again', 'One moment of stillness', '▷'],
};

function render() {
  cancelAnimationFrame(frame);
  const reading = timer.read();
  const { state, elapsed, remaining, minutes } = reading;
  const [timerText, action, idlePhase, icon] = label[state];
  const breath = state === 'running' ? breathAt(elapsed) : { name: idlePhase, scale: 1 };
  const displayed = displayTime(remaining);
  if (clock.textContent !== displayed) clock.textContent = displayed;
  if (phase.textContent !== breath.name) phase.textContent = breath.name;
  guide.style.setProperty('--breath', reducedMotion.matches ? 1 : breath.scale);
  if (state !== previousState) {
    timerLabel.textContent = timerText;
    primary.innerHTML = '<span aria-hidden="true">' + icon + '</span> ' + action;
    reset.hidden = state === 'ready';
    for (const button of optionButtons) button.disabled = state === 'running' || state === 'paused';
    if (state === 'complete') complete(minutes);
    previousState = state;
  }
  if (state === 'running') frame = requestAnimationFrame(render);
}

for (const button of optionButtons) {
  button.addEventListener('click', () => {
    timer.reset(Number(button.dataset.minutes));
    for (const option of optionButtons) option.setAttribute('aria-pressed', option === button);
    status.textContent = '';
    render();
  });
}
primary.addEventListener('click', () => {
  render();
  if (timer.read().state === 'running') timer.pause();
  else timer.start();
  status.textContent = '';
  render();
});
reset.addEventListener('click', () => {
  render();
  timer.reset();
  status.textContent = '';
  render();
});
sound.addEventListener('change', async () => {
  const request = ++soundRequest;
  volume.disabled = sound.value === 'silent';
  status.textContent = '';
  try {
    await soundscape.select(sound.value);
  } catch {
    if (request !== soundRequest) return;
    sound.value = 'silent';
    volume.disabled = true;
    await soundscape.select('silent');
    status.textContent = 'Sound could not start in this browser.';
  }
});
volume.addEventListener('input', () => soundscape.setVolume(Number(volume.value) / 100));
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    renderHistory();
    render();
  }
});
renderHistory();
render();
