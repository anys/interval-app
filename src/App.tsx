import { useEffect, useMemo, useState } from 'react'
import { useIntervalTimer } from './hooks/useIntervalTimer'
import {
  buildCountdownSegments,
  buildPhases,
  formatCountdown,
  formatSegmentRange,
  getRestSeconds,
  getTotalDuration,
  parseRatio,
  phaseLabel,
  validateConfig,
} from './lib/interval'
import { loadConfig, saveConfig } from './lib/storage'
import type { IntervalConfig } from './types/interval'
import './App.css'

const defaultConfig: IntervalConfig = {
  sets: 6,
  ratio: '1:3',
  seconds: 20,
}

function displaySeconds(centiseconds: number): number {
  return Math.ceil(centiseconds / 100)
}

function App() {
  const [form, setForm] = useState<IntervalConfig>(() => loadConfig() ?? defaultConfig)
  const [activeConfig, setActiveConfig] = useState<IntervalConfig | null>(
    () => loadConfig() ?? defaultConfig,
  )
  const [formError, setFormError] = useState<string | null>(null)
  const [savedMessage, setSavedMessage] = useState<string | null>(null)

  const previewPhases = useMemo(() => buildPhases(form), [form])
  const previewSegments = useMemo(
    () => (previewPhases ? buildCountdownSegments(previewPhases) : null),
    [previewPhases],
  )
  const activePhases = useMemo(
    () => (activeConfig ? buildPhases(activeConfig) : null),
    [activeConfig],
  )
  const activeSegments = useMemo(
    () => (activePhases ? buildCountdownSegments(activePhases) : null),
    [activePhases],
  )
  const parsedRatio = useMemo(() => parseRatio(form.ratio), [form.ratio])
  const restSeconds = parsedRatio ? getRestSeconds(form, parsedRatio) : 0

  const { state, start, pause, reset, phases, isActive } = useIntervalTimer(activeConfig)

  const handleChange = (field: keyof IntervalConfig, value: string) => {
    setForm((prev) => ({
      ...prev,
      [field]: field === 'ratio' ? value : Number(value),
    }))
    setFormError(null)
    setSavedMessage(null)
  }

  const handleSaveAndUse = () => {
    const error = validateConfig(form)
    if (error) {
      setFormError(error)
      return
    }

    saveConfig(form)
    setActiveConfig({ ...form })
    reset()
    setFormError(null)
    setSavedMessage('Saved and ready to start')
  }

  const canStart = phases.length > 0 && state.status !== 'running' && state.status !== 'done'
  const showRunningControls = state.status === 'running'
  const sessionSeconds = displaySeconds(state.sessionRemainingCentiseconds)
  const phaseSeconds = displaySeconds(state.phaseRemainingCentiseconds)
  const totalSeconds = displaySeconds(state.sessionTotalCentiseconds)
  const phaseClass =
    isActive && state.status !== 'done'
      ? state.phase === 'work'
        ? 'app--work'
        : 'app--rest'
      : ''

  useEffect(() => {
    document.body.classList.remove('body--work', 'body--rest')
    if (phaseClass === 'app--work') {
      document.body.classList.add('body--work')
    } else if (phaseClass === 'app--rest') {
      document.body.classList.add('body--rest')
    }
    return () => {
      document.body.classList.remove('body--work', 'body--rest')
    }
  }, [phaseClass])

  return (
    <div className={`app ${phaseClass}`}>
      {!isActive && (
        <header className="header">
          <h1>Interval Timer</h1>
          <p>One countdown through work and rest sets.</p>
        </header>
      )}

      <main className={`layout ${isActive ? 'layout--active' : ''}`}>
        {!isActive && (
          <section className="card">
            <h2>Setup</h2>

            <label className="field">
              <span>How many sets?</span>
              <input
                type="number"
                min={1}
                value={form.sets}
                onChange={(e) => handleChange('sets', e.target.value)}
              />
            </label>

            <label className="field">
              <span>Interval ratio (work:rest)</span>
              <input
                type="text"
                placeholder="1:3"
                value={form.ratio}
                onChange={(e) => handleChange('ratio', e.target.value)}
              />
            </label>

            <label className="field">
              <span>Work seconds</span>
              <input
                type="number"
                min={1}
                value={form.seconds}
                onChange={(e) => handleChange('seconds', e.target.value)}
              />
            </label>

            <p className="hint">
              Example: <strong>1:3</strong> with <strong>20s</strong> work means{' '}
              <strong>20s work</strong> and <strong>{restSeconds || '—'}s rest</strong> between sets.
            </p>

            <div className="preview">
              <h3>Preview</h3>
              {previewSegments ? (
                <>
                  <p className="preview-total">
                    Total countdown: {formatCountdown(getTotalDuration(previewPhases!))}
                  </p>
                  <ul className="segment-list">
                    {previewSegments.map((segment, index) => (
                      <li
                        key={`${segment.set}-${segment.phase}-${index}`}
                        className={`segment-row segment-row--${segment.phase}`}
                      >
                        <span>{formatSegmentRange(segment.startSeconds, segment.endSeconds)}</span>
                        <span>{phaseLabel(segment.set, segment.phase)}</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="preview-empty">Fix the form to see a preview.</p>
              )}
            </div>

            {formError && <p className="error">{formError}</p>}
            {savedMessage && <p className="success">{savedMessage}</p>}

            <button type="button" className="btn primary" onClick={handleSaveAndUse}>
              Save &amp; Use
            </button>
          </section>
        )}

        <section className={`stopwatch ${isActive ? 'stopwatch--active' : ''}`}>
          <div
            className={`phase-label phase-label--${state.status === 'done' ? 'done' : state.phase}`}
          >
            {state.status === 'done' ? 'Complete' : state.phase === 'work' ? 'Work' : 'Rest'}
          </div>

          <div className="stopwatch-display">{formatCountdown(sessionSeconds)}</div>

          <div className={`timer-meta timer-meta--${state.phase}`}>
            <span>{phaseLabel(state.currentSet, state.phase)}</span>
            <span>Phase {formatCountdown(phaseSeconds)}</span>
          </div>

          {totalSeconds > 0 && (
            <div className="timer-total">Started at {formatCountdown(totalSeconds)}</div>
          )}

          <div className="stopwatch-controls">
            {showRunningControls ? (
              <>
                <button type="button" className="round-btn round-btn--secondary" onClick={pause}>
                  Pause
                </button>
                <button type="button" className="round-btn round-btn--danger" onClick={reset}>
                  Reset
                </button>
              </>
            ) : (
              <>
                <button type="button" className="round-btn round-btn--secondary" onClick={reset}>
                  Reset
                </button>
                <button
                  type="button"
                  className="round-btn round-btn--start"
                  onClick={start}
                  disabled={!canStart}
                >
                  {state.status === 'paused' ? 'Resume' : 'Start'}
                </button>
              </>
            )}
          </div>

          {isActive && activeSegments && (
            <div className="segment-list segment-list--active">
              {activeSegments.map((segment, index) => {
                const isCurrent =
                  state.status !== 'done' &&
                  sessionSeconds <= segment.startSeconds &&
                  sessionSeconds > segment.endSeconds
                return (
                  <div
                    key={`${segment.set}-${segment.phase}-${index}`}
                    className={`segment-row segment-row--${segment.phase}${isCurrent ? ' segment-row--current' : ''}`}
                  >
                    <span>{formatSegmentRange(segment.startSeconds, segment.endSeconds)}</span>
                    <span>{phaseLabel(segment.set, segment.phase)}</span>
                  </div>
                )
              })}
            </div>
          )}

          {!isActive && state.status === 'done' && (
            <p className="success stopwatch-done">All sets finished.</p>
          )}
        </section>
      </main>
    </div>
  )
}

export default App
