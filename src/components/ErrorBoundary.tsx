import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected error.' };
  }

  componentDidCatch(error: Error): void {
    console.error('ARHOT ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center p-6">
          <div className="glass-surface-strong max-w-md rounded-3xl p-7 text-center">
            <h1 className="font-display text-2xl font-extrabold text-[#2D0A31]">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-[#5C2563]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-neon-primary mt-5 rounded-xl px-5 py-2.5 text-sm font-bold"
            >
              Reload ARHOT
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
