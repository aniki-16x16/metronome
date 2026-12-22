import React from 'react'
import type { SubdivisionId } from '../types/metronome'

interface RhythmIconProps {
  type: SubdivisionId
  className?: string
}

/**
 * Crisp musical notation notehead tilted at -22deg for authentic engraving proportions.
 */
function NoteHead({ cx, cy, rx = 5.4, ry = 4.0 }: { cx: number; cy: number; rx?: number; ry?: number }) {
  return (
    <ellipse
      cx={cx}
      cy={cy}
      rx={rx}
      ry={ry}
      transform={`rotate(-22 ${cx} ${cy})`}
      fill="currentColor"
    />
  )
}

function Dot({ cx, cy, r = 2.0 }: { cx: number; cy: number; r?: number }) {
  return <circle cx={cx} cy={cy} r={r} fill="currentColor" />
}

/**
 * Standard musical quarter rest path centered around (x, y)
 */
function QuarterRest({ x = 44, y = 28, scale = 1 }: { x?: number; y?: number; scale?: number }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <path
        d="M -3.5 -16 L 3.8 -7.8 C 0.2 -4.6 -2.4 -2.2 -2.6 0.2 C -2.8 2.6 0.6 5.2 4.2 8.2 C 1.2 7.4 -1.4 8.2 -2.2 10.2 C -3.0 12.2 -1.2 14.8 1.6 16.4 L 0.2 17.8 C -4.6 15.2 -6.8 11.4 -5.4 7.8 C -4.4 5.2 -1.6 4.4 0.8 5.2 L -5.4 -1.4 C -1.4 -5.0 0.8 -7.6 0.4 -10.2 C 0.0 -12.4 -2.0 -14.2 -4.6 -15.0 Z"
        fill="currentColor"
      />
    </g>
  )
}

/**
 * Standard musical eighth rest centered around (x, y)
 */
function EighthRest({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <circle cx="-3.6" cy="-5.2" r="2.7" fill="currentColor" />
      <path
        d="M -2.2 -3.4 C 0.4 -2.2 3.2 -3.4 4.8 -6.6 L 6.4 -6.0 L 0.2 12.2 L -2.4 12.2 L 2.8 -2.2 C 0.8 -0.8 -1.8 -0.6 -3.8 -2.2 Z"
        fill="currentColor"
      />
    </g>
  )
}

/**
 * Tuplet bracket (— 3 —) above a group of notes
 */
