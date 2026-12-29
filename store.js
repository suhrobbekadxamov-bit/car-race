import { useSyncExternalStore } from 'react'

const STORAGE_KEY = 'winter_road_profile_v2'

const DEFAULT_PROFILE = {
  points: 300,
  unlockedCars: ['bavaria'],
  unlockedPaints: ['crimson', 'arctic', 'obsidian'],
  bestLap: null,
  bestTotal: null,
  bestGhost: null,
  totalGifts: 0,
  highDrift: 0,
}

function loadProfile() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_PROFILE }
    const p = JSON.parse(raw)
    return {
      ...DEFAULT_PROFILE,
      ...p,
      unlockedCars: Array.isArray(p.unlockedCars) && p.unlockedCars.length ? p.unlockedCars : ['bavaria'],
      unlockedPaints: Array.isArray(p.unlockedPaints) && p.unlockedPaints.length ? p.unlockedPaints : ['crimson', 'arctic', 'obsidian'],
    }
  } catch {
    return { ...DEFAULT_PROFILE }
  }
}

function saveProfile(p) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p))
  } catch {
    // quota or privacy mode
  }
}

export const WEATHERS = ['morning', 'fog', 'blizzard', 'aurora']
export const WEATHER_META = {
  morning: { label: 'Морозное утро', short: 'Утро', icon: '☀', grip: 1.0, fogDensity: 0.3, wind: 0.25, frost: 0.12 },
  fog: { label: 'Густой туман', short: 'Туман', icon: '☁', grip: 0.86, fogDensity: 1.0, wind: 0.18, frost: 0.32 },
  blizzard: { label: 'Метель', short: 'Метель', icon: '❄', grip: 0.66, fogDensity: 0.85, wind: 1.0, frost: 0.72 },
  aurora: { label: 'Ночь и сияние', short: 'Ночь', icon: '✦', grip: 0.82, fogDensity: 0.4, wind: 0.35, frost: 0.45 },
}

export const MODES = [
  { id: 'race', label: 'Гонка', desc: '3 круга против ботов' },
  { id: 'free', label: 'Свободно', desc: 'Атмосфера и дрифт' },
  { id: 'timetrial', label: 'На время', desc: 'Круги и призрак' },
]

export const DIFFICULTIES = [
  { id: 'easy', label: 'Лёгкий', mult: 0.82, bonus: 300 },
  { id: 'medium', label: 'Средний', mult: 0.96, bonus: 600 },
  { id: 'hard', label: 'Сложный', mult: 1.08, bonus: 1100 },
]

export const CAMERAS = ['Сзади', 'Капот', 'Кино']

const initialProfile = loadProfile()

let settings = {
  screen: 'menu', // 'menu' | 'playing' | 'finished'
  mode: 'race',
  difficulty: 'medium',
  weather: 'morning',
  carId: initialProfile.unlockedCars[0] || 'bavaria',
  paintId: initialProfile.unlockedPaints[0] || 'crimson',
  camera: 0,
  help: false,
  motionBlur: true,
  muted: false,
  ...{ profile: initialProfile },
}

const listeners = new Set()
const emit = () => listeners.forEach((l) => l())

export const getSettings = () => settings
export function setSettings(patch) {
  settings = { ...settings, ...(typeof patch === 'function' ? patch(settings) : patch) }
  emit()
}
export function useSettings() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    getSettings,
  )
}

export function updateProfile(fn) {
  const next = typeof fn === 'function' ? fn(settings.profile) : { ...settings.profile, ...fn }
  saveProfile(next)
  settings = { ...settings, profile: next }
  emit()
}

export function addPoints(amount) {
  if (!amount) return
  updateProfile((p) => ({ ...p, points: Math.max(0, Math.round(p.points + amount)) }))
}

export function unlockCar(carId, cost) {
  if (settings.profile.unlockedCars.includes(carId)) return true
  if (settings.profile.points < cost) return false
  updateProfile((p) => ({
    ...p,
    points: p.points - cost,
    unlockedCars: [...p.unlockedCars, carId],
  }))
  setSettings({ carId })
  return true
}

export function unlockPaint(paintId, cost) {
  if (settings.profile.unlockedPaints.includes(paintId)) return true
  if (settings.profile.points < cost) return false
  updateProfile((p) => ({
    ...p,
    points: p.points - cost,
    unlockedPaints: [...p.unlockedPaints, paintId],
  }))
  setSettings({ paintId })
  return true
}

export const nextWeather = () =>
  setSettings((s) => ({ weather: WEATHERS[(WEATHERS.indexOf(s.weather) + 1) % WEATHERS.length] }))
export const nextCamera = () => setSettings((s) => ({ camera: (s.camera + 1) % CAMERAS.length }))

// Быстро меняющееся состояние — читается в useFrame и requestAnimationFrame без перерисовок React
export const car = {
  x: 0, y: 0, z: 0,
  heading: 0,
  vx: 0, vz: 0,
  speed: 0,
  steer: 0,
  lateral: 0,
  slipAngle: 0,
  rpm: 0.2,
  gear: 1,
  throttle: 0,
  onRoad: true,
  surface: 'road', // 'road' | 'bridge' | 'tunnel' | 'ice' | 'snow'
  handbrake: false,
  braking: false,
  inTunnel: false,
  onBridge: false,
  ready: false,
  roadIndex: 0,
  lapProgress: 0, // 0..1
  totalProgress: 0,
  crashed: 0,
}

export const input = {
  forward: false,
  back: false,
  left: false,
  right: false,
  brake: false,
  reset: false,
}

