# Interstitial Journal

A minimal Mac journaling app that nudges you to write throughout the day. It fires a notification at random intervals (15–40 min by default), and each entry is auto-stamped with the date and time.

Inspired by the [interstitial journaling](https://every.to/superorganizers/the-practice-of-interstitial-journaling) practice.

---

## Features

- 🔔 Random reminder notifications (15–40 min, fully adjustable)
- 🕐 Auto-timestamped entries
- 📓 Notebook-style UI with ruled lines
- 💾 Entries saved locally as JSON (in `~/Library/Application Support/interstitial-journal/`)
- 🌙 Dark mode support
- 🖥 Lives in your menu bar / dock

---

## Prerequisites

- [Node.js](https://nodejs.org/) v18 or later
- A Mac (Apple Silicon or Intel)

---

## Quick start (run in development)

```bash
# 1. Clone the repo
git clone https://github.com/YOUR_USERNAME/interstitial-journal.git
cd interstitial-journal

# 2. Install dependencies
npm install

# 3. Run
npm start
```

---

## Build a distributable .dmg

```bash
npm run dist
```

The `.dmg` will appear in `dist/`. Open it, drag the app to Applications, and you're done.

---

## Keyboard shortcuts

| Shortcut | Action |
|----------|--------|
| `Cmd+Enter` | Save entry |
| `Esc` | Discard / close editor |

---

## Data & privacy

All entries are stored locally on your Mac:

```
~/Library/Application Support/interstitial-journal/entries.json
```

Nothing is ever sent anywhere. Click the folder icon (top right) to open the data directory directly.

---

## Project structure

```
interstitial-journal/
├── src/
│   ├── main.js        # Electron main process (window, tray, notifications)
│   ├── preload.js     # Secure IPC bridge
│   ├── index.html     # App UI
│   ├── style.css      # Styles
│   └── renderer.js    # UI logic
├── assets/            # App icons (add icon.icns here for builds)
├── package.json
└── README.md
```

---

## Pushing to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/interstitial-journal.git
git push -u origin main
```

---

## License

MIT
