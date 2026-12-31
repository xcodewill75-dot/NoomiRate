import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Неизвестная ошибка' };
  }

  componentDidCatch(error: Error): void {
    console.error('NoomiRate UI Error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#070506] text-white p-6">
          <div className="max-w-lg w-full rounded-xl border border-red-500/40 bg-[#120b0d] p-6 space-y-4">
            <h1 className="text-xl font-display font-bold">Произошла ошибка интерфейса</h1>
            <p className="text-sm text-neutral-300 break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-500"
            >
              Перезагрузить
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
