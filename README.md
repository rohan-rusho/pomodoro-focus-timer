# Pomodoro Focus Timer

A clean Pomodoro timer for deep work. Focus for 25 minutes, take a 5-minute break, and a 15-minute long break after every four rounds — with a chime and a visual  alert when time is up.
Try it live: https://rohan-rusho.github.io/pomodoro-focus-timer/

## Features

- **Presets** — Focus 25 min, Short break 5 min, Long break 15 min
- **Start / Pause / Reset** — end-time based countdown, so it stays accurate even if the tab throttles
- **Round counter** — four dots track your focus rounds; a full set of 4 suggests the long break
- **Sound + visual alert** — a three-note chime generated with Web Audio (no audio files) plus a pulsing timer and a finish banner
- **Custom minutes** — set any session from 1 to 180 minutes
- **Extras** — live countdown in the browser tab title, spacebar to start/pause, sound on/off toggle

## Run locally

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Or just open `index.html` in a browser — there is no build step and no dependency beyond Google Fonts.

## Deploy

Static site — drop the folder on any static host (GitHub Pages, Netlify, Vercel) and it works.

## Tech

Plain HTML, CSS and JavaScript. Zero dependencies except Google Fonts.
