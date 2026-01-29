import { useAppContext } from '@/contexts/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Calendar, Filter, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface GlobalFiltersProps {
  showAttendanceType?: boolean;
  className?: string;
}

export function GlobalFilters({ showAttendanceType = true, className }: GlobalFiltersProps) {
  const { filters, setFilters } = useAppContext();

  const resetFilters = () => {
    setFilters({
      year: 2025,
      startDate: '2025-02-03',
      endDate: '2025-11-28',
      gradeLevel: 'all',
      shift: 'all',
      attendanceType: 'daily',
      enrollmentStatus: 'active',
    });
  };

  return (
    <div className={cn('filter-bar', className)}>
      <div className="flex flex-wrap items-end gap-3 flex-1">
        {/* Year */}
        <div className="space-y-1.5">
          <Label className="text-xs">Ano Letivo</Label>
          <Select
            value={filters.year.toString()}
            onValueChange={(v) => setFilters(f => ({ ...f, year: parseInt(v) }))}
          >
            <SelectTrigger className="w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-card">
              <SelectItem value="2025">2025</SelectItem>
              <SelectItem value="2024">2024</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Date range */}
        <div className="space-y-1.5">
          <Label className="text-xs">Período</Label>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Calendar className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters(f => ({ ...f, startDate: e.target.value }))}
                className="pl-9 w-36"
              />
            </div>
            <span className="text-muted-foreground">a</span>
            <Input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters(f => ({ ...f, endDate: e.target.value }))}
              className="w-36"
            />
          </div>
        </div>

        {/* Grade Level */}
        <div className="space-y-1.5">
          <Label className="text-xs">Etapa</Label>
          <Select
            value={filters.gradeLevel}
            onValueChange={(v) => setFilters(f => ({ ...f, gradeLevel: v as any }))}
          >
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-card">
              <SelectItem value="all">Todas</SelectItem>
              <SelectItem value="EI">Ed. Infantil</SelectItem>
              <SelectItem value="Fund I">Fund. I</SelectItem>
              <SelectItem value="Fund II">Fund. II</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Shift */}
        <div className="space-y-1.5">
          <Label className="text-xs">Turno</Label>
          <Select
            value={filters.shift}
            onValueChange={(v) => setFilters(f => ({ ...f, shift: v as any }))}
          >
            <SelectTrigger className="w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-card">
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="Manhã">Manhã</SelectItem>
              <SelectItem value="Tarde">Tarde</SelectItem>
              <SelectItem value="Noite">Noite</SelectItem>
              <SelectItem value="Integral">Integral</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Attendance Type */}
        {showAttendanceType && (
          <div className="space-y-1.5">
            <Label className="text-xs">Apuração</Label>
            <Select
              value={filters.attendanceType}
              onValueChange={(v) => setFilters(f => ({ ...f, attendanceType: v as any }))}
            >
              <SelectTrigger className="w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-card">
                <SelectItem value="daily">Por Dia</SelectItem>
                <SelectItem value="class">Por Aula</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <Button variant="ghost" size="sm" onClick={resetFilters} className="text-muted-foreground">
        <X className="h-4 w-4 mr-1" />
        Limpar
      </Button>
    </div>
  );
}
