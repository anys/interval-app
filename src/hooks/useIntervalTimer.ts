import { useCallback, useEffect, useRef, useState } from 'react'
import { buildPhases, getTotalDuration, resolvePhaseState } from '../lib/interval'
import type { IntervalConfig, IntervalPhase, TimerState } from '../types/interval'

const TICK_MS = 100
const TICK_CS = 10

const initialState: TimerState = {
  status: 'idle',
  currentSet: 1,
  currentRest: 0,
  phase: 'work',
  phaseRemainingCentiseconds: 0,
  sessionRemainingCentiseconds: 0,
  sessionTotalCentiseconds: 0,
}

function buildState(
  phases: IntervalPhase[],
  sessionRemainingCentiseconds: number,
  sessionTotalCentiseconds: number,
  status: TimerState['status'],
): TimerState {
  if (!phases?.length) return initialState

  if (sessionRemainingCentiseconds <= 0 && status === 'done') {
    const last = phases[phases.length - 1]
    return {
      status: 'done',
      currentSet: last.set,
      currentRest: last.phase === 'rest' ? last.set : 0,
      phase: last.phase,
      phaseRemainingCentiseconds: 0,
      sessionRemainingCentiseconds: 0,
      sessionTotalCentiseconds,
    }
  }

  const resolved = resolvePhaseState(phases, sessionRemainingCentiseconds)
  if (!resolved) return initialState

  return {
    status,
    sessionRemainingCentiseconds,
    sessionTotalCentiseconds,
    ...resolved,
  }
}

export function useIntervalTimer(config: IntervalConfig | null) {
  const phasesRef = useRef<IntervalPhase[]>([])
  const sessionTotalRef = useRef(0)
  const [state, setState] = useState<TimerState>(initialState)

  const loadPhases = useCallback(() => {
    if (!config) {
      phasesRef.current = []
      sessionTotalRef.current = 0
      return null
    }
    const phases = buildPhases(config)
    phasesRef.current = phases ?? []
    sessionTotalRef.current = phases ? getTotalDuration(phases) * 100 : 0
    return phases
  }, [config])

  const start = useCallback(() => {
    const phases = loadPhases()
    if (!phases?.length) return

    if (state.status === 'paused') {
      setState((prev) => {
        const resolved = resolvePhaseState(phases, prev.sessionRemainingCentiseconds)
        return resolved
          ? { ...prev, status: 'running', ...resolved }
          : { ...prev, status: 'running' }
      })
      return
    }

    setState(
      buildState(phases, sessionTotalRef.current, sessionTotalRef.current, 'running'),
    )
  }, [loadPhases, state.status])

  const pause = useCallback(() => {
    setState((prev) => (prev.status === 'running' ? { ...prev, status: 'paused' } : prev))
  }, [])

  const reset = useCallback(() => {
    const phases = phasesRef.current
    setState(
      phases.length
        ? buildState(phases, sessionTotalRef.current, sessionTotalRef.current, 'idle')
        : initialState,
    )
  }, [])

  useEffect(() => {
    const phases = loadPhases()
    setState(
      phases?.length
        ? buildState(phases, sessionTotalRef.current, sessionTotalRef.current, 'idle')
        : initialState,
    )
  }, [loadPhases])

  useEffect(() => {
    if (state.status !== 'running') return

    const id = window.setInterval(() => {
      setState((prev) => {
        const phases = phasesRef.current
        const nextSession = Math.max(prev.sessionRemainingCentiseconds - TICK_CS, 0)

        if (nextSession <= 0) {
          return buildState(phases, 0, prev.sessionTotalCentiseconds, 'done')
        }

        return buildState(phases, nextSession, prev.sessionTotalCentiseconds, 'running')
      })
    }, TICK_MS)

    return () => window.clearInterval(id)
  }, [state.status])

  const isActive = state.status === 'running' || state.status === 'paused'

  return { state, start, pause, reset, phases: phasesRef.current, isActive }
}