function TripletBracket({ x1, x2, y }: { x1: number; x2: number; y: number }) {
  const mid = (x1 + x2) / 2
  return (
    <g>
      <path
        d={`M ${x1} ${y + 4.5} L ${x1} ${y} L ${mid - 8} ${y}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={`M ${mid + 8} ${y} L ${x2} ${y} L ${x2} ${y + 4.5}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x={mid}
        y={y + 4.5}
        textAnchor="middle"
        fill="currentColor"
        fontSize="13"
        fontWeight="800"
        fontStyle="italic"
        fontFamily="'Barlow Condensed', 'Arial Narrow', sans-serif"
      >
        3
      </text>
    </g>
  )
}

export const RhythmIcon: React.FC<RhythmIconProps> = ({ type, className }) => {
  return (
    <svg
      viewBox="0 0 88 58"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {type === 'quarter' && (
        <g>
          <NoteHead cx={42} cy={44} rx={6.4} ry={4.7} />
          <rect x={46.6} y={10} width={2.8} height={33.5} rx={1} fill="currentColor" />
        </g>
      )}

      {type === 'eighths' && (
        <g>
          <NoteHead cx={28} cy={44} rx={5.8} ry={4.3} />
          <NoteHead cx={56} cy={44} rx={5.8} ry={4.3} />
          <rect x={32.2} y={13} width={2.6} height={30.5} fill="currentColor" />
          <rect x={60.2} y={13} width={2.6} height={30.5} fill="currentColor" />
          <rect x={32.2} y={12} width={30.6} height={5.2} rx={0.8} fill="currentColor" />
        </g>
      )}

      {type === 'sixteenths' && (
        <g>
          {[16, 33, 50, 67].map((cx) => (
            <g key={cx}>
              <NoteHead cx={cx} cy={45} rx={5.1} ry={3.8} />
              <rect x={cx + 3.7} y={13} width={2.3} height={31.5} fill="currentColor" />
            </g>
          ))}
          <rect x={19.7} y={12} width={53.3} height={4.4} rx={0.6} fill="currentColor" />
          <rect x={19.7} y={19.2} width={53.3} height={4.4} rx={0.6} fill="currentColor" />
        </g>
      )}

      {type === 'triplet' && (
        <g>
          <TripletBracket x1={18} x2={72} y={7.5} />
          {[22, 43, 64].map((cx) => (
            <g key={cx}>
              <NoteHead cx={cx} cy={46} rx={5.4} ry={4.0} />
              <rect x={cx + 3.9} y={19} width={2.4} height={26.5} fill="currentColor" />
            </g>
          ))}
          <rect x={25.9} y={18} width={44.4} height={4.6} rx={0.6} fill="currentColor" />
        </g>
      )}

      {type === 'dotted-eighth-sixteenth' && (
        <g>
          {/* Dotted 8th + 16th */}
          <NoteHead cx={24} cy={44} rx={5.6} ry={4.2} />
          <Dot cx={34.5} cy={44} r={2.3} />
          <NoteHead cx={59} cy={44} rx={5.6} ry={4.2} />
          <rect x={28.0} y={13} width={2.5} height={30.5} fill="currentColor" />
          <rect x={63.0} y={13} width={2.5} height={30.5} fill="currentColor" />
          {/* Primary beam */}
          <rect x={28.0} y={12} width={37.5} height={4.6} rx={0.6} fill="currentColor" />
          {/* Partial 16th beam on right note */}
          <rect x={51.5} y={19.4} width={14.0} height={4.4} rx={0.6} fill="currentColor" />
        </g>
      )}

      {type === 'eighth-two-sixteenths' && (
        <g>
          {/* 8th + two 16ths */}
          <NoteHead cx={19} cy={45} rx={5.2} ry={3.9} />
          <NoteHead cx={47} cy={45} rx={5.2} ry={3.9} />
          <NoteHead cx={65} cy={45} rx={5.2} ry={3.9} />
          <rect x={22.8} y={13} width={2.4} height={31.5} fill="currentColor" />
          <rect x={50.8} y={13} width={2.4} height={31.5} fill="currentColor" />
          <rect x={68.8} y={13} width={2.4} height={31.5} fill="currentColor" />
          {/* Primary beam across all 3 */}
          <rect x={22.8} y={12} width={48.4} height={4.5} rx={0.6} fill="currentColor" />
          {/* Secondary 16th beam across last 2 */}
          <rect x={50.8} y={19.3} width={20.4} height={4.3} rx={0.6} fill="currentColor" />
        </g>
      )}

      {type === 'rest' && <QuarterRest x={44} y={29} scale={1.15} />}

      {type === 'two-sixteenths-eighth' && (
        <g>
          {/* Two 16ths + 8th */}
          <NoteHead cx={19} cy={45} rx={5.2} ry={3.9} />
          <NoteHead cx={37} cy={45} rx={5.2} ry={3.9} />
          <NoteHead cx={65} cy={45} rx={5.2} ry={3.9} />
          <rect x={22.8} y={13} width={2.4} height={31.5} fill="currentColor" />
          <rect x={40.8} y={13} width={2.4} height={31.5} fill="currentColor" />
          <rect x={68.8} y={13} width={2.4} height={31.5} fill="currentColor" />
          {/* Primary beam across all 3 */}
          <rect x={22.8} y={12} width={48.4} height={4.5} rx={0.6} fill="currentColor" />
          {/* Secondary 16th beam across first 2 */}
          <rect x={22.8} y={19.3} width={20.4} height={4.3} rx={0.6} fill="currentColor" />
        </g>
      )}

      {type === 'offbeat-eighth' && (
        <g>
          {/* 8th rest + flagged 8th note */}
          <EighthRest x={28} y={33} scale={1.18} />
          <NoteHead cx={54} cy={44} rx={5.8} ry={4.3} />
          <rect x={58.2} y={12} width={2.6} height={31.5} fill="currentColor" />
          {/* Crisp eighth flag */}
          <path
            d="M 60.5 12.2 C 66.5 15.8 70.8 21.8 68.4 30.0 C 67.8 25.0 65.4 20.6 60.5 18.2 Z"
            fill="currentColor"
          />
        </g>
      )}

      {type === 'sixteenth-dotted-eighth' && (
        <g>
          {/* 16th + Dotted 8th (Scotch snap) */}
          <NoteHead cx={24} cy={44} rx={5.6} ry={4.2} />
          <NoteHead cx={54} cy={44} rx={5.6} ry={4.2} />
          <Dot cx={64.6} cy={44} r={2.3} />
          <rect x={28.0} y={13} width={2.5} height={30.5} fill="currentColor" />
          <rect x={58.0} y={13} width={2.5} height={30.5} fill="currentColor" />
          {/* Primary beam */}
          <rect x={28.0} y={12} width={32.5} height={4.6} rx={0.6} fill="currentColor" />
          {/* Partial 16th beam on left note */}
          <rect x={28.0} y={19.4} width={13.5} height={4.4} rx={0.6} fill="currentColor" />
        </g>
      )}

      {type === 'syncopated-sixteenths' && (
        <g>
          {/* 16th + 8th + 16th (visually shown with tied middle pair like reference) */}
          {[16, 33, 50, 67].map((cx) => (
            <g key={cx}>
              <NoteHead cx={cx} cy={42} rx={4.8} ry={3.6} />
              <rect x={cx + 3.4} y={11} width={2.2} height={30.5} fill="currentColor" />
            </g>
          ))}
          <rect x={19.4} y={10} width={53.2} height={4.2} rx={0.6} fill="currentColor" />
          <rect x={19.4} y={16.8} width={53.2} height={4.2} rx={0.6} fill="currentColor" />
          {/* Tie curve connecting the 2nd and 3rd sixteenths */}
          <path
            d="M 33 48.2 Q 41.5 55.2 50 48.2"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>
      )}

      {type === 'swing-triplet' && (
        <g>
          {/* Swing Triplet: Quarter + Eighth under triplet bracket (1 _ let) */}
          <TripletBracket x1={18} x2={72} y={7.5} />
          <NoteHead cx={24} cy={45} rx={5.5} ry={4.1} />
          <rect x={28.0} y={17} width={2.5} height={27.5} fill="currentColor" />
          {/* Middle eighth rest */}
          <EighthRest x={44} y={35} scale={0.88} />
          {/* Third triplet eighth */}
          <NoteHead cx={61} cy={45} rx={5.5} ry={4.1} />
          <rect x={65.0} y={17} width={2.5} height={27.5} fill="currentColor" />
          <path
            d="M 67.2 17.2 C 72.2 20.4 75.2 25.2 73.2 32.0 C 72.6 27.6 70.8 24.0 67.2 22.0 Z"
            fill="currentColor"
          />
        </g>
      )}
    </svg>
  )
}
