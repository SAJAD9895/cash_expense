import { cn } from '../../lib/utils';

export function Input({ className, label, error, ...props }) {
  return (
    <div>
      {label && <label className="label">{label}</label>}
      <input className={cn('input', className)} {...props} />
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}

export function Select({ className, label, children, ...props }) {
  return (
    <div>
      {label && <label className="label">{label}</label>}
      <select className={cn('input', className)} {...props}>
        {children}
      </select>
    </div>
  );
}

export function Textarea({ className, label, ...props }) {
  return (
    <div>
      {label && <label className="label">{label}</label>}
      <textarea className={cn('input min-h-[80px]', className)} {...props} />
    </div>
  );
}
