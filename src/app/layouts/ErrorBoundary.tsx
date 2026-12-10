import { AlertTriangle, Home, RotateCcw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from '../../components/ui/Button';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import { UvoraEmblem } from '../../components/ui/UvoraBrand';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Application-level React Error Boundary providing a calm recovery UI
 * if an unexpected runtime rendering error occurs on any route.
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error('UVORA ErrorBoundary caught an error:', error, errorInfo);
    }
  }

  private handleReset = () => {
    this.setState({ hasError: false });
  };

  private handleGoHome = () => {
    this.setState({ hasError: false });
    window.location.assign('/');
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[#F1F5FB] dark:bg-[#060811] text-[#0A1124] dark:text-[#F8FAFC]">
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
            Something interrupted this view
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            UVORA hit an unexpected display error. Your local browser preferences
            are unaffected—try recovering this view or returning home.
          </p>

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <Button
              variant="primary"
              className="w-full sm:w-auto rounded-full"
              onClick={this.handleReset}
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Try Again</span>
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
