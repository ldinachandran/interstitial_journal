const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('journal', {
  loadEntries: () => ipcRenderer.invoke('load-entries'),
  saveEntries: (entries) => ipcRenderer.invoke('save-entries', entries),
  getDataPath: () => ipcRenderer.invoke('get-data-path'),
  scheduleReminder: (minMs, maxMs) => ipcRenderer.send('schedule-reminder', { minMs, maxMs }),
  toggleReminders: (active) => ipcRenderer.send('toggle-reminders', active),
  openDataFolder: () => ipcRenderer.send('open-data-folder'),

  onOpenEditor: (cb) => ipcRenderer.on('open-editor', cb),
  onReminderFired: (cb) => ipcRenderer.on('reminder-fired', cb),
  onNextReminder: (cb) => ipcRenderer.on('next-reminder', (_, ts) => cb(ts)),
  onReminderState: (cb) => ipcRenderer.on('reminder-state', (_, active) => cb(active)),
})
