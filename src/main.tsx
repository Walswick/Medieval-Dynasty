const root = document.getElementById('root');

function showStartupError(title: string, detail: unknown) {
  if (!root) return;
  const message = detail instanceof Error ? (detail.stack || detail.message) : String(detail);
  root.innerHTML = '';
  const panel = document.createElement('main');
  panel.style.cssText = 'min-height:100vh;padding:28px;background:#111914;color:#eee9dc;font:14px system-ui,sans-serif;box-sizing:border-box';
  const heading = document.createElement('h2');
  heading.style.cssText = 'color:#d3b77d;font-family:Georgia,serif';
  heading.textContent = title;
  const explanation = document.createElement('p');
  explanation.textContent = 'The game could not finish starting. Your saved game has not been intentionally reset. Please send this error to ChatGPT:';
  const output = document.createElement('pre');
  output.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;background:#1d2a21;border:1px solid #ffffff25;border-radius:8px;padding:14px;color:#f0c7a4';
  output.textContent = message;
  panel.append(heading, explanation, output);
  root.replaceChildren(panel);
}

window.addEventListener('error', event => {
  showStartupError('Medieval Dynasty encountered an error', event.error || event.message);
});
window.addEventListener('unhandledrejection', event => {
  showStartupError('Medieval Dynasty encountered a startup error', event.reason);
});

if (root) {
  root.innerHTML = '<main style="min-height:100vh;display:grid;place-items:center;background:#111914;color:#d3b77d;font:16px system-ui">Starting Medieval Dynasty…</main>';
}

async function startGame() {
  if (!root) throw new Error('The page is missing its #root element.');
  const [ReactModule, ReactDOM, AppModule] = await Promise.all([
    import('react'),
    import('react-dom/client'),
    import('./app')
  ]);
  const React = ReactModule.default;
  class ErrorBoundary extends React.Component<{children: React.ReactNode}, {error: string | null}> {
    state = {error: null as string | null};
    static getDerivedStateFromError(error: Error) {
      return {error: error.stack || error.message || String(error)};
    }
    render() {
      if (this.state.error) {
        return React.createElement('main', {style: {padding: 24, color: '#eee9dc', background: '#111914', minHeight: '100vh'}},
          React.createElement('h2', {style: {color: '#d3b77d'}}, 'Medieval Dynasty could not start'),
          React.createElement('pre', {style: {whiteSpace: 'pre-wrap', overflowWrap: 'anywhere'}}, this.state.error)
        );
      }
      return this.props.children;
    }
  }
  const App = AppModule.default;
  ReactDOM.createRoot(root).render(
    React.createElement(React.StrictMode, null,
      React.createElement(ErrorBoundary, null, React.createElement(App))
    )
  );
}

startGame().catch(error => showStartupError('Medieval Dynasty could not load its game files', error));
