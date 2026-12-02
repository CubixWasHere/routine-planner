# RoutinePlanner — Your Study Space

A personal study tracker that runs entirely in your browser. Plan your week with
tasks and a timetable, then keep a daily **study log** of what you studied and
look back on your whole year.

## Features

- **Dashboard** — progress ring, today's tasks, exam countdown, today's timetable, days logged
- **My tasks** — add tasks with subject, due date, estimated time and priority; search and filter
- **Study log** — write down what you studied each day (subject, minutes, how it went);
  view your history filtered by **year and month**, with totals, time studied,
  day streak, and your most-studied subject
- **Weekly timetable** — plan study sessions for each day of the week
- **Study resources** — save links and notes in a personal library
- **Focus timer** — 25/5/15 minute Pomodoro timer

## How your data is stored

All data is saved in your browser's `localStorage` under the key
`routineplanner_v1`. Nothing is sent to any server. This means:

- Your data stays on the device and browser you use.
- Clearing browser data / site data will erase it.
- It does not sync between devices.

## Run it locally

It is a plain static site — no build step, no dependencies.

```bash
# option 1: just open the file
open index.html          # macOS
start index.html         # Windows

# option 2: serve it (recommended)
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page structure — sidebar navigation and all six pages |
| `style.css` | All styling, colors, layout and mobile responsiveness |
| `script.js` | All behavior — saving data, rendering lists, the timer |

## Deploying

This site is ready to deploy on any static host (Netlify, GitHub Pages, Vercel…).
For Netlify: connect this repository, keep the build command empty, and set the
publish directory to the repository root (`/`).

## Customizing

- **Subjects**: edit the `<option>` lists in `index.html` (they appear in the
  task, timetable and log forms).
- **Colors**: change the CSS variables at the top of `style.css` (`--blue`,
  `--green`, `--bg`, …).
- **Timer lengths**: edit `timerModes` near the bottom of `script.js`.

---

Built with plain HTML, CSS and JavaScript — no frameworks.
