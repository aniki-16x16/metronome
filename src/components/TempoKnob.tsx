import React, { useRef, useCallback } from 'react'
import {
  DIAL_MAX_BPM,
  DIAL_MIN_BPM,
  MAX_BPM,
  MIN_BPM,
} from '../types/metronome'

interface TempoKnobProps {
  bpm: number
  onBpmChange: (bpm: number) => void
}

const MAJOR_MARKS = [40, 60, 80, 100, 120, 140, 160, 180, 200]
const START_ANGLE = -135
const END_ANGLE = 135

/**
 * Maps BPM onto dial rotation angle in degrees.
 * 40..200 maps linearly to -135°..+135°. Values outside 40..200 gently extend up to ±152°.
 */
function bpmToAngle(bpm: number): number {
  if (bpm <= DIAL_MIN_BPM) {
    const t = (bpm - MIN_BPM) / (DIAL_MIN_BPM - MIN_BPM)
    return START_ANGLE - (1 - t) * 16
  }
  if (bpm >= DIAL_MAX_BPM) {
    const t = (bpm - DIAL_MAX_BPM) / (MAX_BPM - DIAL_MAX_BPM)
    return END_ANGLE + t * 17
  }
  const ratio = (bpm - DIAL_MIN_BPM) / (DIAL_MAX_BPM - DIAL_MIN_BPM)
  return START_ANGLE + ratio * (END_ANGLE - START_ANGLE)
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  }
}

/**
 * Generates a scalloped/knurled perimeter path with `teeth` tactile ridges.
 */
function createKnurledPath(cx: number, cy: number, rOuter: number, rInner: number, teeth = 24): string {
  const points: string[] = []
  const steps = teeth * 2
  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * 360
    const r = i % 2 === 0 ? rOuter : rInner
    const pt = polarToCartesian(cx, cy, r, angle)
    points.push(`${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`)
  }
  points.push('Z')
  return points.join(' ')
}

const KNURLED_PATH = createKnurledPath(90, 90, 48.5, 45.2, 24)

