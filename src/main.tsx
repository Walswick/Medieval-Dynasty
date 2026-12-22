import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './app'
import './style.css'

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: string | null }
> {
  state = { error: null as string | null }

  static getDerivedStateFromError(error: Error) {
    return { error: error.message || String(error) }
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 24, color: '#222', background: '#fff', minHeight: '100vh' }}>
          <h2>Medieval Dynasty couldn't start</h2>
          <p>Startup error:</p>
          <pre style={{ whiteSpace: 'pre-wrap' }}>{this.state.error}</pre>
        </div>
      )
    }

    return this.props.children
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
)
