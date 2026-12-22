import { Component, type ErrorInfo, type ReactNode } from 'react';

type Props = {
  children: ReactNode;
};

type State = {
  failed: boolean;
};

/**
 * Keeps an unavailable lazy-loaded scene from taking down the entire game.
 * The player can retry after the network or browser cache recovers; game state
 * is still autosaved independently by App.
 */
export default class SceneErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('THE MOTEL scene failed to render', error, info);
  }

  render(): ReactNode {
    if (this.state.failed) {
      return (
        <main className="shell">
          <section
            role="alert"
            style={{
              minHeight: '75dvh',
              display: 'grid',
              placeItems: 'center',
              padding: '32px 22px',
              color: '#e7dfce',
              background: '#10110f',
              textAlign: 'center'
            }}
          >
            <div style={{ maxWidth: 360 }}>
              <small style={{ letterSpacing: '0.18em', color: '#b59a6b' }}>ROUTE 9 · SIGNAL LOST</small>
              <h1 style={{ margin: '18px 0 10px', fontFamily: 'Georgia, serif', fontWeight: 500 }}>Сцена не загрузилась</h1>
              <p style={{ margin: '0 0 22px', color: '#b8b2a5', lineHeight: 1.6 }}>
                Соединение могло прерваться во время загрузки локации. Текущее прохождение сохраняется отдельно. Перезагрузи игру, чтобы повторить загрузку сцены.
              </p>
              <button
                className="primary"
                onClick={() => window.location.reload()}
                style={{ minHeight: 46, padding: '0 22px' }}
              >
                Повторить загрузку
              </button>
            </div>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}
