import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}
interface State {
  hasError: boolean
  message: string
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // eslint-disable-next-line no-console
    console.error('Route error', error, info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container-page flex min-h-[70vh] items-center justify-center py-16">
          <div className="card max-w-lg p-8 text-center">
            <p className="eyebrow">Something went wrong</p>
            <h1 className="mt-2 text-h2">This page could not be rendered</h1>
            <p className="mt-3 text-small text-muted">
              {this.state.message || 'An unexpected error interrupted the page.'} Nothing you did was lost.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '' })
                  window.location.reload()
                }}
                className="inline-flex h-11 items-center rounded-sm bg-accent px-5 text-small font-medium text-accent-ink"
              >
                Reload the page
              </button>
              <a href="/" className="inline-flex h-11 items-center rounded-sm border border-line px-5 text-small font-medium">
                Back to storefront
              </a>
            </div>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
