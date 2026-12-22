import React from 'react'
import type { SubdivisionId } from '../types/metronome'

interface RhythmIconProps {
  type: SubdivisionId
  className?: string
}

const TILT_DEG = -22
const TILT_RAD = (Math.abs(TILT_DEG) * Math.PI) / 180
const COS_T = Math.cos(TILT_RAD)
const SIN_T = Math.sin(TILT_RAD)

/**
 * Exact horizontal half-extent of a rotated ellipse so the vertical stem's
 * outer right edge is 100% mathematically tangent and flush with the notehead.
 */
function ellipseRightExtent(rx: number, ry: number): number {
  return Math.hypot(rx * COS_T, ry * SIN_T)
}

function getStemX(cx: number, rx: number, ry: number, stemW: number): number {
  // Slight 0.08px inward inset prevents subpixel anti-aliasing halo at outer tangent
  return cx + ellipseRightExtent(rx, ry) - stemW - 0.08
}

function StemmedNote({
  cx,
  cy,
  rx,
  ry,
  stemTop,
  stemW,
}: {
  cx: number
  cy: number
  rx: number
  ry: number
  stemTop: number
  stemW: number
}) {
  const stemX = getStemX(cx, rx, ry, stemW)
  // Extend stem slightly into notehead center-y so there is zero hairline gap
  const stemHeight = Math.max(0, cy - 0.4 - stemTop)
  return (
    <g>
      <ellipse
        cx={cx}
        cy={cy}
        rx={rx}
        ry={ry}
        transform={`rotate(${TILT_DEG} ${cx} ${cy})`}
        fill="currentColor"
      />
      <rect x={stemX} y={stemTop} width={stemW} height={stemHeight} fill="currentColor" />
    </g>
  )
}

function Dot({ cx, cy, r = 2.6 }: { cx: number; cy: number; r?: number }) {
  return <circle cx={cx} cy={cy} r={r} fill="currentColor" />
}

/**
 * Smooth cubic-Bezier engraved Quarter Rest (inspired by classic Bravura/Peters geometry).
 * All curves use continuous cubic Beziers for crisp anti-aliasing at any scale.
 */
function QuarterRest({ x = 44, y = 29, scale = 1 }: { x?: number; y?: number; scale?: number }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <path
        d="M -2.2 -19.2
           C -1.1 -19.8 0.4 -18.5 2.0 -16.2
           C 3.9 -13.5 5.6 -10.8 5.6 -8.8
           C 5.6 -6.7 3.7 -4.7 1.9 -2.9
           C 0.5 -1.4 -0.4 -0.2 -0.4 1.1
           C -0.4 2.8 1.5 5.1 4.6 8.3
           C 5.2 8.9 5.3 9.7 4.7 10.1
           C 4.1 10.5 3.3 10.0 2.6 9.6
           C 1.0 8.8 -0.9 8.7 -2.1 9.8
           C -3.3 11.0 -3.1 13.4 -1.4 15.5
           C -0.5 16.6 0.6 17.5 1.4 18.0
           C 1.9 18.4 1.6 19.3 0.9 19.2
           C -1.8 18.7 -5.0 16.0 -6.2 12.7
           C -7.2 9.9 -6.5 6.8 -4.2 5.4
           C -2.5 4.4 -0.3 4.6 1.2 5.3
           C -1.3 2.5 -4.4 -0.3 -5.3 -2.0
           C -5.9 -3.2 -5.5 -4.4 -4.1 -5.7
           C -2.1 -7.6 -0.2 -9.4 -0.2 -11.4
           C -0.2 -13.4 -1.7 -15.9 -3.0 -17.6
           C -3.5 -18.3 -3.0 -18.9 -2.2 -19.2 Z"
        fill="currentColor"
      />
    </g>
  )
}

/**
 * Smooth cubic-Bezier engraved Eighth Rest with bulbous terminal and tapered diagonal stem.
 */
