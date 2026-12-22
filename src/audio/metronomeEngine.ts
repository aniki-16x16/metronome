import {
  SUBDIVISION_MAP,
  type MetronomeConfig,
} from '../types/metronome'

export interface VisualPulseEvent {
  time: number
  beatIndex: number
  subIndex: number
  hasSound: boolean
}

type ClickKind = 'accent' | 'beat' | 'subdivision' | 'tap'

interface EngineCallbacks {
  onVisualBeat: (beatIndex: number, subIndex: number, hasSound: boolean) => void
}

/**
 * High-precision Web Audio API lookahead scheduler for musical metronome timing.
 * Audio clicks are scheduled onto the AudioContext hardware clock (~100ms ahead),
 * while visual pad highlights are synchronized via requestAnimationFrame.
 */
export class MetronomeEngine {
  private audioCtx: AudioContext | null = null
  private noiseBuffer: AudioBuffer | null = null
  private isRunning = false
  private schedulerTimer: number | null = null
  private rafId: number | null = null

  private currentBeatIndex = 0
  private nextBeatTime = 0
  private readonly lookaheadMs = 25
  private readonly scheduleAheadSec = 0.12

  private visualQueue: VisualPulseEvent[] = []
  private lastEmittedBeat = -1
  private lastEmittedSub = -1

  private config: MetronomeConfig
  private callbacks: EngineCallbacks

  constructor(initialConfig: MetronomeConfig, callbacks: EngineCallbacks) {
    this.config = { ...initialConfig, subdivisions: [...initialConfig.subdivisions] }
    this.callbacks = callbacks
  }

  public updateConfig(nextConfig: MetronomeConfig): void {
    this.config = {
      ...nextConfig,
      subdivisions: [...nextConfig.subdivisions],
    }
    if (this.currentBeatIndex >= this.config.beats) {
      this.currentBeatIndex = 0
    }
  }

  public ensureUnlocked(): AudioContext | null {
    if (typeof window === 'undefined') return null
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return null

    if (!this.audioCtx) {
      this.audioCtx = new AudioCtx()
      this.noiseBuffer = this.createClickNoiseBuffer(this.audioCtx)
    }

    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume()
    }

