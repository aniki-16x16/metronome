import React from 'react'
import type { SubdivisionId } from '../types/metronome'

interface RhythmIconProps {
  type: SubdivisionId
  className?: string
}

/**
 * Bold, chunky musical notehead tuned for high-contrast vintage drum-machine legibility.
 */
function NoteHead({ cx, cy, rx = 6.8, ry = 5.0 }: { cx: number; cy: number; rx?: number; ry?: number }) {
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

function Dot({ cx, cy, r = 2.6 }: { cx: number; cy: number; r?: number }) {
  return <circle cx={cx} cy={cy} r={r} fill="currentColor" />
}

function QuarterRest({ x = 44, y = 29, scale = 1.32 }: { x?: number; y?: number; scale?: number }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <path
        d="M -3.8 -16.5 L 4.4 -7.6 C 0.4 -4.3 -2.5 -1.8 -2.7 0.5 C -2.9 3.0 0.8 5.6 4.8 8.7 C 1.4 7.8 -1.4 8.6 -2.3 10.8 C -3.1 12.9 -1.1 15.5 1.8 17.2 L 0.2 18.8 C -4.9 16.0 -7.2 11.9 -5.7 8.1 C -4.7 5.3 -1.6 4.5 1.0 5.4 L -5.8 -1.4 C -1.5 -5.2 0.9 -7.9 0.4 -10.6 C 0.0 -12.9 -2.2 -14.7 -4.9 -15.5 Z"
        fill="currentColor"
      />
    </g>
  )
}

function EighthRest({ x, y, scale = 1.28 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <circle cx="-3.8" cy="-5.4" r="3.1" fill="currentColor" />
      <path
        d="M -2.2 -3.4 C 0.6 -2.1 3.6 -3.4 5.2 -6.8 L 7.2 -6.0 L 0.4 13.0 L -2.8 13.0 L 2.9 -2.2 C 0.7 -0.7 -2.0 -0.5 -4.1 -2.2 Z"
        fill="currentColor"
      />
    </g>
  )
}