function EighthRest({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <path
        d="M -4.2 -11.5
           C -1.7 -11.5 -0.2 -9.7 -0.4 -7.5
           C -0.5 -6.2 -1.2 -5.2 -2.0 -4.8
           C -0.5 -4.3 1.4 -4.9 3.1 -6.4
           C 4.2 -7.4 5.0 -8.7 5.5 -9.9
           C 5.8 -10.6 6.7 -10.7 7.1 -10.1
           C 7.5 -9.5 7.4 -8.6 7.0 -7.5
           L 0.4 12.6
           C 0.1 13.4 -0.6 13.8 -1.4 13.8
           C -2.3 13.8 -2.9 13.1 -2.6 12.2
           L 2.7 -3.4
           C 0.7 -2.1 -1.9 -1.7 -4.2 -2.5
           C -6.3 -3.3 -7.7 -5.3 -7.5 -7.6
           C -7.3 -9.9 -5.9 -11.5 -4.2 -11.5 Z"
        fill="currentColor"
      />
    </g>
  )
}

/**
 * Smooth cubic-Bezier eighth flag attached flush to the right edge of a stem.
 */
function EighthFlag({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <path
        d="M -0.4 0
           C 1.8 3.2 6.8 6.4 9.6 10.6
           C 12.0 14.2 12.4 18.8 10.2 23.4
           C 9.7 24.4 8.5 24.1 8.8 23.0
           C 9.9 19.2 9.4 15.6 7.0 12.6
           C 4.9 10.0 2.0 8.5 -0.4 7.6 Z"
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
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={`M ${mid + 9.5} ${y} L ${x2} ${y} L ${x2} ${y + 5.2}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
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
  // Helper for crisp horizontal beams spanning exact stem left-to-right outer edges
  const beamRect = (
    cx1: number,
    cx2: number,
    rx: number,
    ry: number,
    stemW: number,
    y: number,
    h: number,
  ) => {
    const x1 = getStemX(cx1, rx, ry, stemW)
    const x2 = getStemX(cx2, rx, ry, stemW) + stemW
    return <rect x={x1} y={y} width={x2 - x1} height={h} fill="currentColor" />
  }

  return (
    <svg
      viewBox="0 0 88 58"
      className={className}
      shapeRendering="geometricPrecision"
      aria-hidden="true"
      focusable="false"
    >
      {type === 'quarter' && (
        <StemmedNote cx={42} cy={45} rx={7.6} ry={5.5} stemTop={7} stemW={3.3} />
      )}

      {type === 'eighths' && (
        <g>
          <StemmedNote cx={26} cy={45} rx={7.0} ry={5.0} stemTop={10} stemW={3.1} />
          <StemmedNote cx={57} cy={45} rx={7.0} ry={5.0} stemTop={10} stemW={3.1} />
          {beamRect(26, 57, 7.0, 5.0, 3.1, 9, 6.2)}
        </g>
      )}

      {type === 'sixteenths' && (
        <g>
          {[14.5, 32.5, 50.5, 68.5].map((cx) => (
            <StemmedNote key={cx} cx={cx} cy={46} rx={5.8} ry={4.2} stemTop={10} stemW={2.7} />
          ))}
          {beamRect(14.5, 68.5, 5.8, 4.2, 2.7, 9, 5.0)}
          {beamRect(14.5, 68.5, 5.8, 4.2, 2.7, 17, 5.0)}
        </g>
      )}

      {type === 'triplet' && (
        <g>
          <TripletBracket x1={16} x2={74} y={7} />
          {[20, 42.5, 65].map((cx) => (
            <StemmedNote key={cx} cx={cx} cy={47} rx={6.2} ry={4.5} stemTop={19} stemW={2.9} />
          ))}
          {beamRect(20, 65, 6.2, 4.5, 2.9, 18, 5.4)}
        </g>
      )}

      {type === 'dotted-eighth-sixteenth' && (
        <g>
          <StemmedNote cx={22} cy={45} rx={6.6} ry={4.8} stemTop={10} stemW={3.0} />
          <Dot cx={34.5} cy={45} r={2.6} />
          <StemmedNote cx={60} cy={45} rx={6.6} ry={4.8} stemTop={10} stemW={3.0} />
          {beamRect(22, 60, 6.6, 4.8, 3.0, 9, 5.6)}
          {/* Partial 16th secondary beam on right note */}
          <rect
            x={getStemX(60, 6.6, 4.8, 3.0) - 13}
            y={17.6}
            width={16}
            height={5.2}
            fill="currentColor"
          />
        </g>
      )}

      {type === 'eighth-two-sixteenths' && (
        <g>
          <StemmedNote cx={17.5} cy={46} rx={6.0} ry={4.4} stemTop={10} stemW={2.8} />
          <StemmedNote cx={47.5} cy={46} rx={6.0} ry={4.4} stemTop={10} stemW={2.8} />
          <StemmedNote cx={66.5} cy={46} rx={6.0} ry={4.4} stemTop={10} stemW={2.8} />
          {beamRect(17.5, 66.5, 6.0, 4.4, 2.8, 9, 5.2)}
          {beamRect(47.5, 66.5, 6.0, 4.4, 2.8, 17.2, 5.0)}
        </g>
      )}

      {type === 'rest' && <QuarterRest x={44} y={29} scale={1.14} />}

      {type === 'two-sixteenths-eighth' && (
        <g>
          <StemmedNote cx={17.5} cy={46} rx={6.0} ry={4.4} stemTop={10} stemW={2.8} />
          <StemmedNote cx={36.5} cy={46} rx={6.0} ry={4.4} stemTop={10} stemW={2.8} />
          <StemmedNote cx={66.5} cy={46} rx={6.0} ry={4.4} stemTop={10} stemW={2.8} />
          {beamRect(17.5, 66.5, 6.0, 4.4, 2.8, 9, 5.2)}
          {beamRect(17.5, 36.5, 6.0, 4.4, 2.8, 17.2, 5.0)}
        </g>
      )}

      {type === 'offbeat-eighth' && (
        <g>
          <EighthRest x={27} y={33} scale={1.12} />
          <StemmedNote cx={53} cy={45} rx={6.8} ry={4.9} stemTop={9} stemW={3.1} />
          <EighthFlag x={getStemX(53, 6.8, 4.9, 3.1) + 3.0} y={9} scale={1.0} />
        </g>
      )}

      {type === 'sixteenth-dotted-eighth' && (
        <g>
          <StemmedNote cx={22} cy={45} rx={6.6} ry={4.8} stemTop={10} stemW={3.0} />
          <StemmedNote cx={54} cy={45} rx={6.6} ry={4.8} stemTop={10} stemW={3.0} />
          <Dot cx={66.6} cy={45} r={2.6} />
          {beamRect(22, 54, 6.6, 4.8, 3.0, 9, 5.6)}
          {/* Partial 16th secondary beam on left note */}
          <rect
            x={getStemX(22, 6.6, 4.8, 3.0)}
            y={17.6}
            width={15.5}
            height={5.2}
            fill="currentColor"
          />
        </g>
      )}

      {type === 'syncopated-sixteenths' && (
        <g>
          {[14.5, 32.5, 50.5, 68.5].map((cx) => (
            <StemmedNote key={cx} cx={cx} cy={41.5} rx={5.5} ry={4.0} stemTop={8} stemW={2.6} />
          ))}
          {beamRect(14.5, 68.5, 5.5, 4.0, 2.6, 7.5, 4.8)}
          {beamRect(14.5, 68.5, 5.5, 4.0, 2.6, 15.2, 4.8)}
          <path
            d="M 32.5 48.2 C 37.5 54.4 45.5 54.4 50.5 48.2"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </g>
      )}

      {type === 'swing-triplet' && (
        <g>
          <TripletBracket x1={16} x2={74} y={7} />
          <StemmedNote cx={22} cy={46} rx={6.2} ry={4.5} stemTop={17} stemW={2.9} />
          <EighthRest x={44} y={35} scale={0.86} />
          <StemmedNote cx={61} cy={46} rx={6.2} ry={4.5} stemTop={17} stemW={2.9} />
          <EighthFlag x={getStemX(61, 6.2, 4.5, 2.9) + 2.8} y={17} scale={0.84} />
        </g>
      )}
    </svg>
  )
}
