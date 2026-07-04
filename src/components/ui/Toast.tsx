import { useEffect, useState } from 'react';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info';

interface ToastProps {
  message: string;
  type: ToastType;
  onClose: () => void;
}

export function Toast({ message, type, onClose }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const icons = {
    success: <CheckCircle className="text-success" size={20} />,
    error: <AlertCircle className="text-danger" size={20} />,
    info: <Info className="text-accent" size={20} />,
  };

  const bgColors = {
    success: 'border-success/30',
    error: 'border-danger/30',
    info: 'border-accent/30',
  };

  return (
    <div
      className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 bg-elevated rounded-xl border ${bgColors[type]} shadow-lg animate-slide-in`}
    >
      {icons[type]}
      <span className="text-sm text-text-primary">{message}</span>
      <button
        onClick={onClose}
        className="text-text-secondary hover:text-text-primary transition-smooth ml-2"
      >
        <X size={16} />
      </button>
    </div>
  );
}

interface ToastController {
  show: (message: string, type: ToastType) => void;
}

let toastController: ToastController | null = null;

export function useToast(): ToastController {
  const [, forceUpdate] = useState(0);

  useEffect(() => {
    toastController = {
      show: () => forceUpdate((n) => n + 1),
    };
    return () => {
      toastController = null;
    };
  }, []);

  return {
    show: (message: string, type: ToastType) => {
      if (toastController) {
        toastController.show(message, type);
      }
    },
  };
}

export function ToastContainer({ toasts, removeToast }: { toasts: { id: string; message: string; type: ToastType }[]; removeToast: (id: string) => void }) {
  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3">
      {toasts.map((toast) => (
        <Toast key={toast.id} message={toast.message} type={toast.type} onClose={() => removeToast(toast.id)} />
      ))}
    </div>
  );
}