    return this.audioCtx
  }

  public start(): void {
    const ctx = this.ensureUnlocked()
    if (!ctx) return

    if (this.isRunning) {
      // Restart cleanly from beat 1 when START is pressed while running
      this.stop()
    }

    this.isRunning = true
    this.currentBeatIndex = 0
    this.visualQueue = []
    this.lastEmittedBeat = -1
    this.lastEmittedSub = -1
    this.nextBeatTime = ctx.currentTime + 0.045

    this.scheduleAhead()
    this.schedulerTimer = window.setInterval(() => {
      this.scheduleAhead()
    }, this.lookaheadMs)

    this.startVisualLoop()
  }

  public stop(): void {
    this.isRunning = false
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer)
      this.schedulerTimer = null
    }
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
    this.visualQueue = []
    this.lastEmittedBeat = -1
    this.lastEmittedSub = -1
  }

  public playTapFeedback(): void {
    const ctx = this.ensureUnlocked()
    if (!ctx) return
    this.scheduleClick(ctx, ctx.currentTime + 0.004, 'tap')
  }

  public destroy(): void {
    this.stop()
    if (this.audioCtx) {
      void this.audioCtx.close()
      this.audioCtx = null
    }
  }

  private scheduleAhead(): void {
    const ctx = this.audioCtx
    if (!ctx || !this.isRunning) return

    const horizon = ctx.currentTime + this.scheduleAheadSec
    while (this.nextBeatTime < horizon) {
      this.scheduleBeat(ctx, this.currentBeatIndex, this.nextBeatTime)
      const beatDuration = 60 / this.config.bpm
      this.nextBeatTime += beatDuration
      this.currentBeatIndex = (this.currentBeatIndex + 1) % this.config.beats
    }
  }

  private scheduleBeat(ctx: AudioContext, beatIndex: number, beatStartTime: number): void {
    const beatDuration = 60 / this.config.bpm
    const subId = this.config.subdivisions[beatIndex] ?? 'quarter'
    const pattern = SUBDIVISION_MAP[subId] ?? SUBDIVISION_MAP.quarter
    const offsets = pattern.offsets

    if (offsets.length === 0) {
      // Rest beat: still emit a visual cue at beat start so the LED tracks the bar
      this.visualQueue.push({
        time: beatStartTime,
        beatIndex,
        subIndex: 0,
        hasSound: false,
      })
      return
    }

    // If first audible hit isn't at offset 0 (e.g. offbeat-eighth), still highlight the pad on beat entry
    if (offsets[0] > 0.001) {
      this.visualQueue.push({
        time: beatStartTime,
        beatIndex,
        subIndex: -1,
        hasSound: false,
      })
    }

    offsets.forEach((offset, idx) => {
      const eventTime = beatStartTime + offset * beatDuration
      const isDownbeatHit = offset < 0.001
      let kind: ClickKind = 'subdivision'
      if (isDownbeatHit) {
        kind = beatIndex === 0 && this.config.accentEnabled ? 'accent' : 'beat'
      }

      this.scheduleClick(ctx, eventTime, kind)
      this.visualQueue.push({
        time: eventTime,
        beatIndex,
        subIndex: idx,
        hasSound: true,
      })
    })
  }

  private scheduleClick(ctx: AudioContext, time: number, kind: ClickKind): void {
    const masterGain = ctx.createGain()
    masterGain.connect(ctx.destination)

    // 1. Tonal percussive woodblock / analog pulse body
    const osc = ctx.createOscillator()
    const oscGain = ctx.createGain()

    let startFreq = 1040
    let endFreq = 820
    let peakGain = 0.68
    let decaySec = 0.042
    let noiseFreq = 2500
    let noiseGainPeak = 0.24

    if (kind === 'accent') {
      startFreq = 1580
      endFreq = 1180
      peakGain = 0.92
      decaySec = 0.055
      noiseFreq = 3400
      noiseGainPeak = 0.34
      osc.type = 'triangle'
    } else if (kind === 'beat') {
      startFreq = 1020
      endFreq = 790
      peakGain = 0.72
      decaySec = 0.044
      noiseFreq = 2400
      noiseGainPeak = 0.24
      osc.type = 'triangle'
    } else if (kind === 'subdivision') {
      startFreq = 780
      endFreq = 620
      peakGain = 0.38
      decaySec = 0.028
      noiseFreq = 3900
      noiseGainPeak = 0.16
      osc.type = 'sine'
    } else {
      // subtle mechanical tap click
      startFreq = 640
      endFreq = 420
      peakGain = 0.22
      decaySec = 0.022
      noiseFreq = 2200
      noiseGainPeak = 0.12
      osc.type = 'sine'
    }

    osc.frequency.setValueAtTime(startFreq, time)
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.016)

    oscGain.gain.setValueAtTime(0.0001, time)
    oscGain.gain.linearRampToValueAtTime(peakGain, time + 0.002)
    oscGain.gain.exponentialRampToValueAtTime(0.0001, time + decaySec)

    osc.connect(oscGain)
    oscGain.connect(masterGain)

    osc.start(time)
    osc.stop(time + decaySec + 0.01)

    // 2. Short filtered noise transient for tactile hardware click attack
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource()
      noise.buffer = this.noiseBuffer

      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(noiseFreq, time)
      filter.Q.setValueAtTime(2.6, time)

      const noiseGain = ctx.createGain()
      noiseGain.gain.setValueAtTime(noiseGainPeak, time)
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.014)

      noise.connect(filter)
      filter.connect(noiseGain)
      noiseGain.connect(masterGain)

      noise.start(time)
      noise.stop(time + 0.018)
    }

    masterGain.gain.setValueAtTime(0.9, time)
  }

  private createClickNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.025)
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, 2.2)
      data[i] = (Math.random() * 2 - 1) * env
    }
    return buffer
  }

  private startVisualLoop(): void {
    const tick = () => {
      if (!this.isRunning || !this.audioCtx) return

      const now = this.audioCtx.currentTime
      let latest: VisualPulseEvent | null = null

      while (this.visualQueue.length > 0 && this.visualQueue[0].time <= now + 0.012) {
        latest = this.visualQueue.shift() ?? null
      }

      if (
        latest &&
        (latest.beatIndex !== this.lastEmittedBeat || latest.subIndex !== this.lastEmittedSub)
      ) {
        this.lastEmittedBeat = latest.beatIndex
        this.lastEmittedSub = latest.subIndex
        this.callbacks.onVisualBeat(latest.beatIndex, latest.subIndex, latest.hasSound)
      }

      this.rafId = window.requestAnimationFrame(tick)
    }

    this.rafId = window.requestAnimationFrame(tick)
  }
}
