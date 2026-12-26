import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { hasError: boolean; message: string }

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' }
  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'An unexpected rendering error occurred.' }
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('SOURCE application rendering error:', error, info.componentStack)
  }
  render() {
    if (this.state.hasError) return <main className="fatal-error" role="alert">
      <div className="fatal-error-card"><img src="/source-logo.webp" alt="SOURCE" />
        <p className="fatal-kicker">SOURCE WEBSITE</p><h1>Something went wrong</h1>
        <p>The page encountered an unexpected error. Your saved website data has not been changed.</p>
        <details><summary>Technical details</summary><code>{this.state.message}</code></details>
        <button onClick={() => window.location.reload()}>Reload website</button>
      </div>
    </main>
    return this.props.children
  }
}
