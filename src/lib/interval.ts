import type {
  CountdownSegment,
  IntervalConfig,
  IntervalPhase,
  ParsedRatio,
  Phase,
  TimerState,
} from '../types/interval'

export function parseRatio(ratio: string): ParsedRatio | null {
  const match = ratio.trim().match(/^(\d+)\s*:\s*(\d+)$/)
  if (!match) return null

  const work = Number(match[1])
  const rest = Number(match[2])
  if (work <= 0 || rest <= 0) return null

  return { work, rest }
}

export function getRestSeconds(config: IntervalConfig, parsed: ParsedRatio): number {
  return Math.round((config.seconds * parsed.rest) / parsed.work)
}

export function buildPhases(config: IntervalConfig): IntervalPhase[] | null {
  const parsed = parseRatio(config.ratio)
  if (!parsed || config.sets < 1 || config.seconds < 1) return null

  const restSeconds = getRestSeconds(config, parsed)
  if (restSeconds < 1) return null

  const phases: IntervalPhase[] = []

  for (let set = 1; set <= config.sets; set++) {
    phases.push({ set, phase: 'work', duration: config.seconds })
    phases.push({ set, phase: 'rest', duration: restSeconds })
  }

  return phases
}

export function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

export function formatCountdown(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

export function phaseLabel(set: number, phase: Phase): string {
  return phase === 'work' ? `Work · Set ${set}` : `Rest · Set ${set}`
}

export function buildCountdownSegments(phases: IntervalPhase[]): CountdownSegment[] {
  let remaining = getTotalDuration(phases)
  const segments: CountdownSegment[] = []

  for (const phase of phases) {
    const startSeconds = remaining
    remaining -= phase.duration
    segments.push({
      set: phase.set,
      phase: phase.phase,
      startSeconds,
      endSeconds: remaining,
    })
  }

  return segments
}

export function formatSegmentRange(startSeconds: number, endSeconds: number): string {
  return `${formatCountdown(startSeconds)} – ${formatCountdown(endSeconds)}`
}

export function getTotalDuration(phases: IntervalPhase[]): number {
  return phases.reduce((sum, phase) => sum + phase.duration, 0)
}

export function resolvePhaseState(
  phases: IntervalPhase[],
  sessionRemainingCentiseconds: number,
): Pick<TimerState, 'currentSet' | 'currentRest' | 'phase' | 'phaseRemainingCentiseconds'> | null {
  if (!phases.length) return null

  const sessionSeconds = sessionRemainingCentiseconds / 100
  let remaining = getTotalDuration(phases)

  for (const phase of phases) {
    remaining -= phase.duration

    if (sessionSeconds > remaining) {
      const phaseRemainingSeconds = sessionSeconds - remaining
      return {
        currentSet: phase.set,
        currentRest: phase.phase === 'rest' ? phase.set : 0,
        phase: phase.phase,
        phaseRemainingCentiseconds: Math.max(Math.round(phaseRemainingSeconds * 100), 0),
      }
    }
  }

  return null
}

export function validateConfig(config: IntervalConfig): string | null {
  if (!Number.isInteger(config.sets) || config.sets < 1) {
    return 'Sets must be at least 1'
  }
  if (!Number.isInteger(config.seconds) || config.seconds < 1) {
    return 'Interval seconds must be at least 1'
  }
  if (!parseRatio(config.ratio)) {
    return 'Ratio must look like 1:3 (work:rest)'
  }
  return null
}
