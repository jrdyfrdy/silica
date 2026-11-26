import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo });
    if (typeof console !== 'undefined' && console.error) {
      console.error('[SILICA ErrorBoundary]', error, errorInfo);
    }
  }

  handleReload = () => {
    if (typeof this.props.onReload === 'function') {
      this.props.onReload();
      return;
    }
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  handleRetry = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { error, errorInfo } = this.state;
    const errorTitle = error?.name || 'RuntimeError';
    const rawMessage = error?.message || 'An unexpected rendering error occurred in the active silicon workbench.';
    const summary = rawMessage.length > 260 ? `${rawMessage.slice(0, 260)}…` : rawMessage;
    const firstStackFrame = errorInfo?.componentStack
      ? errorInfo.componentStack
          .split('\n')
          .map((l) => l.trim())
          .find(Boolean)
      : null;

    return (
      <div
        role="alert"
        aria-live="assertive"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 100,
          display: 'grid',
          placeItems: 'center',
          padding: 24,
          background:
            'radial-gradient(ellipse 68% 60% at 50% 42%, rgba(28, 36, 46, 0.55) 0%, rgba(11, 14, 19, 0.96) 72%, #0b0e13 100%)',
          color: 'var(--text-primary, #eef3f8)',
          fontFamily: 'var(--font-sans, Inter, system-ui, sans-serif)',
        }}
      >
        <section
          id="error-boundary-fallback"
          className="glass-surface"
          style={{
            width: 'min(480px, 100%)',
            padding: '24px 26px',
            borderRadius: 'var(--radius-lg, 16px)',
            pointerEvents: 'auto',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              marginBottom: 14,
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                display: 'grid',
                placeItems: 'center',
                background: 'rgba(245, 158, 66, 0.14)',
                border: '1px solid rgba(245, 158, 66, 0.34)',
                color: '#f59e42',
                flexShrink: 0,
              }}
            >
              <AlertTriangle size={18} strokeWidth={2} />
            </span>

            <div>
              <div
                className="mono"
                style={{
                  fontSize: 10.5,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: 'var(--accent-copper, #e08a4b)',
                  marginBottom: 2,
                }}
              >
                SILICA · CLEANROOM RECOVERY
              </div>
              <h1
                style={{
                  fontFamily: 'var(--font-display, "Space Grotesk", system-ui, sans-serif)',
                  fontSize: 18,
                  fontWeight: 700,
                  letterSpacing: '-0.02em',
                  color: 'var(--text-primary, #eef3f8)',
                  margin: 0,
                }}
              >
                Simulation Viewport Interrupted
              </h1>
            </div>
          </div>

          <p
            style={{
              fontSize: 13.5,
              lineHeight: 1.56,
              color: 'var(--text-secondary, #a3b0be)',
              marginBottom: 14,
            }}
          >
            A render exception occurred while updating the active silicon instrument or 3D stage.
            Your SkyWater 130nm bootcamp progress remains saved locally.
          </p>

          <div
            className="mono"
            style={{
              padding: '11px 13px',
              borderRadius: 'var(--radius-md, 12px)',
              background: 'rgba(7, 9, 13, 0.86)',
              border: '1px solid var(--hairline, rgba(255, 255, 255, 0.085))',
              marginBottom: 18,
              userSelect: 'text',
            }}
          >
            <div
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: '#f59e42',
                marginBottom: 4,
              }}
            >
              {errorTitle}
            </div>
            <div
              style={{
                fontSize: 11.5,
                lineHeight: 1.48,
                color: '#cfe0ef',
                wordBreak: 'break-word',
              }}
            >
              {summary}
            </div>
            {firstStackFrame && (
              <div
                style={{
                  marginTop: 6,
                  paddingTop: 6,
                  borderTop: '1px solid rgba(255, 255, 255, 0.07)',
                  fontSize: 10.5,
                  color: 'var(--text-muted, #6b7988)',
                }}
              >
                {firstStackFrame}
              </div>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <button
              id="btn-reload-studio"
              type="button"
              className="btn-primary"
              onClick={this.handleReload}
            >
              <RotateCcw size={14} strokeWidth={2.2} />
              <span>Reload Studio</span>
            </button>

            <button
              id="btn-retry-viewport"
              type="button"
              className="btn-secondary"
              onClick={this.handleRetry}
            >
              <span>Try Recover</span>
            </button>
          </div>
        </section>
      </div>
    );
  }
}

export default ErrorBoundary;
