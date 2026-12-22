import React, { useRef, useCallback } from 'react'
import { MAX_BPM, MIN_BPM } from '../types/metronome'

interface TempoScrubberProps {
  bpm: number
  onBpmChange: (bpm: number) => void
}

const SCALE_LABELS = [30, 60, 90, 120, 150, 180, 210, 240]

function clampBpm(val: number): number {
  return Math.max(MIN_BPM, Math.min(MAX_BPM, Math.round(val)))
}

export const TempoScrubber: React.FC<TempoScrubberProps> = ({ bpm, onBpmChange }) => {
  const trackRef = useRef<HTMLDivElement | null>(null)
  const draggingRef = useRef<boolean>(false)

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const el = trackRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
      const next = clampBpm(MIN_BPM + ratio * (MAX_BPM - MIN_BPM))
      onBpmChange(next)
    },
    [onBpmChange],
  )

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault()
    draggingRef.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    updateFromClientX(e.clientX)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return
    updateFromClientX(e.clientX)
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return
    draggingRef.current = false
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
  }

  const handleWheel: React.WheelEventHandler<HTMLDivElement> = (e) => {
    e.preventDefault()
    const step = e.shiftKey ? 5 : 1
    const delta = e.deltaY < 0 ? step : -step
    onBpmChange(clampBpm(bpm + delta))
  }

  const handleKeyDown: React.KeyboardEventHandler<HTMLDivElement> = (e) => {
    const step = e.shiftKey ? 5 : 1
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault()
      onBpmChange(clampBpm(bpm + step))
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault()
      onBpmChange(clampBpm(bpm - step))
    } else if (e.key === 'Home') {
      e.preventDefault()
      onBpmChange(MIN_BPM)
    } else if (e.key === 'End') {
      e.preventDefault()
      onBpmChange(MAX_BPM)
    }
  }

  const percent = ((bpm - MIN_BPM) / (MAX_BPM - MIN_BPM)) * 100

  // 29 geometric ruler ticks spanning 30..240 BPM
  const ticks = Array.from({ length: 29 }, (_, idx) => {
    const isMajor = idx % 4 === 0
    return { idx, isMajor }
  })

  return (
    <div className="scrubber-wrap">
      <div
        ref={trackRef}
        className="scrubber-track"
        role="slider"
        tabIndex={0}
        aria-label="Tempo BPM slider"
        aria-valuemin={MIN_BPM}
        aria-valuemax={MAX_BPM}
        aria-valuenow={bpm}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        onKeyDown={handleKeyDown}
        onDoubleClick={() => onBpmChange(120)}
      >
        {/* Solid Swiss Vermilion progress bar */}
        <div className="scrubber-fill" style={{ width: `${percent}%` }} />

        {/* Architectural Swiss ruler ticks */}
        <div className="scrubber-ticks" aria-hidden="true">
          {ticks.map((t) => (
            <span
              key={t.idx}
              className={t.isMajor ? 'scrubber-tick scrubber-tick--major' : 'scrubber-tick'}
            />
          ))}
        </div>

        {/* Razor-sharp current tempo marker */}
        <div className="scrubber-cursor" style={{ left: `${percent}%` }} aria-hidden="true" />
      </div>

      <div className="scrubber-scale" aria-hidden="true">
        {SCALE_LABELS.map((n) => (
          <span key={n} className={Math.abs(bpm - n) <= 6 ? 'is-near' : ''}>
            {n}
          </span>
        ))}
      </div>
    </div>
  )
}
