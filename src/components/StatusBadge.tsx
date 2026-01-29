import { AttendanceStatus } from '@/types/attendance';
import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status: AttendanceStatus;
  showLabel?: boolean;
  size?: 'sm' | 'md';
}

const statusConfig = {
  ok: {
    label: 'OK',
    className: 'status-badge-ok',
  },
  alert: {
    label: 'Alerta',
    className: 'status-badge-alert',
  },
  critical: {
    label: 'Crítico',
    className: 'status-badge-critical',
  },
};

export function StatusBadge({ status, showLabel = true, size = 'sm' }: StatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <span className={cn(
      config.className,
      size === 'md' && 'px-3 py-1 text-sm'
    )}>
      {showLabel ? config.label : null}
    </span>
  );
}
