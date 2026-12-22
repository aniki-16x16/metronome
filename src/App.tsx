import React, { useState, useEffect, useRef, useCallback } from 'react'
import { MetronomeEngine } from './audio/metronomeEngine'
import {
  MAX_BPM,
  MIN_BPM,
  SUBDIVISION_MAP,
  SUBDIVISION_PATTERNS,
  TIME_SIGNATURES,
  type SubdivisionId,
} from './types/metronome'
import { SevenSegmentDisplay } from './components/SevenSegmentDisplay'
import { TempoKnob } from './components/TempoKnob'
import { RhythmIcon } from './components/RhythmIcon'
import {
  CornerScrew,
  FooterStripes,
  HeaderStripes,
  SpeakerGrille,
} from './components/HardwareParts'
import './App.css'

const DEFAULT_METER_INDEX = TIME_SIGNATURES.findIndex((ts) => ts.id === '4/4')
const INITIAL_SUBDIVISIONS: SubdivisionId[] = [
  'quarter',
  'eighths',
  'triplet',
  'sixteenths',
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

  // Beat pad highlighting synchronized to Web Audio clock
  const [activeBeat, setActiveBeat] = useState<number>(-1)
  const [pulseTick, setPulseTick] = useState<number>(0)
  const [activeHasSound, setActiveHasSound] = useState<boolean>(true)

  // Beat subdivision editor state (starts open on beat 03 to showcase rhythm editing)
  const [editingBeat, setEditingBeat] = useState<number | null>(2)
  const [meterPickerOpen, setMeterPickerOpen] = useState<boolean>(false)
  const [tapFlash, setTapFlash] = useState<boolean>(false)

  const currentMeter = TIME_SIGNATURES[meterIndex] ?? TIME_SIGNATURES[DEFAULT_METER_INDEX]

  // Keep engine instance across renders
  const engineRef = useRef<MetronomeEngine | null>(null)
  const tapTimesRef = useRef<number[]>([])
  const repeatTimerRef = useRef<number | null>(null)
  const repeatIntervalRef = useRef<number | null>(null)
  const meterPopoverRef = useRef<HTMLDivElement | null>(null)

  // Initialize Web Audio metronome engine once
  useEffect(() => {
    const engine = new MetronomeEngine(
      {
        bpm: 120,
        beats: TIME_SIGNATURES[DEFAULT_METER_INDEX].beats,
        subdivisions: INITIAL_SUBDIVISIONS,
        accentEnabled: true,
      },
      {
        onVisualBeat: (beatIndex, _subIndex, hasSound) => {
          setActiveBeat(beatIndex)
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

  // Sync live parameter changes into the audio scheduler seamlessly
  useEffect(() => {
    engineRef.current?.updateConfig({
      bpm,
      beats: currentMeter.beats,
      subdivisions,
      accentEnabled,
    })
  }, [bpm, currentMeter.beats, subdivisions, accentEnabled])

  // Close meter picker on outside click
  useEffect(() => {
    if (!meterPickerOpen) return
    const handlePointerDown = (e: PointerEvent) => {
      if (
        meterPopoverRef.current &&
        !meterPopoverRef.current.contains(e.target as Node)
      ) {
        setMeterPickerOpen(false)
      }
    }
    window.addEventListener('pointerdown', handlePointerDown)
    return () => window.removeEventListener('pointerdown', handlePointerDown)
  }, [meterPickerOpen])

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
    setEditingBeat((prev) => {
      if (prev === null) return null
      return prev >= nextMeter.beats ? nextMeter.beats - 1 : prev
    })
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
  }, [])

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      handleStop()
    } else {
      handleStart()
    }
  }, [isPlaying, handleStart, handleStop])

  // Tap Tempo with rolling average over last 6 taps (resets after 2s gap)
  const handleTapTempo = useCallback(() => {
    const now = performance.now()
    const history = tapTimesRef.current

    if (!isPlaying) {
      engineRef.current?.playTapFeedback()
    }

    setTapFlash(true)
    window.setTimeout(() => setTapFlash(false), 110)

    if (history.length > 0 && now - history[history.length - 1] > 2000) {
      tapTimesRef.current = [now]
      return
    }

    history.push(now)
    if (history.length > 6) {
      history.shift()
    }

    if (history.length >= 2) {
      let sumIntervals = 0
      for (let i = 1; i < history.length; i++) {
        sumIntervals += history[i] - history[i - 1]
      }
      const avgMs = sumIntervals / (history.length - 1)
      if (avgMs > 180 && avgMs < 2500) {
        const computedBpm = clampBpm(60000 / avgMs)
        setBpm(computedBpm)
      }
    }
  }, [clampBpm, isPlaying])

  // Press-and-hold auto-repeat for - and + BPM buttons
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
        }, 65)
      }, 340)
    },
    [clampBpm, stopHoldRepeat],
  )

  // Keyboard shortcuts (Space = Start/Stop, Up/Down = BPM, T = Tap, Esc = Close drawers)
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
        if (meterPickerOpen) {
          setMeterPickerOpen(false)
        } else if (editingBeat !== null) {
          setEditingBeat(null)
        }
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault()
        handleTapTempo()
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault()
        setBpm((p) => clampBpm(p + (e.shiftKey ? 5 : 1)))
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault()
        setBpm((p) => clampBpm(p - (e.shiftKey ? 5 : 1)))
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleTogglePlay, handleTapTempo, clampBpm, meterPickerOpen, editingBeat])

  const handleSelectSubdivision = (patternId: SubdivisionId) => {
    if (editingBeat === null) return
    setSubdivisions((prev) => {
      const next = [...prev]
      next[editingBeat] = patternId
      return next
    })
  }

  const handleApplySubdivisionToAll = () => {
    if (editingBeat === null) return
    const currentSub = subdivisions[editingBeat] ?? 'quarter'
    setSubdivisions(Array.from({ length: currentMeter.beats }, () => currentSub))
  }

  const handleBeatPadClick = (index: number) => {
    setEditingBeat((prev) => (prev === index ? null : index))
  }

  // Responsive column count for beat pads based on meter beats
  const desktopPadCols =
    currentMeter.beats <= 4
      ? currentMeter.beats
      : currentMeter.beats <= 6
        ? currentMeter.beats
        : currentMeter.beats <= 8
          ? 4
          : 6

  const mobilePadCols =
    currentMeter.beats <= 4
      ? currentMeter.beats
      : currentMeter.beats === 5
        ? 5
        : currentMeter.beats === 6
          ? 3
          : 4

  const editingPatternId: SubdivisionId | null =
    editingBeat !== null ? (subdivisions[editingBeat] ?? 'quarter') : null

  return (
    <main className="stage">
      <section
        className={`chassis ${editingBeat !== null ? 'chassis--expanded' : 'chassis--compact'}`}
        aria-label="PULSE M-01 Rhythm Metronome"
      >
        {/* Subtle procedural hardware surface grain overlay */}
        <div className="chassis-grain" aria-hidden="true" />

        {/* 4 Corner Phillips-head Screws */}
        <CornerScrew className="screw-tl" />
        <CornerScrew className="screw-tr" />
        <CornerScrew className="screw-bl" />
        <CornerScrew className="screw-br" />

        {/* HEADER BRANDING */}
        <header className="chassis-header">
          <div className="header-brand-row">
            <h1 className="brand-model">PULSE / M-01</h1>
            <div className="brand-subtitle">
              <span>RHYTHM</span>
              <span>METRONOME</span>
            </div>
          </div>
          <HeaderStripes />
        </header>

        {/* TOP CONTROL BAY */}
        <div className="controls-shell">
          {/* Desktop/Tablet unified bay & Mobile dual-row bays handled cleanly via CSS Grid */}
          <div className="panel-bay control-bay">
            {/* TEMPO LED DISPLAY */}
            <div className="ctrl-group ctrl-tempo">
              <span className="panel-label panel-label--tempo">TEMPO</span>
              <SevenSegmentDisplay bpm={bpm} onBpmChange={setBpm} />
            </div>

            <div className="ctrl-divider ctrl-divider--1" aria-hidden="true" />

            {/* ROTARY TEMPO KNOB */}
            <div className="ctrl-group ctrl-knob">
              <TempoKnob bpm={bpm} onBpmChange={setBpm} />
            </div>

            <div className="ctrl-divider ctrl-divider--2" aria-hidden="true" />

            {/* - / + AND TAP BUTTONS */}
            <div className="ctrl-group ctrl-nudge-tap">
              <div className="nudge-row">
                <button
                  type="button"
                  className="hw-key hw-key--beige hw-key--nudge"
                  aria-label="Decrease tempo"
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
                  <span className="nudge-symbol">−</span>
                </button>
                <button
                  type="button"
                  className="hw-key hw-key--beige hw-key--nudge"
                  aria-label="Increase tempo"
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
                  <span className="nudge-symbol">+</span>
                </button>
              </div>
              <button
                type="button"
                className={`hw-key hw-key--beige hw-key--tap ${tapFlash ? 'is-flashing' : ''}`}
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

            <div className="ctrl-divider ctrl-divider--3" aria-hidden="true" />

            {/* METER SELECTOR (Desktop Vertical Rocker + Mobile Compact Keycap + Popover) */}
            <div className="ctrl-group ctrl-meter" ref={meterPopoverRef}>
              <span className="panel-label panel-label--meter">METER</span>

              {/* Desktop / Tablet vertical stacked rocker */}
              <div className="meter-rocker">
                <button
                  type="button"
                  className="hw-key hw-key--beige meter-step-btn meter-step-btn--up"
                  aria-label="Next time signature"
                  onClick={() => applyMeterIndex(meterIndex + 1)}
                >
                  <svg viewBox="0 0 16 10" className="meter-arrow-svg" aria-hidden="true">
                    <polygon points="8,1 15,9 1,9" fill="currentColor" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="meter-display-btn"
                  aria-expanded={meterPickerOpen}
                  aria-label={`Time signature ${currentMeter.label}, click to choose`}
                  onClick={() => setMeterPickerOpen((o) => !o)}
                >
                  <span className="meter-value">{currentMeter.label}</span>
                </button>
                <button
                  type="button"
                  className="hw-key hw-key--beige meter-step-btn meter-step-btn--down"
                  aria-label="Previous time signature"
                  onClick={() => applyMeterIndex(meterIndex - 1)}
                >
                  <svg viewBox="0 0 16 10" className="meter-arrow-svg" aria-hidden="true">
                    <polygon points="1,1 15,1 8,9" fill="currentColor" />
                  </svg>
                </button>
              </div>

              {/* Mobile compact 4 / 4 button (matches reference mobile layout) */}
              <button
                type="button"
                className={`hw-key hw-key--beige meter-mobile-btn ${meterPickerOpen ? 'is-open' : ''}`}
                aria-expanded={meterPickerOpen}
                aria-label={`Time signature ${currentMeter.label}, tap to change`}
                onClick={() => setMeterPickerOpen((o) => !o)}
              >
                {currentMeter.beats} / {currentMeter.noteValue}
              </button>

              {/* Hardware-styled Meter Quick Selector Popover */}
              {meterPickerOpen && (
                <div className="meter-popover" role="dialog" aria-label="Select time signature">
                  <div className="meter-popover-header">
                    <span>TIME SIGNATURE</span>
                    <button
                      type="button"
                      className="tray-close-btn"
                      aria-label="Close time signature selector"
                      onClick={() => setMeterPickerOpen(false)}
                    >
                      ×
                    </button>
                  </div>
                  <div className="meter-popover-grid">
                    {TIME_SIGNATURES.map((ts, idx) => (
                      <button
                        key={ts.id}
                        type="button"
                        className={`hw-key hw-key--beige meter-option-btn ${
                          idx === meterIndex ? 'hw-key--orange-selected' : ''
                        }`}
                        onClick={() => {
                          applyMeterIndex(idx)
                          setMeterPickerOpen(false)
                        }}
                      >
                        {ts.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* MIDDLE BEAT PAD BAY */}
        <div className="panel-bay pads-bay">
          <SpeakerGrille side="left" />

          <div
            className={`beat-pads-grid ${currentMeter.beats > 4 ? 'beat-pads-grid--dense' : ''}`}
            style={
              {
                '--desktop-cols': desktopPadCols,
                '--mobile-cols': mobilePadCols,
              } as React.CSSProperties
            }
          >
            {Array.from({ length: currentMeter.beats }, (_, idx) => {
              const subId = subdivisions[idx] ?? 'quarter'
              const isActive = isPlaying && activeBeat === idx
              const isEditing = editingBeat === idx

              return (
                <div
                  key={idx}
                  className={`beat-pad-wrap ${isEditing ? 'is-editing' : ''}`}
                >
                  <button
                    type="button"
                    className={[
                      'hw-key',
                      'beat-pad',
                      isActive
                        ? activeHasSound
                          ? 'beat-pad--active'
                          : 'beat-pad--active-muted'
                        : 'hw-key--beige',
                      isEditing ? 'beat-pad--editing' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    aria-pressed={isEditing}
                    aria-label={`Beat ${padTwo(idx + 1)}, ${SUBDIVISION_MAP[subId].name}. Click to edit subdivision.`}
                    onClick={() => handleBeatPadClick(idx)}
                  >
                    <span className="beat-pad-index">{padTwo(idx + 1)}</span>
                    {idx === 0 && accentEnabled && (
                      <span
                        className={`beat-accent-dot ${isActive ? 'is-lit' : ''}`}
                        title="Beat 1 Accent Active"
                      />
                    )}
                    <div
                      key={isActive ? `pulse-${pulseTick}` : 'idle'}
                      className={`beat-pad-icon-wrap ${isActive && activeHasSound ? 'is-pulsing' : ''}`}
                    >
                      <RhythmIcon type={subId} className="beat-pad-icon" />
                    </div>
                  </button>

                  {isEditing && <span className="beat-pad-caret" aria-hidden="true" />}
                </div>
              )
            })}
          </div>

          <SpeakerGrille side="right" />
        </div>

        {/* EXPANDABLE EDIT BEAT SUBDIVISION DRAWER */}
        {editingBeat !== null && (
          <div
            className="edit-tray"
            role="region"
            aria-label={`Edit beat ${padTwo(editingBeat + 1)} subdivision`}
          >
            <div className="edit-tray-header">
              <div className="edit-tray-title-group">
                <span className="edit-tray-title">EDIT BEAT {padTwo(editingBeat + 1)}</span>
                {editingPatternId && (
                  <span className="edit-tray-subname">
                    · {SUBDIVISION_MAP[editingPatternId].name.toUpperCase()}
                  </span>
                )}
              </div>
              <div className="edit-tray-actions">
                <button
                  type="button"
                  className="tray-apply-all-btn"
                  title="Apply this rhythm pattern to all beats"
                  onClick={handleApplySubdivisionToAll}
                >
                  ALL BEATS
                </button>
                <button
                  type="button"
                  className="tray-close-btn"
                  aria-label="Close beat editor"
                  onClick={() => setEditingBeat(null)}
                >
                  ×
                </button>
              </div>
            </div>

            <div className="subdivision-grid">
              {SUBDIVISION_PATTERNS.map((pattern) => {
                const isSelected = editingPatternId === pattern.id
                return (
                  <button
                    key={pattern.id}
                    type="button"
                    className={[
                      'hw-key',
                      'sub-btn',
                      isSelected ? 'hw-key--orange-selected' : 'hw-key--beige',
                    ].join(' ')}
                    title={`${pattern.name} (${pattern.shortLabel})`}
                    aria-label={pattern.name}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectSubdivision(pattern.id)}
                  >
                    <RhythmIcon type={pattern.id} className="sub-btn-icon" />
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* BOTTOM TRANSPORT & ACCENT BAR */}
        <footer className="transport-bar">
          <FooterStripes side="left" />

          <div className="transport-controls">
            <button
              type="button"
              className={`hw-key hw-key--start ${isPlaying ? 'is-running' : ''}`}
              onClick={handleStart}
              aria-pressed={isPlaying}
            >
              <svg viewBox="0 0 18 20" className="transport-icon" aria-hidden="true">
                <polygon points="2,1 17,10 2,19" fill="currentColor" />
              </svg>
              <span>START</span>
            </button>

            <button
              type="button"
              className={`hw-key hw-key--stop ${!isPlaying ? 'is-idle' : ''}`}
              onClick={handleStop}
            >
              <svg viewBox="0 0 18 18" className="transport-icon transport-icon--stop" aria-hidden="true">
                <rect x="2" y="2" width="14" height="14" rx="2.5" fill="currentColor" />
              </svg>
              <span>STOP</span>
            </button>

            <div className="transport-divider" aria-hidden="true" />

            <div className="accent-control">
              <span className="panel-label panel-label--accent">ACCENT</span>
              <div className="accent-switch-row">
                <span
                  className={`accent-state-label ${!accentEnabled ? 'is-active' : ''}`}
                  onClick={() => setAccentEnabled(false)}
                >
                  OFF
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={accentEnabled}
                  aria-label="Accent first beat"
                  className={`hw-slide-switch ${accentEnabled ? 'is-on' : 'is-off'}`}
                  onClick={() => setAccentEnabled((v) => !v)}
                >
                  <span className="hw-slide-track">
                    <span className="hw-slide-thumb">
                      <span className="hw-slide-grip" />
                      <span className="hw-slide-grip" />
                      <span className="hw-slide-grip" />
                      <span className="hw-slide-grip" />
                    </span>
                  </span>
                </button>
                <span
                  className={`accent-state-label ${accentEnabled ? 'is-active' : ''}`}
                  onClick={() => setAccentEnabled(true)}
                >
                  ON
                </span>
              </div>
            </div>
          </div>

          <FooterStripes side="right" />
        </footer>
      </section>
    </main>
  )
}

export default App
