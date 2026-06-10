/* global window */
'use strict'

// ── State ──────────────────────────────────────────────────────────────────
let entries = []
let remindersActive = true
let countdownInterval = null

// ── Elements ───────────────────────────────────────────────────────────────
const $ = id => document.getElementById(id)

const els = {
  todayLabel:      $('today-label'),
  dateLabel:       $('date-label'),
  newEntryBtn:     $('new-entry-btn'),
  minSlider:       $('min-slider'),
  maxSlider:       $('max-slider'),
  minOut:          $('min-out'),
  maxOut:          $('max-out'),
  toggleBtn:       $('toggle-btn'),
  toggleLabel:     $('toggle-label'),
  countdownBar:    $('countdown-bar'),
  pausedBar:       $('paused-bar'),
  countdown:       $('countdown'),
  reminderBanner:  $('reminder-banner'),
  bannerWriteBtn:  $('banner-write-btn'),
  bannerDismissBtn:$('banner-dismiss-btn'),
  editorWrap:      $('editor-wrap'),
  editorTs:        $('editor-ts'),
  entryInput:      $('entry-input'),
  wordCount:       $('word-count'),
  discardBtn:      $('discard-btn'),
  saveBtn:         $('save-btn'),
  notebook:        $('notebook'),
  entryArea:       $('entry-area'),
  emptyState:      $('empty-state'),
  dataFolderBtn:   $('data-folder-btn'),
}

// ── Date helpers ───────────────────────────────────────────────────────────
function fmtDate(d) {
  return d.toLocaleDateString('en-NZ', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
}

function fmtTs(iso) {
  return new Date(iso).toLocaleString('en-NZ', {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

function fmtFull(d) {
  return d.toLocaleString('en-NZ', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

function updateDateLabel() {
  const now = new Date()
  els.dateLabel.textContent = fmtDate(now)
}

// ── Render entries ─────────────────────────────────────────────────────────
function renderEntries() {
  const existing = els.entryArea.querySelectorAll('.entry-item')
  existing.forEach(e => e.remove())

  if (entries.length === 0) {
    els.emptyState.classList.remove('hidden')
    return
  }
  els.emptyState.classList.add('hidden')

  const sorted = [...entries].sort((a, b) => new Date(b.ts) - new Date(a.ts))

  sorted.forEach(entry => {
    const div = document.createElement('div')
    div.className = 'entry-item'
    div.innerHTML = `
      <div class="entry-dot"></div>
      <div class="entry-timestamp">${fmtTs(entry.ts)}</div>
      <div class="entry-text">${escHtml(entry.text)}</div>
    `
    els.entryArea.appendChild(div)
  })
}

function escHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

// ── Editor ─────────────────────────────────────────────────────────────────
function openEditor() {
  els.editorTs.textContent = fmtFull(new Date())
  els.entryInput.value = ''
  updateWordCount()
  els.editorWrap.classList.remove('hidden')
  els.entryInput.focus()
  els.reminderBanner.classList.add('hidden')
}

function closeEditor() {
  els.editorWrap.classList.add('hidden')
}

function saveEntry() {
  const text = els.entryInput.value.trim()
  if (!text) { closeEditor(); return }

  entries.push({ ts: new Date().toISOString(), text })
  window.journal.saveEntries(entries)
  renderEntries()
  closeEditor()
}

function updateWordCount() {
  const txt = els.entryInput.value.trim()
  const wc = txt ? txt.split(/\s+/).filter(Boolean).length : 0
  els.wordCount.textContent = wc + (wc === 1 ? ' word' : ' words')
}

// ── Reminders ──────────────────────────────────────────────────────────────
function getRange() {
  const mn = parseInt(els.minSlider.value)
  const mx = parseInt(els.maxSlider.value)
  return [mn * 60 * 1000, Math.max((mn + 5) * 60 * 1000, mx * 60 * 1000)]
}

function sendReminderSchedule() {
  const [minMs, maxMs] = getRange()
  window.journal.scheduleReminder(minMs, maxMs)
}

function startCountdown(targetTs) {
  clearInterval(countdownInterval)
  countdownInterval = setInterval(() => {
    const left = Math.max(0, targetTs - Date.now())
    const m = Math.floor(left / 60000)
    const s = Math.floor((left % 60000) / 1000)
    els.countdown.textContent = `${m}m ${s.toString().padStart(2,'0')}s`
    if (left <= 0) clearInterval(countdownInterval)
  }, 1000)
}

function toggleReminders() {
  remindersActive = !remindersActive
  window.journal.toggleReminders(remindersActive)
  updateReminderUI()
  if (remindersActive) sendReminderSchedule()
}

function updateReminderUI() {
  if (remindersActive) {
    els.toggleLabel.textContent = 'Pause'
    els.countdownBar.classList.remove('hidden')
    els.pausedBar.classList.add('hidden')
  } else {
    els.toggleLabel.textContent = 'Resume'
    els.countdownBar.classList.add('hidden')
    els.pausedBar.classList.remove('hidden')
    clearInterval(countdownInterval)
  }
}

// ── IPC listeners ──────────────────────────────────────────────────────────
window.journal.onOpenEditor(() => openEditor())

window.journal.onReminderFired(() => {
  els.reminderBanner.classList.remove('hidden')
})

window.journal.onNextReminder((ts) => {
  startCountdown(ts)
})

window.journal.onReminderState((active) => {
  remindersActive = active
  updateReminderUI()
})

// ── Event listeners ────────────────────────────────────────────────────────
els.newEntryBtn.addEventListener('click', openEditor)
els.discardBtn.addEventListener('click', closeEditor)
els.saveBtn.addEventListener('click', saveEntry)
els.bannerWriteBtn.addEventListener('click', () => { els.reminderBanner.classList.add('hidden'); openEditor() })
els.bannerDismissBtn.addEventListener('click', () => els.reminderBanner.classList.add('hidden'))
els.toggleBtn.addEventListener('click', toggleReminders)
els.dataFolderBtn.addEventListener('click', () => window.journal.openDataFolder())

els.entryInput.addEventListener('input', updateWordCount)
els.entryInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) saveEntry()
  if (e.key === 'Escape') closeEditor()
})

els.minSlider.addEventListener('input', () => {
  const v = parseInt(els.minSlider.value)
  els.minOut.textContent = v
  if (parseInt(els.maxSlider.value) <= v + 5) {
    els.maxSlider.value = v + 5
    els.maxOut.textContent = v + 5
  }
  sendReminderSchedule()
})

els.maxSlider.addEventListener('input', () => {
  const v = parseInt(els.maxSlider.value)
  els.maxOut.textContent = v
  if (parseInt(els.minSlider.value) >= v - 5) {
    els.minSlider.value = v - 5
    els.minOut.textContent = v - 5
  }
  sendReminderSchedule()
})

// ── Init ───────────────────────────────────────────────────────────────────
async function init() {
  entries = await window.journal.loadEntries()
  updateDateLabel()
  renderEntries()
  setInterval(updateDateLabel, 60000)
}

init()
