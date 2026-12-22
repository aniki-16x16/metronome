export type SubdivisionId =
  | 'quarter'
  | 'eighths'
  | 'sixteenths'
  | 'triplet'
  | 'dotted-eighth-sixteenth'
  | 'eighth-two-sixteenths'
  | 'rest'
  | 'two-sixteenths-eighth'
  | 'offbeat-eighth'
  | 'sixteenth-dotted-eighth'
  | 'syncopated-sixteenths'
  | 'swing-triplet'

export interface SubdivisionPattern {
  id: SubdivisionId
  name: string
  shortLabel: string
  /** Normalized onset positions within one beat: values in [0, 1) */
  offsets: readonly number[]
}

export const SUBDIVISION_PATTERNS: readonly SubdivisionPattern[] = [
  {
    id: 'quarter',
    name: 'Quarter Note',
    shortLabel: '1',
    offsets: [0],
  },
  {
    id: 'eighths',
    name: 'Two Eighths',
    shortLabel: '1 &',
    offsets: [0, 0.5],
  },
  {
    id: 'sixteenths',
    name: 'Four Sixteenths',
    shortLabel: '1 e & a',
    offsets: [0, 0.25, 0.5, 0.75],
  },
  {
    id: 'triplet',
    name: 'Eighth Triplet',
    shortLabel: '1 trip let',
    offsets: [0, 1 / 3, 2 / 3],
  },
  {
    id: 'dotted-eighth-sixteenth',
    name: 'Dotted 8th + 16th',
    shortLabel: '1 a',
    offsets: [0, 0.75],
  },
  {
    id: 'eighth-two-sixteenths',
    name: '8th + Two 16ths',
    shortLabel: '1 & a',
    offsets: [0, 0.5, 0.75],
  },
  {
    id: 'rest',
    name: 'Quarter Rest (Mute)',
    shortLabel: 'Rest',
    offsets: [],
  },
  {
    id: 'two-sixteenths-eighth',
    name: 'Two 16ths + 8th',
    shortLabel: '1 e &',
    offsets: [0, 0.25, 0.5],
  },
  {
    id: 'offbeat-eighth',
    name: 'Off-beat 8th',
    shortLabel: '&',
    offsets: [0.5],
  },
  {
    id: 'sixteenth-dotted-eighth',
    name: '16th + Dotted 8th',
    shortLabel: '1 e',
    offsets: [0, 0.25],
  },
  {
    id: 'syncopated-sixteenths',
    name: '16th + 8th + 16th',
    shortLabel: '1 e a',
    offsets: [0, 0.25, 0.75],
  },
  {
    id: 'swing-triplet',
    name: 'Swing Triplet',
    shortLabel: '1 let',
    offsets: [0, 2 / 3],
  },
] as const

export const SUBDIVISION_MAP: Record<SubdivisionId, SubdivisionPattern> =
  SUBDIVISION_PATTERNS.reduce(
    (acc, pattern) => {
      acc[pattern.id] = pattern
      return acc
    },
    {} as Record<SubdivisionId, SubdivisionPattern>,
  )

export type NoteValue = 2 | 4 | 8

export interface TimeSignature {
  id: string
  beats: number
  noteValue: NoteValue
  label: string
}

export const TIME_SIGNATURES: readonly TimeSignature[] = [
  { id: '1/4', beats: 1, noteValue: 4, label: '1/4' },
  { id: '2/4', beats: 2, noteValue: 4, label: '2/4' },
  { id: '3/4', beats: 3, noteValue: 4, label: '3/4' },
  { id: '4/4', beats: 4, noteValue: 4, label: '4/4' },
  { id: '5/4', beats: 5, noteValue: 4, label: '5/4' },
  { id: '6/4', beats: 6, noteValue: 4, label: '6/4' },
  { id: '7/4', beats: 7, noteValue: 4, label: '7/4' },
  { id: '2/2', beats: 2, noteValue: 2, label: '2/2' },
  { id: '3/8', beats: 3, noteValue: 8, label: '3/8' },
  { id: '5/8', beats: 5, noteValue: 8, label: '5/8' },
  { id: '6/8', beats: 6, noteValue: 8, label: '6/8' },
  { id: '7/8', beats: 7, noteValue: 8, label: '7/8' },
  { id: '9/8', beats: 9, noteValue: 8, label: '9/8' },
  { id: '12/8', beats: 12, noteValue: 8, label: '12/8' },
] as const

export const MIN_BPM = 30
export const MAX_BPM = 240
export const DIAL_MIN_BPM = 40
export const DIAL_MAX_BPM = 200

export interface MetronomeConfig {
  bpm: number
  beats: number
  subdivisions: SubdivisionId[]
  accentEnabled: boolean
}

export function getTempoMarking(bpm: number): string {
  if (bpm < 45) return 'GRAVE'
  if (bpm < 60) return 'LARGO'
  if (bpm < 72) return 'ADAGIO'
  if (bpm < 88) return 'ANDANTE'
  if (bpm < 108) return 'MODERATO'
  if (bpm < 132) return 'ALLEGRO'
  if (bpm < 168) return 'VIVACE'
  if (bpm < 200) return 'PRESTO'
  return 'PRESTISSIMO'
}
