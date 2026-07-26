import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[Luminia App Crash Captured]:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-slate-900 border border-white/10 rounded-3xl p-8 shadow-2xl text-center space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mx-auto shadow-inner">
              <AlertTriangle size={32} />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-black uppercase tracking-tight text-white font-display">
                Something Went Wrong
              </h2>
              <p className="text-xs text-slate-400 font-medium leading-relaxed">
                Luminia encountered an unexpected client runtime error.
              </p>
            </div>

            {this.state.error && (
              <div className="p-4 bg-black/40 border border-white/5 rounded-2xl text-left font-mono text-[10px] text-rose-300 break-words max-h-32 overflow-y-auto">
                {this.state.error.toString()}
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => window.location.reload()}
                className="flex-1 py-3 px-4 bg-primary-accent hover:bg-primary-accent/90 text-white font-black uppercase tracking-widest text-[10px] rounded-xl transition-all shadow-lg shadow-primary-accent/20 flex items-center justify-center gap-2"
              >
                <RefreshCw size={14} /> Reload App
              </button>
              <a
                href="/"
                className="py-3 px-4 bg-white/5 hover:bg-white/10 text-slate-300 font-black uppercase tracking-widest text-[10px] rounded-xl transition-all border border-white/10 flex items-center justify-center gap-2"
              >
                <Home size={14} /> Home
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
