import { DailyPresence } from '@/types/attendance';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface StudentPresenceCalendarProps {
  data: DailyPresence[];
  className?: string;
}

export function StudentPresenceCalendar({ data, className }: StudentPresenceCalendarProps) {
  // Group by week
  const weeks: DailyPresence[][] = [];
  let currentWeek: DailyPresence[] = [];
  
  data.forEach((day, idx) => {
    currentWeek.push(day);
    if ((idx + 1) % 5 === 0 || idx === data.length - 1) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  });

  const getDayColor = (day: DailyPresence): string => {
    if (!day.isSchoolDay) return 'bg-muted/30';
    if (day.present === null) return 'bg-muted/50';
    if (day.present) return 'bg-status-ok';
    if (day.justified) return 'bg-status-alert';
    return 'bg-status-critical';
  };

  return (
    <div className={cn('space-y-3', className)}>
      <h4 className="text-sm font-medium">Últimos 30 Dias Letivos</h4>
      
      <div className="flex flex-wrap gap-2">
        {weeks.map((week, weekIdx) => (
          <div key={weekIdx} className="flex flex-col gap-1">
            <p className="text-xs text-muted-foreground mb-1">Sem {weekIdx + 1}</p>
            <div className="flex gap-1">
              {week.map((day, dayIdx) => (
                <Tooltip key={dayIdx}>
                  <TooltipTrigger asChild>
                    <div 
                      className={cn(
                        'w-6 h-6 rounded cursor-pointer transition-transform hover:scale-110',
                        getDayColor(day)
                      )}
                    />
                  </TooltipTrigger>
                  <TooltipContent>
                    <div className="text-xs">
                      <p className="font-medium">
                        {format(new Date(day.date), "dd 'de' MMM", { locale: ptBR })}
                      </p>
                      <p>
                        {day.present === null 
                          ? 'Sem registro'
                          : day.present 
                            ? 'Presente'
                            : day.justified
                              ? 'Falta justificada'
                              : 'Falta'
                        }
                      </p>
                    </div>
                  </TooltipContent>
                </Tooltip>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 pt-2">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-status-ok" />
          <span className="text-xs text-muted-foreground">Presente</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-status-critical" />
          <span className="text-xs text-muted-foreground">Falta</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-status-alert" />
          <span className="text-xs text-muted-foreground">Justificada</span>
        </div>
      </div>
    </div>
  );
}
