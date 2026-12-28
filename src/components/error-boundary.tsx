'use client'

import * as React from 'react'

/**
 * App-wide error boundary. A single thrown render (a bad `new Date`, an
 * `undefined[0]` on a malformed row…) would otherwise blank the entire SPA
 * with no way back except a manual reload.
 */
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: unknown, info: unknown) {
    console.error('[ErrorBoundary]', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen grid place-items-center p-6 text-center bg-background text-foreground">
          <div className="max-w-sm">
            <p className="text-base font-semibold">Something went wrong on this page.</p>
            <p className="mt-1 text-[17px]">
              The rest of the app is fine — reload to continue.
            </p>
            <button
              className="mt-4 inline-flex min-h-12 items-center border-3 border-foreground px-5 text-[17px] font-semibold hover:bg-accent"
              onClick={() => {
                this.setState({ hasError: false })
                if (typeof window !== 'undefined') window.location.reload()
              }}
            >
              Reload
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