export const TempoKnob: React.FC<TempoKnobProps> = ({ bpm, onBpmChange }) => {
  const dragState = useRef<{
    pointerId: number
    startY: number
    startX: number
    startBpm: number
  } | null>(null)

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      dragState.current = {
        pointerId: e.pointerId,
        startY: e.clientY,
        startX: e.clientX,
        startBpm: bpm,
      }
    },
    [bpm],
  )

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const state = dragState.current
      if (!state || state.pointerId !== e.pointerId) return

      // Vertical drag up or horizontal drag right increases BPM
      const dy = state.startY - e.clientY
      const dx = e.clientX - state.startX
      const effectiveDelta = dy + dx * 0.45
      const sensitivity = e.shiftKey ? 0.25 : 0.75
      const nextBpm = Math.round(
        Math.max(MIN_BPM, Math.min(MAX_BPM, state.startBpm + effectiveDelta * sensitivity)),
      )
      if (nextBpm !== bpm) {
        onBpmChange(nextBpm)
      }
    },
    [bpm, onBpmChange],
  )

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (dragState.current && dragState.current.pointerId === e.pointerId) {
      dragState.current = null
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId)
      }
    }
  }, [])

  const handleWheel: React.WheelEventHandler<HTMLDivElement> = (e) => {
    e.preventDefault()
    const step = e.shiftKey ? 5 : 1
    const delta = e.deltaY < 0 ? step : -step
    const next = Math.max(MIN_BPM, Math.min(MAX_BPM, bpm + delta))
    if (next !== bpm) onBpmChange(next)
  }

  const handleKeyDown: React.KeyboardEventHandler<HTMLDivElement> = (e) => {
    const step = e.shiftKey ? 5 : 1
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault()
      onBpmChange(Math.min(MAX_BPM, bpm + step))
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault()
      onBpmChange(Math.max(MIN_BPM, bpm - step))
    } else if (e.key === 'Home') {
      e.preventDefault()
      onBpmChange(MIN_BPM)
    } else if (e.key === 'End') {
      e.preventDefault()
      onBpmChange(MAX_BPM)
    }
  }

  const angle = bpmToAngle(bpm)

  // Generate ticks every 5 BPM between 40 and 200 (33 ticks total)
  const ticks: { val: number; isMajor: boolean; angleDeg: number }[] = []
  for (let v = DIAL_MIN_BPM; v <= DIAL_MAX_BPM; v += 5) {
    ticks.push({
      val: v,
      isMajor: v % 20 === 0,
      angleDeg: bpmToAngle(v),
    })
  }

  return (
    <div
      className="tempo-knob"
      role="slider"
      tabIndex={0}
      aria-label="Tempo BPM knob"
      aria-valuemin={MIN_BPM}
      aria-valuemax={MAX_BPM}
      aria-valuenow={bpm}
      title="Drag up/down or scroll to adjust tempo (double-click to reset to 120)"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
      onKeyDown={handleKeyDown}
      onDoubleClick={() => onBpmChange(120)}
    >
      <svg viewBox="0 0 180 174" className="tempo-knob-svg">
        <defs>
          {/* Ambient cast shadow under the physical knob */}
          <filter id="knob-cast-shadow" x="-35%" y="-35%" width="170%" height="170%">
            <feDropShadow dx="0" dy="7" stdDeviation="5.5" floodColor="#15100b" floodOpacity="0.52" />
          </filter>

          {/* Matte charcoal-black sculpted cap gradient */}
          <linearGradient id="knob-outer-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#353230" />
            <stop offset="45%" stopColor="#201e1d" />
            <stop offset="100%" stopColor="#121110" />
          </linearGradient>

          <radialGradient id="knob-top-face" cx="46%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#3a3734" />
            <stop offset="55%" stopColor="#23211f" />
            <stop offset="100%" stopColor="#171615" />
          </radialGradient>

          <linearGradient id="knob-rim-highlight" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(255,248,236,0.22)" />
            <stop offset="50%" stopColor="rgba(255,248,236,0.03)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0.55)" />
          </linearGradient>
        </defs>

        {/* Scale tick marks */}
        {ticks.map((t) => {
          const p1 = polarToCartesian(90, 90, t.isMajor ? 53.5 : 55.0, t.angleDeg)
          const p2 = polarToCartesian(90, 90, t.isMajor ? 61.5 : 59.5, t.angleDeg)
          return (
            <line
              key={t.val}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke="#1b1815"
              strokeWidth={t.isMajor ? 2.2 : 1.4}
              strokeLinecap="round"
            />
          )
        })}

        {/* Printed BPM scale numbers */}
        {MAJOR_MARKS.map((val) => {
          const a = bpmToAngle(val)
          // Slightly tweak label radius so side/top labels sit cleanly like reference
          const radius = val === 120 ? 74 : val === 40 || val === 200 ? 74 : 75.5
          const pos = polarToCartesian(90, 90, radius, a)
          return (
            <text
              key={val}
              x={pos.x}
              y={pos.y + 4.5}
              textAnchor="middle"
              className="knob-scale-label"
            >
              {val}
            </text>
          )
        })}

        {/* Bottom center alignment dot */}
        <circle cx="90" cy="156" r="2.7" fill="#1b1815" />

        {/* Subtle recessed socket shadow ring */}
        <circle cx="90" cy="90" r="50.5" fill="rgba(28, 22, 16, 0.14)" />

        {/* Rotating physical knob assembly */}
        <g filter="url(#knob-cast-shadow)">
          <g transform={`rotate(${angle} 90 90)`}>
            {/* Knurled dark grip skirt */}
            <path d={KNURLED_PATH} fill="url(#knob-outer-grad)" stroke="#0f0e0d" strokeWidth="1" />

            {/* Chamfered beveled ring */}
            <circle cx="90" cy="90" r="41.5" fill="url(#knob-rim-highlight)" />

            {/* Top face cap */}
            <circle
              cx="90"
              cy="90"
              r="39.5"
              fill="url(#knob-top-face)"
              stroke="rgba(255, 248, 236, 0.1)"
              strokeWidth="1"
            />

            {/* Subtle concentric machined groove */}
            <circle
              cx="90"
              cy="90"
              r="32"
              fill="none"
              stroke="rgba(0, 0, 0, 0.25)"
              strokeWidth="0.9"
            />

            {/* High-contrast white/cream pointer notch */}
            <rect
              x="87.8"
              y="50.5"
              width="4.4"
              height="22.5"
              rx="2.1"
              fill="#ece4d5"
              stroke="rgba(0,0,0,0.35)"
              strokeWidth="0.6"
            />
          </g>
        </g>
      </svg>
    </div>
  )
}
