import { AlertTriangle, Home, RefreshCw, RotateCcw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from '../../components/ui/Button';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import { UvoraEmblem } from '../../components/ui/UvoraBrand';
import {
  formatSafeErrorDiagnostics,
  isChunkLoadError,
} from '../chunkRecovery';

interface ErrorBoundaryProps {
  children: ReactNode;
  /** Resets the boundary cleanly whenever this key changes (e.g., active route pathname). */
  resetKey?: string;
  /** 'fullscreen' for the root safety net, 'route' when nested inside AppShell. */
  variant?: 'fullscreen' | 'route';
}

interface ErrorBoundaryState {
  hasError: boolean;
  isChunkError: boolean;
  diagnosticCode: string | null;
}

const INITIAL_STATE: ErrorBoundaryState = {
  hasError: false,
  isChunkError: false,
  diagnosticCode: null,
};

/**
 * Application- and route-level React Error Boundary providing calm recovery UI,
 * automatic recovery on route changes, full reload recovery for stale lazy chunks,
 * and privacy-safe production error diagnostics.
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { ...INITIAL_STATE };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const chunkError = isChunkLoadError(error);
    const diagnostics = formatSafeErrorDiagnostics(error, {
      source: 'ErrorBoundary',
      isChunkError: chunkError,
    });
    return {
      hasError: true,
      isChunkError: chunkError,
      diagnosticCode: diagnostics.code,
    };
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (
      this.state.hasError &&
      this.props.resetKey !== undefined &&
      prevProps.resetKey !== this.props.resetKey
    ) {
      this.setState({ ...INITIAL_STATE });
    }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const diagnostics = formatSafeErrorDiagnostics(error, {
      source: this.props.variant === 'route' ? 'RouteErrorBoundary' : 'RootErrorBoundary',
      isChunkError: isChunkLoadError(error),
    });
    console.error('[UVORA ErrorBoundary]', diagnostics);
    if (import.meta.env.DEV) {
      console.error('[UVORA ErrorBoundary Detail]', error, errorInfo);
    }
  }

  private handleReset = () => {
    // Rejected React.lazy() promises stay cached in module memory; a clean reload
    // is required to fetch the updated asset manifest and fresh chunk bundle.
    if (this.state.isChunkError) {
      window.location.reload();
      return;
    }
    this.setState({ ...INITIAL_STATE });
  };

  private handleGoHome = () => {
    this.setState({ ...INITIAL_STATE });
    window.location.assign('/');
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isRouteVariant = this.props.variant === 'route';
    const isChunk = this.state.isChunkError;
    const containerClass = isRouteVariant
      ? 'min-h-[60vh] flex items-center justify-center px-2 py-10 text-[#0A1124] dark:text-[#F8FAFC]'
      : 'min-h-screen flex items-center justify-center px-4 py-12 bg-[#F1F5FB] dark:bg-[#060811] text-[#0A1124] dark:text-[#F8FAFC]';

    return (
      <div className={containerClass} role="alert" aria-live="assertive">
        <SurfaceCard
          variant="solid"
          accentEdge="aurora"
          className="w-full max-w-md p-6 sm:p-8 text-center"
        >
          <div className="flex justify-center mb-4">
            <UvoraEmblem size={36} />
          </div>

          <div className="mx-auto w-12 h-12 rounded-[16px] border border-red-500/25 bg-red-100/90 dark:bg-red-500/18 flex items-center justify-center mb-4 text-red-700 dark:text-red-300">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>

          <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0A1124] dark:text-white">
            {isChunk
              ? 'This view needs a fresh reload'
              : 'Something interrupted this view'}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {isChunk
              ? 'A newer version of UVORA may be available or a script failed to load. Reload to fetch the latest view—your local preferences are unaffected.'
              : 'UVORA hit an unexpected display error. Your local browser preferences are unaffected—try recovering this view or returning home.'}
          </p>

          {this.state.diagnosticCode && (
            <p className="mt-2.5 text-[11px] font-mono tracking-wide text-slate-500 dark:text-slate-400">
              Diagnostic code: {this.state.diagnosticCode}
            </p>
          )}

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <Button
              variant="primary"
              className="w-full sm:w-auto rounded-full"
              onClick={this.handleReset}
            >
              {isChunk ? (
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
              ) : (
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{isChunk ? 'Reload View' : 'Try Again'}</span>
            </Button>
            <Button
              variant="secondary"
              className="w-full sm:w-auto rounded-full"
              onClick={this.handleGoHome}
            >
              <Home className="w-4 h-4" aria-hidden="true" />
              <span>Return Home</span>
            </Button>
          </div>
        </SurfaceCard>
      </div>
    );
  }
}
