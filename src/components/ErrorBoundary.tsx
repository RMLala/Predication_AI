import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || "Une erreur inattendue s'est produite.",
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Chaire ErrorBoundary:', error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      let friendly = "Un imprévu technique a interrompu l'affichage.";
      try {
        const parsed = JSON.parse(this.state.errorMessage) as { error?: string };
        if (parsed?.error) {
          friendly = parsed.error.includes('Missing or insufficient permissions')
            ? "Accès refusé par les règles de sécurité. Vérifiez que vous êtes connecté avec un compte vérifié."
            : parsed.error;
        }
      } catch {
        friendly = this.state.errorMessage || friendly;
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] dark:bg-[#0D1117] px-6 py-12">
          <div className="max-w-md w-full bg-white dark:bg-[#141921] border border-[#E2E6EB] dark:border-[#232B36] rounded-xl p-8 text-center">
            <h1 className="font-display text-2xl font-medium text-[#14171A] dark:text-[#E8EDF2] mb-3">
              Impossible de charger l'atelier
            </h1>
            <p className="text-sm text-[#525C68] dark:text-[#98A4B3] leading-relaxed mb-6">
              {friendly}
            </p>
            <button
              onClick={this.handleReload}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7DA3D6] dark:text-[#0D1117] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Recharger l'application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