// Состояние ботов для миникарты и коллизий
export const rivals = [
  { id: 0, x: 0, y: 0, z: 0, heading: 0, speed: 0, roadIndex: 0, totalProgress: 0, carId: 'stuttgart', color: '#e8edf5', name: 'Алекс' },
  { id: 1, x: 0, y: 0, z: 0, heading: 0, speed: 0, roadIndex: 0, totalProgress: 0, carId: 'affalterbach', color: '#0f6a4d', name: 'Макс' },
  { id: 2, x: 0, y: 0, z: 0, heading: 0, speed: 0, roadIndex: 0, totalProgress: 0, carId: 'ingolstadt', color: '#2563eb', name: 'Ева' },
]

// Дрифт-система
export const drift = {
  active: false,
  livePoints: 0,
  mult: 1,
  comboTime: 0,
  grace: 0,
  sessionPoints: 0,
  lastBanked: 0,
  lastBankedTime: 0,
  failed: false,
  failedTime: 0,
}

// Состояние гонки / заезда на время
export const race = {
  phase: 'idle', // 'idle' | 'countdown' | 'racing' | 'finished'
  countdown: 3,
  timer: 0,
  lap: 1,
  totalLaps: 3,
  lapStart: 0,
  lastLap: null,
  bestLap: null,
  position: 1,
  totalCars: 4,
  checkpoint: 0,
  totalCheckpoints: 6,
  lastCheckpointSplit: null,
  lastCheckpointTime: 0,
  finishPlace: 1,
  finishTime: 0,
  earnedBreakdown: null,
  runId: 0,
}

// Сбор новогодних подарков
export const gifts = {
  collected: 0,
  total: 12,
  timer: 90,
  active: true,
  lastPickupTime: 0,
  lastPickupBonus: 0,
  positions: [], // [{x,y,z,collected}]
  burstQueue: [], // [{x,y,z,color}]
}

// Запись и воспроизведение призрака (Time Trial)
export const ghostState = {
  recording: [],
  recordTimer: 0,
  x: 0, y: 0, z: 0, heading: 0,
  visible: false,
}

export function resetRunState() {
  drift.active = false
  drift.livePoints = 0
  drift.mult = 1
  drift.comboTime = 0
  drift.grace = 0
  drift.sessionPoints = 0
  drift.lastBanked = 0
  drift.lastBankedTime = 0
  drift.failed = false

  const mode = settings.mode
  race.runId += 1
  race.phase = mode === 'free' ? 'racing' : 'countdown'
  race.countdown = 3.2
  race.timer = 0
  race.lap = 1
  race.totalLaps = 3
  race.lapStart = 0
  race.lastLap = null
  race.bestLap = null
  race.position = 1
  race.totalCars = mode === 'race' ? 4 : 1
  race.checkpoint = 0
  race.lastCheckpointSplit = null
  race.lastCheckpointTime = 0
  race.finishPlace = 1
  race.finishTime = 0
  race.earnedBreakdown = null

  gifts.collected = 0
  gifts.timer = 95
  gifts.active = true
  gifts.lastPickupTime = 0
  gifts.burstQueue = []
  gifts.positions.forEach((g) => { g.collected = false })

  ghostState.recording = []
  ghostState.recordTimer = 0
  ghostState.visible = false
}

export function startGame() {
  resetRunState()
  setSettings({ screen: 'playing' })
}

export function finishGame(place = 1) {
  if (race.phase === 'finished') return
  race.phase = 'finished'
  race.finishPlace = place
  race.finishTime = race.timer

  const mode = settings.mode
  const diff = DIFFICULTIES.find((d) => d.id === settings.difficulty) || DIFFICULTIES[1]

  let placeBonus = 0
  if (mode === 'race') {
    placeBonus = place === 1 ? diff.bonus : place === 2 ? Math.round(diff.bonus * 0.55) : place === 3 ? Math.round(diff.bonus * 0.3) : 100
  } else if (mode === 'timetrial') {
    placeBonus = race.timer < 110 ? 750 : race.timer < 135 ? 450 : 250
  }

  const driftBonus = Math.round(drift.sessionPoints * 0.25)
  const giftBonus = gifts.collected * 60
  const totalEarned = placeBonus + driftBonus + giftBonus

  race.earnedBreakdown = { placeBonus, driftBonus, giftBonus, totalEarned }

  updateProfile((p) => {
    const nextBestLap = race.bestLap && (!p.bestLap || race.bestLap < p.bestLap) ? race.bestLap : p.bestLap
    let nextBestTotal = p.bestTotal
    let nextBestGhost = p.bestGhost
    if (mode === 'timetrial' && (!p.bestTotal || race.timer < p.bestTotal)) {
      nextBestTotal = race.timer
      if (ghostState.recording.length > 20) {
        nextBestGhost = ghostState.recording
      }
    }
    return {
      ...p,
      points: p.points + totalEarned,
      bestLap: nextBestLap,
      bestTotal: nextBestTotal,
      bestGhost: nextBestGhost,
      totalGifts: p.totalGifts + gifts.collected,
      highDrift: Math.max(p.highDrift || 0, Math.round(drift.sessionPoints)),
    }
  })

  setSettings({ screen: 'finished' })
}

export function returnToMenu() {
  // сохранить дрифт и подарки из свободного режима
  if (settings.mode === 'free' && settings.screen === 'playing') {
    const driftBonus = Math.round(drift.sessionPoints * 0.25)
    const giftBonus = gifts.collected * 40
    if (driftBonus + giftBonus > 0) {
      updateProfile((p) => ({
        ...p,
        points: p.points + driftBonus + giftBonus,
        totalGifts: p.totalGifts + gifts.collected,
        highDrift: Math.max(p.highDrift || 0, Math.round(drift.sessionPoints)),
      }))
    }
  }
  race.phase = 'idle'
  setSettings({ screen: 'menu' })
}
