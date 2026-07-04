import { CheckCircle, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { useToastStore, type ToastType } from '../store/useToastStore';

export function ToastProvider() {
  const { toasts, removeToast } = useToastStore();

  const getIcon = (type: ToastType) => {
    const icons: Record<ToastType, JSX.Element> = {
      success: <CheckCircle className="w-5 h-5 text-success flex-shrink-0" />,
      error: <AlertCircle className="w-5 h-5 text-danger flex-shrink-0" />,
      info: <Info className="w-5 h-5 text-accent flex-shrink-0" />,
      warning: <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0" />,
    };
    return icons[type];
  };

  const getBgColor = (type: ToastType) => {
    const colors: Record<ToastType, string> = {
      success: 'bg-success/10 border-success/30',
      error: 'bg-danger/10 border-danger/30',
      info: 'bg-accent/10 border-accent/30',
      warning: 'bg-warning/10 border-warning/30',
    };
    return colors[type];
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`flex items-center gap-3 px-4 py-3 rounded-lg border ${getBgColor(
            toast.type
          )} shadow-lg pointer-events-auto animate-slide-in`}
        >
          {getIcon(toast.type)}
          <span className="text-sm text-text-primary flex-1">{toast.message}</span>
          <button
            onClick={() => removeToast(toast.id)}
            className="text-text-secondary hover:text-text-primary transition-colors flex-shrink-0"
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
