import React, { useState, useEffect, useRef, useCallback } from 'react'
import { MetronomeEngine } from './audio/metronomeEngine'
import {
  MAX_BPM,
  MIN_BPM,
  SUBDIVISION_MAP,
  SUBDIVISION_PATTERNS,
  TIME_SIGNATURES,
  getTempoMarking,
  type SubdivisionId,
} from './types/metronome'
import { RhythmIcon } from './components/RhythmIcon'
import { TempoScrubber } from './components/TempoScrubber'
import { BeatTimelineDots } from './components/BeatTimelineDots'
import './App.css'

const DEFAULT_METER_INDEX = TIME_SIGNATURES.findIndex((ts) => ts.id === '4/4')
const INITIAL_SUBDIVISIONS: SubdivisionId[] = [
  'quarter',
  'quarter',
  'quarter',
  'quarter',
]

function padTwo(n: number): string {
  return String(n).padStart(2, '0')
}

export function App() {
  const [bpm, setBpm] = useState<number>(120)
  const [meterIndex, setMeterIndex] = useState<number>(DEFAULT_METER_INDEX)
  const [subdivisions, setSubdivisions] = useState<SubdivisionId[]>(INITIAL_SUBDIVISIONS)
  const [accentEnabled, setAccentEnabled] = useState<boolean>(true)
  const [isPlaying, setIsPlaying] = useState<boolean>(false)

  // Live audio-synced visual beat & subdivision state
  const [activeBeat, setActiveBeat] = useState<number>(-1)
  const [activeSub, setActiveSub] = useState<number>(-1)
  const [activeHasSound, setActiveHasSound] = useState<boolean>(true)
  const [pulseTick, setPulseTick] = useState<number>(0)

  // Selected beat for subdivision editing (null = clean playback mode, click any beat to edit)
  const [selectedBeat, setSelectedBeat] = useState<number | null>(null)
  // Remember last edited beat index so closing drawer animation never blanks out mid-glide
  const [lastEditedBeat, setLastEditedBeat] = useState<number>(0)
  const [meterSheetOpen, setMeterSheetOpen] = useState<boolean>(false)
  const [tapFlash, setTapFlash] = useState<boolean>(false)

  // Inline BPM typing state
  const [editingBpm, setEditingBpm] = useState<boolean>(false)
  const [bpmDraft, setBpmDraft] = useState<string>('120')
  const bpmInputRef = useRef<HTMLInputElement | null>(null)

  const currentMeter = TIME_SIGNATURES[meterIndex] ?? TIME_SIGNATURES[DEFAULT_METER_INDEX]
  const beatMs = Math.round(60000 / bpm)
  const tempoMarking = getTempoMarking(bpm)

  const engineRef = useRef<MetronomeEngine | null>(null)
  const tapTimesRef = useRef<number[]>([])
  const repeatTimerRef = useRef<number | null>(null)
  const repeatIntervalRef = useRef<number | null>(null)

  useEffect(() => {
    if (editingBpm && bpmInputRef.current) {
      bpmInputRef.current.focus()
      bpmInputRef.current.select()
    }
  }, [editingBpm])

  useEffect(() => {
    const engine = new MetronomeEngine(
      {
        bpm: 120,
        beats: TIME_SIGNATURES[DEFAULT_METER_INDEX].beats,
        subdivisions: INITIAL_SUBDIVISIONS,
        accentEnabled: true,
      },
      {
        onVisualBeat: (beatIndex, subIndex, hasSound) => {
          setActiveBeat(beatIndex)
          setActiveSub(subIndex)
          setActiveHasSound(hasSound)
          setPulseTick((t) => (t + 1) % 100000)
        },
      },
    )
    engineRef.current = engine
    return () => {
      engine.destroy()
      engineRef.current = null
    }
  }, [])

  useEffect(() => {
    engineRef.current?.updateConfig({
      bpm,
      beats: currentMeter.beats,
      subdivisions,
      accentEnabled,
    })
  }, [bpm, currentMeter.beats, subdivisions, accentEnabled])

  // Keep screen awake on mobile PWA while metronome is playing
  useEffect(() => {
    if (!isPlaying || !('wakeLock' in navigator)) return

    let sentinel: WakeLockSentinel | null = null
    let cancelled = false

    const requestLock = async () => {
      try {
        const lock = await navigator.wakeLock.request('screen')
        if (cancelled) {
          await lock.release()
          return
        }
        sentinel = lock
      } catch {
        // Wake Lock may be unavailable in low-battery or unsupported browsers
      }
    }

    void requestLock()

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && !cancelled) {
        void requestLock()
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', handleVisibility)
      if (sentinel) {
        void sentinel.release().catch(() => {})
      }
    }
  }, [isPlaying])

  const clampBpm = useCallback((val: number) => {
    return Math.max(MIN_BPM, Math.min(MAX_BPM, Math.round(val)))
  }, [])

  const applyMeterIndex = useCallback((nextIdx: number) => {
    const wrapped = (nextIdx + TIME_SIGNATURES.length) % TIME_SIGNATURES.length
    const nextMeter = TIME_SIGNATURES[wrapped]
    setMeterIndex(wrapped)
    setSubdivisions((prev) => {
      const next: SubdivisionId[] = []
      for (let i = 0; i < nextMeter.beats; i++) {
        next.push(prev[i] ?? 'quarter')
      }
      return next
    })
    setSelectedBeat((prev) => {
      if (prev === null) return null
      return prev >= nextMeter.beats ? nextMeter.beats - 1 : prev
    })
    setLastEditedBeat((prev) => (prev >= nextMeter.beats ? nextMeter.beats - 1 : prev))
    setActiveBeat((prev) => (prev >= nextMeter.beats ? 0 : prev))
  }, [])

  const handleStart = useCallback(() => {
    engineRef.current?.start()
    setIsPlaying(true)
  }, [])

  const handleStop = useCallback(() => {
    engineRef.current?.stop()
    setIsPlaying(false)
    setActiveBeat(-1)
    setActiveSub(-1)
  }, [])

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      handleStop()
    } else {
      handleStart()
    }
  }, [isPlaying, handleStart, handleStop])

  const handleTapTempo = useCallback(() => {
    const now = performance.now()
    const history = tapTimesRef.current

    if (!isPlaying) {
      engineRef.current?.playTapFeedback()
    }

    setTapFlash(true)
    window.setTimeout(() => setTapFlash(false), 120)

    if (history.length > 0 && now - history[history.length - 1] > 2000) {
      tapTimesRef.current = [now]
      return
    }

    history.push(now)
    if (history.length > 6) {
      history.shift()
    }

    if (history.length >= 2) {
      let sum = 0
      for (let i = 1; i < history.length; i++) {
        sum += history[i] - history[i - 1]
      }
      const avgMs = sum / (history.length - 1)
      if (avgMs > 180 && avgMs < 2500) {
        setBpm(clampBpm(60000 / avgMs))
      }
    }
  }, [clampBpm, isPlaying])

  const stopHoldRepeat = useCallback(() => {
    if (repeatTimerRef.current !== null) {
      window.clearTimeout(repeatTimerRef.current)
      repeatTimerRef.current = null
    }
    if (repeatIntervalRef.current !== null) {
      window.clearInterval(repeatIntervalRef.current)
      repeatIntervalRef.current = null
    }
  }, [])

  useEffect(() => stopHoldRepeat, [stopHoldRepeat])

  const startHoldRepeat = useCallback(
    (delta: number) => {
      stopHoldRepeat()
      setBpm((prev) => clampBpm(prev + delta))
      repeatTimerRef.current = window.setTimeout(() => {
        repeatIntervalRef.current = window.setInterval(() => {
          setBpm((prev) => clampBpm(prev + delta))
        }, 70)
      }, 320)
    },
    [clampBpm, stopHoldRepeat],
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return
      }

      if (e.code === 'Space') {
        e.preventDefault()
        handleTogglePlay()
      } else if (e.key === 'Escape') {
        if (meterSheetOpen) {
          setMeterSheetOpen(false)
        } else if (selectedBeat !== null) {
          setSelectedBeat(null)
        }
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault()
        handleTapTempo()
      } else if (e.key === 'ArrowUp' || e.key === '+' || e.key === '=') {
        e.preventDefault()
        setBpm((p) => clampBpm(p + (e.shiftKey ? 5 : 1)))
      } else if (e.key === 'ArrowDown' || e.key === '-' || e.key === '_') {
        e.preventDefault()
        setBpm((p) => clampBpm(p - (e.shiftKey ? 5 : 1)))
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleTogglePlay, handleTapTempo, clampBpm, meterSheetOpen, selectedBeat])

  const commitBpmDraft = () => {
    const parsed = Number.parseInt(bpmDraft, 10)
    if (!Number.isNaN(parsed)) {
      setBpm(clampBpm(parsed))
    }
    setEditingBpm(false)
  }

  const handleSelectSubdivision = (patternId: SubdivisionId) => {
    if (selectedBeat === null) return
    setSubdivisions((prev) => {
      const next = [...prev]
      next[selectedBeat] = patternId
      return next
    })
  }

  const handleApplyToAll = () => {
    if (selectedBeat === null) return
    const currentSub = subdivisions[selectedBeat] ?? 'quarter'
    setSubdivisions(Array.from({ length: currentMeter.beats }, () => currentSub))
  }

  const handleToggleBeatEdit = (idx: number) => {
    setSelectedBeat((prev) => {
      if (prev === idx) return null
      setLastEditedBeat(idx)
      return idx
    })
  }

  const isEditing = selectedBeat !== null
  const displayEditBeat = Math.min(
    selectedBeat ?? lastEditedBeat,
    Math.max(0, currentMeter.beats - 1),
  )
  const displayPatternId: SubdivisionId = subdivisions[displayEditBeat] ?? 'quarter'
  const displayPattern = SUBDIVISION_MAP[displayPatternId] ?? SUBDIVISION_MAP.quarter

  const desktopBeatCols =
    currentMeter.beats <= 4
      ? currentMeter.beats
      : currentMeter.beats <= 6
        ? 3
        : 4

  const mobileBeatCols =
    currentMeter.beats <= 4
      ? currentMeter.beats
      : currentMeter.beats === 6
        ? 3
        : 4

  return (
    <main className="poster">
      {/* MASTHEAD EDITORIAL BAR */}
      <header className="masthead">
        <div className="masthead-brand">
          <span className="brand-mark" aria-hidden="true" />
          <h1 className="brand-title">PULSE / 01</h1>
          <span className="brand-tag">RHYTHM METRONOME</span>
        </div>

        <div className="masthead-meta">
          <span className="meta-chip">{tempoMarking}</span>
          <span className="meta-chip meta-chip--mono">{beatMs} MS</span>
          <button
            type="button"
            role="switch"
            aria-checked={accentEnabled}
            className={`accent-block ${accentEnabled ? 'is-on' : 'is-off'}`}
            onClick={() => setAccentEnabled((v) => !v)}
          >
            <span className="accent-block-dot" aria-hidden="true" />
            <span>ACCENT {accentEnabled ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      </header>

      {/* MAIN ASYMMETRIC SWISS GRID */}
      <div className="poster-grid">
        {/* LEFT COLUMN: TEMPO MONUMENT + METER + TRANSPORT */}
        <section className="col-left" aria-label="Tempo, Meter, and Transport Controls">
          {/* 01 / TEMPO MONUMENT */}
          <div
            className="cell cell-tempo"
            onWheel={(e) => {
              if (editingBpm) return
              e.preventDefault()
              const step = e.shiftKey ? 5 : 1
              setBpm((p) => clampBpm(p + (e.deltaY < 0 ? step : -step)))
            }}
          >
            <div className="cell-kicker">
              <span>01 / TEMPO</span>
              <span className="kicker-right kicker-hint">RANGE 30–240 · CLICK VALUE</span>
            </div>

            <div className="tempo-hero-row">
              <div
                className="bpm-figure-wrap"
                onClick={() => {
                  if (!editingBpm) {
                    setBpmDraft(String(bpm))
                    setEditingBpm(true)
                  }
                }}
                title="Click to type BPM or scroll to adjust"
              >
                {editingBpm ? (
                  <input
                    ref={bpmInputRef}
                    type="number"
                    inputMode="numeric"
                    min={MIN_BPM}
                    max={MAX_BPM}
                    value={bpmDraft}
                    onChange={(e) => setBpmDraft(e.target.value)}
                    onBlur={commitBpmDraft}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitBpmDraft()
                      if (e.key === 'Escape') setEditingBpm(false)
                    }}
                    className="bpm-input"
                    aria-label="Enter BPM"
                  />
                ) : (
                  <span className="bpm-figure">{bpm}</span>
                )}
                <div className="bpm-unit-col">
                  <span
                    key={isPlaying ? `led-${pulseTick}` : 'idle'}
                    className={`bpm-pulse-square ${isPlaying && activeHasSound ? 'is-flashing' : ''}`}
                    aria-hidden="true"
                  />
                  <span className="bpm-unit">BPM</span>
                </div>
              </div>

              {/* Mobile-only compact Meter + Tap stack right beside BPM */}
              <div className="mobile-quick-stack">
                <button
                  type="button"
                  className={`mobile-meter-btn ${meterSheetOpen ? 'is-open' : ''}`}
                  onClick={() => setMeterSheetOpen((o) => !o)}
                  aria-expanded={meterSheetOpen}
                >
                  <span className="mobile-btn-kicker">METER</span>
                  <span className="mobile-meter-val">{currentMeter.label}</span>
                </button>
                <button
                  type="button"
                  className={`mobile-tap-btn ${tapFlash ? 'is-flashing' : ''}`}
                  onPointerDown={(e) => {
                    e.preventDefault()
                    handleTapTempo()
                  }}
                >
                  TAP
                </button>
              </div>
            </div>

            <TempoScrubber bpm={bpm} onBpmChange={setBpm} />

            {/* Precision Nudge & Tap Strip */}
            <div className="tempo-actions">
              <button
                type="button"
                className="tempo-action-btn"
                aria-label="Decrease BPM by 5"
                onPointerDown={(e) => {
                  e.preventDefault()
                  startHoldRepeat(-5)
                }}
                onPointerUp={stopHoldRepeat}
                onPointerLeave={stopHoldRepeat}
                onPointerCancel={stopHoldRepeat}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setBpm((p) => clampBpm(p - 5))
                  }
                }}
              >
                −5
              </button>
              <button
                type="button"
                className="tempo-action-btn"
                aria-label="Decrease BPM by 1"
                onPointerDown={(e) => {
                  e.preventDefault()
                  startHoldRepeat(-1)
                }}
                onPointerUp={stopHoldRepeat}
                onPointerLeave={stopHoldRepeat}
                onPointerCancel={stopHoldRepeat}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setBpm((p) => clampBpm(p - 1))
                  }
                }}
              >
                −1
              </button>
              <button
                type="button"
                className="tempo-action-btn"
                aria-label="Increase BPM by 1"
                onPointerDown={(e) => {
                  e.preventDefault()
                  startHoldRepeat(1)
                }}
                onPointerUp={stopHoldRepeat}
                onPointerLeave={stopHoldRepeat}
                onPointerCancel={stopHoldRepeat}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setBpm((p) => clampBpm(p + 1))
                  }
                }}
              >
                +1
              </button>
              <button
                type="button"
                className="tempo-action-btn"
                aria-label="Increase BPM by 5"
                onPointerDown={(e) => {
                  e.preventDefault()
                  startHoldRepeat(5)
                }}
                onPointerUp={stopHoldRepeat}
                onPointerLeave={stopHoldRepeat}
                onPointerCancel={stopHoldRepeat}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setBpm((p) => clampBpm(p + 5))
                  }
                }}
              >
                +5
              </button>
              <button
                type="button"
                className={`tempo-action-btn tempo-action-btn--tap ${tapFlash ? 'is-flashing' : ''}`}
                onPointerDown={(e) => {
                  e.preventDefault()
                  handleTapTempo()
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    handleTapTempo()
                  }
                }}
              >
                TAP
              </button>
            </div>
          </div>

          {/* BOTTOM LEFT: 02 / METER + BOLD TRANSPORT BLOCK */}
          <div className="left-bottom-row">
            <div className="cell cell-meter">
              <div className="cell-kicker">
                <span>02 / METER</span>
                <span className="kicker-right">{currentMeter.beats} BEATS</span>
              </div>

              <button
                type="button"
                className={`meter-hero-btn ${meterSheetOpen ? 'is-open' : ''}`}
                aria-expanded={meterSheetOpen}
                aria-label={`Time signature ${currentMeter.label}, click to choose`}
                onClick={() => setMeterSheetOpen((o) => !o)}
              >
                <span className="meter-hero-value">{currentMeter.label}</span>
                <span className="meter-hero-hint">
                  {meterSheetOpen ? 'CLOSE' : 'CHANGE ↗'}
                </span>
              </button>
            </div>

            <button
              type="button"
              className={`transport-hero-btn ${isPlaying ? 'is-playing' : 'is-stopped'}`}
              onClick={handleTogglePlay}
              aria-pressed={isPlaying}
            >
              <span className="transport-kicker">
                {isPlaying ? 'RUNNING · SPACE' : 'READY · SPACE'}
              </span>
              <span className="transport-main">
                {isPlaying ? (
                  <>
                    <svg viewBox="0 0 24 24" className="transport-glyph" aria-hidden="true">
                      <rect x="3" y="3" width="18" height="18" fill="currentColor" />
                    </svg>
                    <span>STOP</span>
                  </>
                ) : (
                  <>
                    <svg viewBox="0 0 24 24" className="transport-glyph" aria-hidden="true">
                      <polygon points="4,2 22,12 4,22" fill="currentColor" />
                    </svg>
                    <span>START</span>
                  </>
                )}
              </span>
            </button>
          </div>

          {/* SWISS CATALOG METER PICKER OVERLAY (always mounted for silky open/close) */}
          <div
            className={`meter-sheet ${meterSheetOpen ? 'is-open' : ''}`}
            role="dialog"
            aria-label="Select time signature"
            aria-hidden={!meterSheetOpen}
          >
            <div className="meter-sheet-header">
              <span>02 / TIME SIGNATURE CATALOG</span>
              <button
                type="button"
                className="meter-sheet-close"
                tabIndex={meterSheetOpen ? 0 : -1}
                onClick={() => setMeterSheetOpen(false)}
              >
                ESC ×
              </button>
            </div>
            <div className="meter-sheet-grid">
              {TIME_SIGNATURES.map((ts, idx) => (
                <button
                  key={ts.id}
                  type="button"
                  tabIndex={meterSheetOpen ? 0 : -1}
                  className={`meter-sheet-item ${idx === meterIndex ? 'is-selected' : ''}`}
                  onClick={() => {
                    applyMeterIndex(idx)
                    setMeterSheetOpen(false)
                  }}
                >
                  <span className="meter-sheet-label">{ts.label}</span>
                  <span className="meter-sheet-beats">{ts.beats}B</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: BEAT SEQUENCE MATRIX + SMOOTH COLLAPSIBLE SUBDIVISION PALETTE */}
        <section
          className={`col-right ${isEditing ? 'is-editing' : ''}`}
          aria-label="Beat Sequence and Subdivisions"
        >
          {/* 03 / BEAT SEQUENCE */}
          <div className={`cell cell-beats ${!isEditing ? 'cell-beats--full' : ''}`}>
            <div className="cell-kicker cell-kicker--padded">
              <span>03 / BEAT SEQUENCE</span>
              <div className="beats-kicker-right">
                {!isEditing && <span className="kicker-edit-hint">CLICK BEAT TO EDIT</span>}
                <span className="kicker-mono">
                  {isPlaying && activeBeat >= 0 ? padTwo(activeBeat + 1) : '--'} /{' '}
                  {padTwo(currentMeter.beats)}
                </span>
              </div>
            </div>

            <div className="beats-grid-clip">
              <div
                className={`beats-grid ${currentMeter.beats > 4 ? 'beats-grid--dense' : ''}`}
                style={
                  {
                    '--desktop-beat-cols': desktopBeatCols,
                    '--mobile-beat-cols': mobileBeatCols,
                  } as React.CSSProperties
                }
              >
                {Array.from({ length: currentMeter.beats }, (_, idx) => {
                  const subId = subdivisions[idx] ?? 'quarter'
                  const isActive = isPlaying && activeBeat === idx
                  const isSelected = selectedBeat === idx
                  const isAccentBeat = idx === 0 && accentEnabled

                  return (
                    <button
                      key={idx}
                      type="button"
                      className={[
                        'beat-tile',
                        isSelected ? 'is-selected' : '',
                        isActive ? (activeHasSound ? 'is-playing' : 'is-playing-rest') : '',
                        isAccentBeat ? 'is-accent' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      aria-pressed={isSelected}
                      aria-label={`Beat ${padTwo(idx + 1)}, ${SUBDIVISION_MAP[subId].name}. Click to ${isSelected ? 'close' : 'open'} subdivision editor.`}
                      onClick={() => handleToggleBeatEdit(idx)}
                    >
                      <div className="beat-tile-top">
                        <span className="beat-tile-num">{padTwo(idx + 1)}</span>
                        <div className="beat-tile-badges">
                          {isAccentBeat && <span className="beat-badge beat-badge--acc">ACC</span>}
                          {isSelected && <span className="beat-badge beat-badge--edit">EDIT</span>}
                        </div>
                      </div>

                      <div className="beat-tile-icon-wrap">
                        <RhythmIcon type={subId} className="beat-tile-icon" />
                      </div>

                      <BeatTimelineDots
                        subdivisionId={subId}
                        isActiveBeat={isActive}
                        activeSubIndex={activeSub}
                      />
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* 04 / SUBDIVISION PALETTE (Smooth CSS Grid drawer transition) */}
          <div className="sub-drawer-shell" aria-hidden={!isEditing}>
            <div className="cell cell-subdivisions">
              <div className="sub-header">
                <div className="sub-header-left">
                  <span className="sub-kicker">04 / SUBDIVISION</span>
                  <span className="sub-active-pill">
                    BEAT {padTwo(displayEditBeat + 1)}
                    <span className="sub-active-detail">
                      {' '}
                      · {displayPattern.name.toUpperCase()}
                    </span>
                  </span>
                </div>
                <div className="sub-header-actions">
                  <button
                    type="button"
                    tabIndex={isEditing ? 0 : -1}
                    className="sub-apply-all-btn"
                    onClick={handleApplyToAll}
                    title="Apply current subdivision to all beats"
                  >
                    APPLY ALL
                  </button>
                  <button
                    type="button"
                    tabIndex={isEditing ? 0 : -1}
                    className="sub-close-btn"
                    onClick={() => setSelectedBeat(null)}
                    aria-label="Exit beat editing mode"
                    title="Exit edit mode (Esc)"
                  >
                    DONE ×
                  </button>
                </div>
              </div>

              <div className="sub-grid-clip">
                <div className="sub-grid">
                  {SUBDIVISION_PATTERNS.map((pattern) => {
                    const isSelected = displayPatternId === pattern.id
                    return (
                      <button
                        key={pattern.id}
                        type="button"
                        tabIndex={isEditing ? 0 : -1}
                        className={`sub-tile ${isSelected ? 'is-selected' : ''}`}
                        aria-label={pattern.name}
                        aria-pressed={isSelected}
                        title={pattern.name}
                        onClick={() => handleSelectSubdivision(pattern.id)}
                      >
                        <RhythmIcon type={pattern.id} className="sub-tile-icon" />
                        <span className="sub-tile-label">{pattern.shortLabel}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* MOBILE STICKY BOTTOM TRANSPORT BAR */}
      <footer className="mobile-transport-bar">
        <button
          type="button"
          className={`mobile-transport-btn ${isPlaying ? 'is-playing' : 'is-stopped'}`}
          onClick={handleTogglePlay}
          aria-pressed={isPlaying}
        >
          {isPlaying ? (
            <>
              <svg viewBox="0 0 24 24" className="mobile-transport-glyph" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" fill="currentColor" />
              </svg>
              <span>STOP METRONOME</span>
            </>
          ) : (
            <>
              <svg viewBox="0 0 24 24" className="mobile-transport-glyph" aria-hidden="true">
                <polygon points="4,2 22,12 4,22" fill="currentColor" />
              </svg>
              <span>START METRONOME</span>
            </>
          )}
        </button>
      </footer>
    </main>
  )
}

export default App
