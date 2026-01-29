import { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { HelpCircle } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: ReactNode;
  trend?: {
    value: number;
    label: string;
  };
  variant?: 'default' | 'ok' | 'alert' | 'critical';
  tooltip?: string;
  className?: string;
}

export function KPICard({ 
  title, 
  value, 
  subtitle, 
  icon,
  trend,
  variant = 'default',
  tooltip,
  className 
}: KPICardProps) {
  return (
    <div className={cn(
      'kpi-card animate-fade-in',
      variant === 'ok' && 'border-status-ok/30 bg-status-ok-bg',
      variant === 'alert' && 'border-status-alert/30 bg-status-alert-bg',
      variant === 'critical' && 'border-status-critical/30 bg-status-critical-bg',
      className
    )}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <p className={cn(
              'kpi-label',
              variant === 'ok' && 'text-status-ok',
              variant === 'alert' && 'text-status-alert',
              variant === 'critical' && 'text-status-critical',
            )}>
              {title}
            </p>
            {tooltip && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p className="text-xs">{tooltip}</p>
                </TooltipContent>
              </Tooltip>
            )}
          </div>
          <p className={cn(
            'kpi-value mt-1',
            variant === 'ok' && 'text-status-ok',
            variant === 'alert' && 'text-status-alert',
            variant === 'critical' && 'text-status-critical',
          )}>
            {value}
          </p>
          {subtitle && (
            <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
          )}
          {trend && (
            <p className={cn(
              'text-xs mt-2',
              trend.value >= 0 ? 'text-status-ok' : 'text-status-critical'
            )}>
              {trend.value >= 0 ? '↑' : '↓'} {Math.abs(trend.value).toFixed(1)}% {trend.label}
            </p>
          )}
        </div>
        {icon && (
          <div className={cn(
            'p-2 rounded-lg',
            variant === 'default' && 'bg-primary/10 text-primary',
            variant === 'ok' && 'bg-status-ok/20 text-status-ok',
            variant === 'alert' && 'bg-status-alert/20 text-status-alert',
            variant === 'critical' && 'bg-status-critical/20 text-status-critical',
          )}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
