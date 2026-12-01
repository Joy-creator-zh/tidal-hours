# Tidal Hours

A mobile-friendly coastal room for a one-, three-, or five-minute pause. Pick a session, follow a quiet 4–2–6 breathing animation, and mix in a procedural soundscape. Completed sessions form a seven-day history on the current device.

[Open the demo](https://joy-creator-zh.github.io/tidal-hours/) · [Read the session model](session.mjs) · [Read the sound engine](sound.mjs)

[![Tidal Hours on a desktop browser](assets/preview.jpg)](https://joy-creator-zh.github.io/tidal-hours/)

## How it works

- The countdown reads elapsed time from a monotonic clock. Rendering can pause in a background tab without adding drift, and a paused session resumes from the recorded elapsed time.
- Web Audio generates ocean swell, wind, and rain from filtered noise and slow modulation. Select a sound to start it. Ambient audio is independent of the timer and can be stopped by choosing Silence.
- The session UI honors reduced motion. Local history uses each device’s calendar days and keeps up to 365 recent completions.
- The site needs no account, server, package installation, web fonts, or audio downloads. The original cover image is AI-generated.

## Run locally

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. ES modules require serving the files over HTTP.

```sh
node --test session.test.mjs
```

The tests cover countdown drift, pause and resume, completion, breathing phase boundaries, and local calendar keys.

开放手机网页即可体验。声音通过 Web Audio 实时合成，完成记录保存在当前浏览器。
