import { cn } from '../lib/utils';
import { formatMoney } from '../lib/utils';

export function StatCard({ icon: Icon, label, value, accent = 'brand', sub, currency, suffix }) {
  const accents = {
    brand: 'bg-brand/10 text-brand',
    success: 'bg-success/10 text-success',
    warn: 'bg-warn/10 text-warn',
    danger: 'bg-danger/10 text-danger',
  };
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-subink">{label}</p>
        {Icon && (
          <div className={cn('size-9 rounded-xl flex items-center justify-center', accents[accent])}>
            <Icon className="size-4" />
          </div>
        )}
      </div>
      <p className="text-2xl font-bold mt-2 tracking-tight">
        {currency ? formatMoney(value, currency) : value}
        {suffix && <span className="text-subink text-base ml-1">{suffix}</span>}
      </p>
      {sub && <p className="text-xs text-subink mt-1">{sub}</p>}
    </div>
  );
}
