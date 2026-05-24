import { Inbox } from 'lucide-react';

export function Empty({ title = 'Nothing here yet', subtitle, action }) {
  return (
    <div className="text-center py-10">
      <div className="inline-flex items-center justify-center size-12 rounded-full bg-muted mb-3">
        <Inbox className="size-6 text-subink" />
      </div>
      <p className="font-medium">{title}</p>
      {subtitle && <p className="text-sm text-subink mt-1">{subtitle}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
