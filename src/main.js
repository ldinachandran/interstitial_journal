const { app, BrowserWindow, Notification, ipcMain, Tray, Menu, nativeImage, shell } = require('electron')
const path = require('path')
const fs = require('fs')

let mainWindow = null
let tray = null
let reminderTimeout = null
let reminderActive = true
let nextReminderMs = 0

// ── Data storage ──────────────────────────────────────────────────────────────
const dataDir = path.join(app.getPath('userData'), 'journal')
const dataFile = path.join(dataDir, 'entries.json')

function ensureDataDir() {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true })
}

function loadEntries() {
  ensureDataDir()
  try {
    if (fs.existsSync(dataFile)) return JSON.parse(fs.readFileSync(dataFile, 'utf8'))
  } catch (e) { console.error('Failed to load entries:', e) }
  return []
}

function saveEntries(entries) {
  ensureDataDir()
  fs.writeFileSync(dataFile, JSON.stringify(entries, null, 2), 'utf8')
}

// ── Window ────────────────────────────────────────────────────────────────────
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 780,
    height: 700,
    minWidth: 560,
    minHeight: 500,
    titleBarStyle: 'hiddenInset',
    vibrancy: 'under-window',
    backgroundColor: '#ffffff',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    show: false
  })

  mainWindow.loadFile(path.join(__dirname, 'index.html'))

  mainWindow.once('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.on('close', (e) => {
    if (process.platform === 'darwin') {
      e.preventDefault()
      mainWindow.hide()
    }
  })
}

// ── Tray ──────────────────────────────────────────────────────────────────────
function createTray() {
  // Simple 16x16 template image fallback if no icon file
  const iconPath = path.join(__dirname, '..', 'assets', 'trayicon.png')
  let icon
  if (fs.existsSync(iconPath)) {
    icon = nativeImage.createFromPath(iconPath)
  } else {
    // 16x16 white pencil icon as base64 PNG
    icon = nativeImage.createEmpty()
  }

  tray = new Tray(icon)
  tray.setToolTip('Interstitial Journal')
  updateTrayMenu()

  tray.on('click', () => {
    showWindow()
  })
}

function updateTrayMenu() {
  const contextMenu = Menu.buildFromTemplate([
    { label: 'Open Journal', click: showWindow },
    { label: 'New Entry', click: () => { showWindow(); mainWindow.webContents.send('open-editor') } },
    { type: 'separator' },
    {
      label: reminderActive ? 'Pause Reminders' : 'Resume Reminders',
      click: () => {
        reminderActive = !reminderActive
        if (reminderActive) scheduleReminder(nextReminderMs)
        else clearTimeout(reminderTimeout)
        mainWindow.webContents.send('reminder-state', reminderActive)
        updateTrayMenu()
      }
    },
    { type: 'separator' },
    { label: 'Quit', click: () => { app.quit() } }
  ])
  tray.setContextMenu(contextMenu)
}

function showWindow() {
  if (!mainWindow) createWindow()
  mainWindow.show()
  mainWindow.focus()
  app.dock.show()
}

// ── Reminders ─────────────────────────────────────────────────────────────────
function scheduleReminder(minMs, maxMs) {
  clearTimeout(reminderTimeout)
  if (!reminderActive) return

  // Use provided range or defaults
  const lo = minMs || 15 * 60 * 1000
  const hi = maxMs || 40 * 60 * 1000
  const delay = lo + Math.random() * (hi - lo)
  nextReminderMs = delay

  reminderTimeout = setTimeout(() => {
    fireReminder(lo, hi)
  }, delay)

  // Tell renderer how long until next reminder
  if (mainWindow) {
    mainWindow.webContents.send('next-reminder', Date.now() + delay)
  }

  console.log(`Next reminder in ${Math.round(delay / 60000)} min`)
}

function fireReminder(lo, hi) {
  if (Notification.isSupported()) {
    const notif = new Notification({
      title: 'Journal check-in ✏️',
      body: 'Take a moment — how are you doing right now?',
      sound: 'default',
      actions: [{ type: 'button', text: 'Write entry' }]
    })
    notif.on('click', () => showWindow())
    notif.on('action', () => {
      showWindow()
      mainWindow.webContents.send('open-editor')
    })
    notif.show()
  }

  if (mainWindow) mainWindow.webContents.send('reminder-fired')
  scheduleReminder(lo, hi)
}

// ── IPC handlers ──────────────────────────────────────────────────────────────
ipcMain.handle('load-entries', () => loadEntries())
ipcMain.handle('save-entries', (_, entries) => { saveEntries(entries); return true })
ipcMain.handle('get-data-path', () => dataDir)

ipcMain.on('schedule-reminder', (_, { minMs, maxMs }) => {
  scheduleReminder(minMs, maxMs)
})

ipcMain.on('toggle-reminders', (_, active) => {
  reminderActive = active
  if (active) scheduleReminder()
  else clearTimeout(reminderTimeout)
  updateTrayMenu()
})

ipcMain.on('open-data-folder', () => {
  shell.openPath(dataDir)
})

// ── App lifecycle ─────────────────────────────────────────────────────────────
app.whenReady().then(() => {
  createWindow()
  createTray()
  scheduleReminder()

  app.on('activate', () => {
    showWindow()
  })
})

app.on('window-all-closed', (e) => {
  e.preventDefault() // keep running in tray on macOS
})

app.on('before-quit', () => {
  mainWindow?.removeAllListeners('close')
})
