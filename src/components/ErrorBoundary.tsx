import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Une erreur inattendue est survenue.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8F8] text-[#141417] flex items-center justify-center px-6">
          <div className="max-w-lg w-full bg-white border border-black/10 p-8 text-center">
            <p className="text-xs uppercase tracking-[0.2em] text-[#A6802E] mb-3">
              Boutique Ino
            </p>
            <h1 className="font-display text-3xl font-semibold mb-3">
              Une interruption est survenue
            </h1>
            <p className="text-sm text-[#141417]/70 mb-6 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-[#141417] text-white text-sm font-medium hover:bg-[#2A2A32] transition-colors"
            >
              Actualiser la page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
