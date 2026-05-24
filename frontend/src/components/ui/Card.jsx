import { cn } from '../../lib/utils';

export function Card({ className, ...props }) {
  return <div className={cn('card p-5', className)} {...props} />;
}

export function CardHeader({ className, title, subtitle, action }) {
  return (
    <div className={cn('flex items-start justify-between mb-4', className)}>
      <div>
        <h3 className="text-base font-semibold text-ink">{title}</h3>
        {subtitle && <p className="text-sm text-subink mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
