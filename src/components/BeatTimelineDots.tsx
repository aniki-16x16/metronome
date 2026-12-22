import React from 'react'
import { SUBDIVISION_MAP, type SubdivisionId } from '../types/metronome'

interface BeatTimelineDotsProps {
  subdivisionId: SubdivisionId
  isActiveBeat: boolean
  activeSubIndex: number
}

/**
 * Geometric Swiss timeline strip showing exact onset positions within a beat.
 * Highlights the exact subdivision marker in real time during playback.
 */
export const BeatTimelineDots: React.FC<BeatTimelineDotsProps> = ({
  subdivisionId,
  isActiveBeat,
  activeSubIndex,
}) => {
  const pattern = SUBDIVISION_MAP[subdivisionId] ?? SUBDIVISION_MAP.quarter
  const offsets = pattern.offsets

  if (offsets.length === 0) {
    return (
      <div className="beat-timeline beat-timeline--rest" aria-hidden="true">
        <span className="beat-timeline-rail" />
        <span className="beat-timeline-rest-label">MUTE</span>
      </div>
    )
  }

  return (
    <div className="beat-timeline" aria-hidden="true">
      <span className="beat-timeline-rail" />
      {offsets.map((off, idx) => {
        // Place dots cleanly along [6%, 90%] of the rail proportional to musical offset
        const leftPct = 6 + off * 84
        const isCurrentSub = isActiveBeat && activeSubIndex === idx
        return (
          <span
            key={idx}
            className={[
              'beat-timeline-dot',
              idx === 0 && off < 0.01 ? 'beat-timeline-dot--main' : '',
              isCurrentSub ? 'beat-timeline-dot--lit' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            style={{ left: `${leftPct}%` }}
          />
        )
      })}
    </div>
  )
}
