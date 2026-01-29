import { useMemo } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

interface HeatmapData {
  school: string;
  schoolId: string;
  grades: Array<{
    grade: string;
    attendance: number;
    criticalPercent: number;
  }>;
}

interface HeatmapProps {
  data: HeatmapData[];
  maxSchools?: number;
  className?: string;
}

function getHeatmapColor(attendance: number): string {
  if (attendance < 75) return 'bg-status-critical';
  if (attendance < 80) return 'bg-status-alert';
  if (attendance < 85) return 'bg-chart-2/60';
  return 'bg-status-ok';
}

export function AttendanceHeatmap({ data, maxSchools = 15, className }: HeatmapProps) {
  const displayData = data.slice(0, maxSchools);
  
  // Get all unique grades
  const allGrades = useMemo(() => {
    const grades = new Set<string>();
    data.forEach(school => {
      school.grades.forEach(g => grades.add(g.grade));
    });
    return Array.from(grades).sort((a, b) => {
      // Sort by grade number
      const numA = parseInt(a.replace(/\D/g, '')) || 0;
      const numB = parseInt(b.replace(/\D/g, '')) || 0;
      return numA - numB;
    });
  }, [data]);

  return (
    <div className={cn('chart-container overflow-x-auto', className)}>
      <h3 className="section-title">Mapa de Calor: Escola × Série/Ano</h3>
      <div className="min-w-[600px]">
        {/* Header */}
        <div className="flex items-center border-b border-border pb-2 mb-2">
          <div className="w-48 text-xs font-medium text-muted-foreground">Escola</div>
          <div className="flex-1 flex">
            {allGrades.map(grade => (
              <div key={grade} className="flex-1 text-center text-xs font-medium text-muted-foreground px-1">
                {grade}
              </div>
            ))}
          </div>
        </div>

        {/* Rows */}
        {displayData.map(school => (
          <div key={school.schoolId} className="flex items-center py-1">
            <div className="w-48 text-xs text-foreground truncate pr-2" title={school.school}>
              {school.school.length > 30 
                ? school.school.substring(0, 27) + '...' 
                : school.school}
            </div>
            <div className="flex-1 flex gap-1">
              {allGrades.map(grade => {
                const gradeData = school.grades.find(g => g.grade === grade);
                if (!gradeData) {
                  return (
                    <div 
                      key={grade} 
                      className="flex-1 h-8 bg-muted/30 rounded"
                    />
                  );
                }
                return (
                  <Tooltip key={grade}>
                    <TooltipTrigger asChild>
                      <div 
                        className={cn(
                          'flex-1 h-8 rounded cursor-pointer transition-opacity hover:opacity-80',
                          getHeatmapColor(gradeData.attendance)
                        )}
                      />
                    </TooltipTrigger>
                    <TooltipContent>
                      <div className="text-xs">
                        <p className="font-medium">{school.school}</p>
                        <p>{grade}</p>
                        <p>Frequência: {gradeData.attendance.toFixed(1)}%</p>
                        <p>Críticos: {gradeData.criticalPercent.toFixed(1)}%</p>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                );
              })}
            </div>
          </div>
        ))}

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 mt-6 pt-4 border-t border-border">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-status-critical" />
            <span className="text-xs text-muted-foreground">&lt; 75%</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-status-alert" />
            <span className="text-xs text-muted-foreground">75-80%</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-chart-2/60" />
            <span className="text-xs text-muted-foreground">80-85%</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-status-ok" />
            <span className="text-xs text-muted-foreground">&gt; 85%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
