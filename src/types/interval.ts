export type Phase = 'work' | 'rest'

export interface IntervalConfig {
  sets: number
  ratio: string
  seconds: number
}

export interface ParsedRatio {
  work: number
  rest: number
}

export interface IntervalPhase {
  set: number
  phase: Phase
  duration: number
}

export interface CountdownSegment {
  set: number
  phase: Phase
  startSeconds: number
  endSeconds: number
}

export interface TimerState {
  status: 'idle' | 'running' | 'paused' | 'done'
  currentSet: number
  currentRest: number
  phase: Phase
  phaseRemainingCentiseconds: number
  sessionRemainingCentiseconds: number
  sessionTotalCentiseconds: number
}
