import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Something went wrong.' };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught application error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F6F7F4] dark:bg-[#0B1210] px-6 text-center">
          <div className="max-w-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] rounded-2xl p-8">
            <h1 className="font-display text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
              Display Interrupted
            </h1>
            <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-5 py-2.5 rounded-lg bg-[#0D6E4C] hover:bg-[#0B5A3E] text-white text-sm font-medium transition-colors"
            >
              Reload Scoreboard
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
