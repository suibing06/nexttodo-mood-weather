# Mood Weather

[简体中文](README.md)

Log a mood weather each day — marks go straight onto NextTodo's own calendar. A first-run guide sets how you're reminded, and a monthly AI report is a tap away. Six moods, an optional one-line diary. This is a mood journal, not a task reminder.

| Mood Weather page | First-run guide |
| :---: | :---: |
| ![Mood Weather page: six moods, a one-line diary and this month's stats](screenshots/01-page.jpg) | ![The three-step first-run guide, step 1 "What it does"](screenshots/02-onboard.jpg) |

Both are real NextTodo screenshots of the Chinese interface.

## Features

- **Own calendar**: moods are written with `nt.marks` under dates on NextTodo's own calendar (≤4-character text, theme colours); dates are handled by the app. The last 30 days are synced on startup. No self-drawn calendar.
- **First-run guide**: a three-step guide on first open picks one default trigger (fixed time / a chosen task / manual). Change it any time in settings.
- **Ten triggers** (several can be on at once; none re-ask once today is logged):
  - A chosen task done · B daily fixed time · C last task done · D after N completions · E a task overdue
  - F broken streak · G random time · H weekly/monthly review · I at a place (~1 km) · J AI-personalized prompt
- **Task menu**: right-click any task → "Log mood" to write today's record in one tap.
- **Backfill / dialog**: the page's "Log another day" opens a 6-choice dialog with an editable date.
- **Stats**: days logged, average mood score, sunny days, stormy days and a monthly colour bar.
- **Report**: a local summary is always available; with AI configured, a 150–250 character report in gentle or sharp tone, cached. Local fallback on failure.

## Data and permissions

- Requests `read` (triggers read tasks/completions), `notify`, `ai` and `location`; no `write` or `network`.
- Data lives in `nt.storage`: `records` (with source), `settings` (guide / ten modes / tone / mark map), `reports`, `triggered` (no-repeat guard), synced with the account.
- The background checks with a ≥1-minute timer; notification actions "☀ Good" / "🌧 Rough" log today's mood; tapping the notification itself opens the 6-choice dialog.
- Degrades gracefully with no notification support, no AI model, or denied location.

## Development

```sh
npm install
npm test
npm run build
npm run check -- --strict
npm run dev
```

Install `dist/plugin.zip` from Settings → Plugins → Add plugin → Install from file.
