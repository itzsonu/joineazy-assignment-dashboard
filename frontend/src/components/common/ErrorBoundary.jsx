import { Component } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'
import { resetDemoData } from '@/utils/demoReset'

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    if (import.meta.env.DEV) {
      console.error('Joineazy rendering error:', error, info)
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false })
  }

  handleReset = () => {
    resetDemoData()
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <main
        role="alert"
        className="min-h-dvh bg-canvas-ivory px-4 py-10 text-text-ink"
        style={{ backgroundImage: 'radial-gradient(circle at top, var(--color-brand-sage-soft), transparent 38%)' }}
      >
        <div className="mx-auto flex min-h-[calc(100dvh-5rem)] max-w-lg items-center">
          <section className="je-card w-full p-6 text-center sm:p-8">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-status-overdue-bg text-status-overdue-text">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </span>
            <h1 className="je-heading-editorial mt-4 text-2xl">Something went wrong</h1>
            <p className="mt-2 text-sm leading-relaxed text-text-umber">
              Joineazy could not display this screen. Retry, or reset the demo to restore fresh sample data.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={this.handleReset}
                className="rounded-[8px] border border-border-sand bg-surface-white px-4 py-2.5 text-xs font-semibold text-text-ink"
              >
                Reset Demo Data
              </button>
              <button
                type="button"
                onClick={this.handleRetry}
                className="inline-flex items-center justify-center gap-1.5 rounded-[8px] bg-brand-pine px-4 py-2.5 text-xs font-semibold text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </button>
            </div>
          </section>
        </div>
      </main>
    )
  }
}
