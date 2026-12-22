import React, { useState, useRef, useEffect } from 'react'
import { MAX_BPM, MIN_BPM } from '../types/metronome'

interface SevenSegmentDisplayProps {
  bpm: number
  onBpmChange: (bpm: number) => void
}

/**
 * Segment bitmask for digits 0-9:
 *   -a-
 *  |   |
 *  f   b
 *   -g-
 *  |   |
 *  e   c
 *   -d-
 */
const DIGIT_SEGMENTS: Record<string, readonly boolean[]> = {
  '0': [true, true, true, true, true, true, false],
  '1': [false, true, true, false, false, false, false],
  '2': [true, true, false, true, true, false, true],
  '3': [true, true, true, true, false, false, true],
  '4': [false, true, true, false, false, true, true],
  '5': [true, false, true, true, false, true, true],
  '6': [true, false, true, true, true, true, true],
  '7': [true, true, true, false, false, false, false],
  '8': [true, true, true, true, true, true, true],
  '9': [true, true, true, true, false, true, true],
  ' ': [false, false, false, false, false, false, false],
}

// Chamfered polygon coordinates for each segment in a 36x60 digit box
const SEGMENT_POLYGONS = [
  '6,4 10,0 26,0 30,4 26,8 10,8', // a (top)
  '31,5 35,9 35,25 31,29 27,25 27,9', // b (top-right)
  '31,31 35,35 35,51 31,55 27,51 27,35', // c (bottom-right)
  '6,56 10,52 26,52 30,56 26,60 10,60', // d (bottom)
  '5,31 9,35 9,51 5,55 1,51 1,35', // e (bottom-left)
  '5,5 9,9 9,25 5,29 1,25 1,9', // f (top-left)
  '6,30 10,26 26,26 30,30 26,34 10,34', // g (middle)
]

function Digit({ char, offsetX }: { char: string; offsetX: number }) {
  const active = DIGIT_SEGMENTS[char] ?? DIGIT_SEGMENTS[' ']
  return (
    <g transform={`translate(${offsetX}, 8) skewX(-6)`}>
      {SEGMENT_POLYGONS.map((points, idx) => (
        <polygon
          key={idx}
          points={points}
          className={active[idx] ? 'led-seg led-seg--on' : 'led-seg led-seg--off'}
        />
      ))}
    </g>
  )
}

export const SevenSegmentDisplay: React.FC<SevenSegmentDisplayProps> = ({
  bpm,
  onBpmChange,
}) => {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(String(bpm))
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [editing])

  const commitDraft = () => {
    const parsed = Number.parseInt(draft, 10)
    if (!Number.isNaN(parsed)) {
      const clamped = Math.max(MIN_BPM, Math.min(MAX_BPM, parsed))
      onBpmChange(clamped)
    }
    setEditing(false)
  }

  const padded = String(Math.round(bpm)).padStart(3, ' ')

  const handleWheel: React.WheelEventHandler<HTMLDivElement> = (e) => {
    e.preventDefault()
    const delta = e.deltaY < 0 ? 1 : -1
    const next = Math.max(MIN_BPM, Math.min(MAX_BPM, bpm + delta))
    if (next !== bpm) onBpmChange(next)
  }

  return (
    <div
      className="led-bezel"
      onWheel={handleWheel}
      onClick={() => {
        if (!editing) {
          setDraft(String(bpm))
          setEditing(true)
        }
      }}
      title="Click to type BPM or scroll to adjust"
      role="group"
      aria-label={`Tempo ${bpm} BPM`}
    >
      <div className="led-glass-glare" aria-hidden="true" />
      {editing ? (
        <div className="led-edit-wrap">
          <input
            ref={inputRef}
            type="number"
            inputMode="numeric"
            min={MIN_BPM}
            max={MAX_BPM}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitDraft}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitDraft()
              if (e.key === 'Escape') setEditing(false)
            }}
            className="led-edit-input"
            aria-label="Enter BPM"
          />
          <span className="led-edit-unit">BPM</span>
        </div>
      ) : (
        <svg viewBox="0 0 184 76" className="led-svg" aria-hidden="true">
          <defs>
            <filter id="led-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="2.6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <Digit char={padded[0]} offsetX={16} />
          <Digit char={padded[1]} offsetX={58} />
          <Digit char={padded[2]} offsetX={100} />
          <text
            x="140"
            y="66"
            className="led-bpm-label"
            fontFamily="'Barlow Condensed', 'Arial Narrow', sans-serif"
            fontWeight="700"
            fontSize="20"
            letterSpacing="0.5"
          >
            BPM
          </text>
        </svg>
      )}
    </div>
  )
}
