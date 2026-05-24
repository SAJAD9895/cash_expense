import { create } from 'zustand';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';

let id = 0;
export const useToast = create((set, get) => ({
  toasts: [],
  show(toast) {
    const t = { id: ++id, type: 'info', duration: 3500, ...toast };
    set({ toasts: [...get().toasts, t] });
    setTimeout(() => get().dismiss(t.id), t.duration);
    return t.id;
  },
  dismiss(toastId) {
    set({ toasts: get().toasts.filter((x) => x.id !== toastId) });
  },
}));

export const toast = {
  success: (title, message) => useToast.getState().show({ type: 'success', title, message }),
  warning: (title, message) => useToast.getState().show({ type: 'warning', title, message, duration: 5000 }),
  error: (title, message) => useToast.getState().show({ type: 'error', title, message, duration: 5000 }),
  info: (title, message) => useToast.getState().show({ type: 'info', title, message }),
};

const ICONS = {
  success: CheckCircle2,
  warning: AlertTriangle,
  error: AlertCircle,
  info: Info,
};
const COLORS = {
  success: 'text-success',
  warning: 'text-warn',
  error: 'text-danger',
  info: 'text-brand',
};

export function ToastViewport() {
  const toasts = useToast((s) => s.toasts);
  const dismiss = useToast((s) => s.dismiss);
  return (
    <div className="fixed top-4 right-4 z-[60] flex flex-col gap-2 max-w-sm">
      {toasts.map((t) => {
        const Icon = ICONS[t.type];
        return (
          <div key={t.id} className="card p-3 flex items-start gap-3 animate-in">
            <Icon className={`size-5 mt-0.5 ${COLORS[t.type]}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">{t.title}</p>
              {t.message && <p className="text-xs text-subink mt-0.5">{t.message}</p>}
            </div>
            <button onClick={() => dismiss(t.id)} className="text-subink hover:text-ink">
              <X className="size-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

// Browser notification helper
export function notifyBrowser(title, body) {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    new Notification(title, { body });
  }
}

export function ensureNotificationPermission() {
  if (!('Notification' in window)) return Promise.resolve('unsupported');
  if (Notification.permission === 'default') return Notification.requestPermission();
  return Promise.resolve(Notification.permission);
}

