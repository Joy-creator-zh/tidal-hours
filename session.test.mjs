import assert from 'node:assert/strict';
import test from 'node:test';
import { breathAt, createTimer, dayKey, displayTime } from './session.mjs';

test('pause and resume account for elapsed time only once', () => {
  let now = 0;
  const timer = createTimer(3, () => now);
  timer.start();
  now = 23_000;
  assert.equal(timer.pause().remaining, 157_000);
  now = 100_000;
  assert.equal(timer.read().remaining, 157_000);
  timer.start();
  now += 18_000;
  assert.equal(timer.read().elapsed, 41_000);
});

test('delayed refresh completes exactly one interval and restart is clean', () => {
  let now = 50;
  const timer = createTimer(1, () => now);
  timer.start();
  now += 65_000;
  assert.deepEqual(timer.read(), { state: 'complete', elapsed: 60_000, remaining: 0, minutes: 1 });
  assert.equal(timer.read().state, 'complete');
  assert.equal(timer.start().remaining, 60_000);
  assert.equal(timer.reset(5).remaining, 300_000);
  assert.throws(() => timer.reset(9), RangeError);
});

test('breathing sequence wraps at the end of a 4–2–6 cycle', () => {
  assert.equal(breathAt(0).name, 'Breathe in');
  assert.equal(breathAt(4_000).name, 'Hold gently');
  assert.equal(breathAt(6_000).name, 'Breathe out');
  assert.deepEqual(breathAt(12_000), breathAt(0));
  assert.ok(breathAt(2_000).scale > breathAt(0).scale);
});

test('countdown rounds up and history uses local dates', () => {
  assert.equal(displayTime(59_999), '01:00');
  assert.equal(displayTime(999), '00:01');
  assert.equal(displayTime(-1), '00:00');
  assert.equal(dayKey(new Date(2026, 11, 2, 0, 15)), '2026-12-2');
});