function TripletBracket({ x1, x2, y }: { x1: number; x2: number; y: number }) {
  const mid = (x1 + x2) / 2
  return (
    <g>
      <path
        d={`M ${x1} ${y + 5.2} L ${x1} ${y} L ${mid - 9.5} ${y}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={`M ${mid + 9.5} ${y} L ${x2} ${y} L ${x2} ${y + 5.2}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x={mid}
        y={y + 5.5}
        textAnchor="middle"
        fill="currentColor"
        fontSize="15"
        fontWeight="900"
        fontFamily="'Inter', 'Helvetica Neue', Helvetica, Arial, sans-serif"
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
          <NoteHead cx={41} cy={46} rx={7.8} ry={5.7} />
          <rect x={46.4} y={6} width={3.8} height={39.5} rx={1.1} fill="currentColor" />
        </g>
      )}

      {type === 'eighths' && (
        <g>
          <NoteHead cx={26} cy={46} rx={7.1} ry={5.2} />
          <NoteHead cx={57} cy={46} rx={7.1} ry={5.2} />
          <rect x={30.8} y={10} width={3.5} height={35.5} fill="currentColor" />
          <rect x={61.8} y={10} width={3.5} height={35.5} fill="currentColor" />
          <rect x={30.8} y={9} width={34.5} height={6.6} rx={1.0} fill="currentColor" />
        </g>
      )}

      {type === 'sixteenths' && (
        <g>
          {[14.5, 32.5, 50.5, 68.5].map((cx) => (
            <g key={cx}>
              <NoteHead cx={cx} cy={47} rx={6.0} ry={4.4} />
              <rect x={cx + 4.1} y={10} width={3.0} height={36.2} fill="currentColor" />
            </g>
          ))}
          <rect x={18.6} y={9} width={57.0} height={5.4} rx={0.8} fill="currentColor" />
          <rect x={18.6} y={17.6} width={57.0} height={5.4} rx={0.8} fill="currentColor" />
        </g>
      )}

      {type === 'triplet' && (
        <g>
          <TripletBracket x1={15} x2={75} y={7} />
          {[20, 42.5, 65].map((cx) => (
            <g key={cx}>
              <NoteHead cx={cx} cy={48} rx={6.4} ry={4.7} />
              <rect x={cx + 4.5} y={19} width={3.2} height={28.5} fill="currentColor" />
            </g>
          ))}
          <rect x={24.5} y={18} width={48.2} height={5.8} rx={0.8} fill="currentColor" />
        </g>
      )}

      {type === 'dotted-eighth-sixteenth' && (
        <g>
          <NoteHead cx={22} cy={46} rx={6.8} ry={5.0} />
          <Dot cx={34.5} cy={46} r={2.8} />
          <NoteHead cx={60} cy={46} rx={6.8} ry={5.0} />
          <rect x={26.6} y={10} width={3.4} height={35.5} fill="currentColor" />
          <rect x={64.6} y={10} width={3.4} height={35.5} fill="currentColor" />
          <rect x={26.6} y={9} width={41.4} height={6.0} rx={0.8} fill="currentColor" />
          <rect x={51.5} y={18.2} width={16.5} height={5.6} rx={0.8} fill="currentColor" />
        </g>
      )}

      {type === 'eighth-two-sixteenths' && (
        <g>
          <NoteHead cx={17.5} cy={47} rx={6.2} ry={4.6} />
          <NoteHead cx={47.5} cy={47} rx={6.2} ry={4.6} />
          <NoteHead cx={66.5} cy={47} rx={6.2} ry={4.6} />
          <rect x={21.8} y={10} width={3.1} height={36.2} fill="currentColor" />
          <rect x={51.8} y={10} width={3.1} height={36.2} fill="currentColor" />
          <rect x={70.8} y={10} width={3.1} height={36.2} fill="currentColor" />
          <rect x={21.8} y={9} width={52.1} height={5.6} rx={0.8} fill="currentColor" />
          <rect x={51.8} y={17.8} width={22.1} height={5.4} rx={0.8} fill="currentColor" />
        </g>
      )}

      {type === 'rest' && <QuarterRest x={44} y={29} scale={1.32} />}

      {type === 'two-sixteenths-eighth' && (
        <g>
          <NoteHead cx={17.5} cy={47} rx={6.2} ry={4.6} />
          <NoteHead cx={36.5} cy={47} rx={6.2} ry={4.6} />
          <NoteHead cx={66.5} cy={47} rx={6.2} ry={4.6} />
          <rect x={21.8} y={10} width={3.1} height={36.2} fill="currentColor" />
          <rect x={40.8} y={10} width={3.1} height={36.2} fill="currentColor" />
          <rect x={70.8} y={10} width={3.1} height={36.2} fill="currentColor" />
          <rect x={21.8} y={9} width={52.1} height={5.6} rx={0.8} fill="currentColor" />
          <rect x={21.8} y={17.8} width={22.1} height={5.4} rx={0.8} fill="currentColor" />
        </g>
      )}

      {type === 'offbeat-eighth' && (
        <g>
          <EighthRest x={27} y={33} scale={1.32} />
          <NoteHead cx={54} cy={46} rx={7.0} ry={5.1} />
          <rect x={58.8} y={9} width={3.5} height={36.5} fill="currentColor" />
          <path
            d="M 62.0 9.4 C 69.2 13.6 74.2 20.6 71.4 30.2 C 70.6 24.4 67.8 19.2 62.0 16.4 Z"
            fill="currentColor"
          />
        </g>
      )}

      {type === 'sixteenth-dotted-eighth' && (
        <g>
          <NoteHead cx={22} cy={46} rx={6.8} ry={5.0} />
          <NoteHead cx={54} cy={46} rx={6.8} ry={5.0} />
          <Dot cx={66.6} cy={46} r={2.8} />
          <rect x={26.6} y={10} width={3.4} height={35.5} fill="currentColor" />
          <rect x={58.6} y={10} width={3.4} height={35.5} fill="currentColor" />
          <rect x={26.6} y={9} width={35.4} height={6.0} rx={0.8} fill="currentColor" />
          <rect x={26.6} y={18.2} width={16.0} height={5.6} rx={0.8} fill="currentColor" />
        </g>
      )}

      {type === 'syncopated-sixteenths' && (
        <g>
          {[14.5, 32.5, 50.5, 68.5].map((cx) => (
            <g key={cx}>
              <NoteHead cx={cx} cy={42} rx={5.7} ry={4.2} />
              <rect x={cx + 3.9} y={8} width={2.9} height={33.2} fill="currentColor" />
            </g>
          ))}
          <rect x={18.4} y={7.5} width={56.9} height={5.2} rx={0.8} fill="currentColor" />
          <rect x={18.4} y={15.6} width={56.9} height={5.2} rx={0.8} fill="currentColor" />
          <path
            d="M 32.5 49.0 Q 41.5 56.8 50.5 49.0"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </g>
      )}

      {type === 'swing-triplet' && (
        <g>
          <TripletBracket x1={15} x2={75} y={7} />
          <NoteHead cx={22} cy={47} rx={6.4} ry={4.7} />
          <rect x={26.6} y={17} width={3.3} height={29.5} fill="currentColor" />
          <EighthRest x={44} y={36} scale={1.0} />
          <NoteHead cx={62} cy={47} rx={6.4} ry={4.7} />
          <rect x={66.6} y={17} width={3.3} height={29.5} fill="currentColor" />
          <path
            d="M 69.6 17.2 C 75.4 20.8 79.0 26.2 76.6 34.0 C 75.8 29.0 73.6 24.8 69.6 22.6 Z"
            fill="currentColor"
          />
        </g>
      )}
    </svg>
  )
}
