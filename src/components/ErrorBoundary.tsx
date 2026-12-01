import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  /** Rendered instead of the children after an error. */
  fallback: (reset: () => void) => ReactNode;
  /**
   * Called before the boundary retries. React.lazy remembers a rejected import, so callers drop
   * the failed lazy component here (and re-render with a fresh one) for the retry to refetch.
   */
  onReset?: () => void;
  children: ReactNode;
}

/**
 * Contains failures of one lesson region (a lazy chunk that fails to load after a redeploy,
 * or an engine exception) so the rest of the page keeps working.
 */
export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Lesson region failed:', error, info.componentStack);
  }

  render() {
    return this.state.failed
      ? this.props.fallback(() => {
          this.props.onReset?.();
          this.setState({ failed: false });
        })
      : this.props.children;
  }
}
