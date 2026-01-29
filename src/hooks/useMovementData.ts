import { useMemo } from 'react';
import { 
  MovementFilterState, 
  MovementStats, 
  SchoolMovementStats,
  TimeSeriesMovement,
  MovementHeatmapCell,
  EnrollmentEventType
} from '@/types/ieducar';
import { getEnrollmentEvents } from '@/data/ieducarGenerator';
import { getStudents, getClasses } from '@/data/seedGenerator';
import { schools, getSchoolById } from '@/data/schools';
import { 
  format, 
  parseISO, 
  startOfWeek, 
  endOfWeek, 
  startOfMonth, 
  endOfMonth,
  eachWeekOfInterval,
  eachMonthOfInterval,
  isWithinInterval
} from 'date-fns';
import { ptBR } from 'date-fns/locale';

export function useMovementData(filters: MovementFilterState) {
  const events = useMemo(() => getEnrollmentEvents(), []);
  const students = useMemo(() => getStudents(), []);
  const classes = useMemo(() => getClasses(), []);
  
  // Build class lookup
  const classMap = useMemo(() => new Map(classes.map(c => [c.id, c])), [classes]);
  
  // Filter events
  const filteredEvents = useMemo(() => {
    return events.filter(e => {
      // Date filter
      if (e.date < filters.startDate || e.date > filters.endDate) return false;
      
      // School filter
      if (filters.schoolId && e.schoolId !== filters.schoolId) return false;
      
      // District filter
      if (filters.district) {
        const school = getSchoolById(e.schoolId);
        if (!school || school.district !== filters.district) return false;
      }
      
      // Grade level filter
      if (filters.gradeLevel !== 'all') {
        const cls = classMap.get(e.classId);
        if (!cls || cls.gradeLevel !== filters.gradeLevel) return false;
      }
      
      // Shift filter
      if (filters.shift !== 'all') {
        const cls = classMap.get(e.classId);
        if (!cls || cls.shift !== filters.shift) return false;
      }
      
      // Grade filter
      if (filters.grade) {
        const cls = classMap.get(e.classId);
        if (!cls || cls.grade !== filters.grade) return false;
      }
      
      return true;
    });
  }, [events, filters, classMap]);
  
  // Calculate base matriculas (active at start of period)
  const baseMatriculas = useMemo(() => {
    // Count entries before start date
    const entriesBeforeStart = events.filter(e => 
      e.date < filters.startDate && 
      e.eventType === 'ENTRADA' &&
      (filters.schoolId ? e.schoolId === filters.schoolId : true) &&
      (filters.district ? getSchoolById(e.schoolId)?.district === filters.district : true)
    ).length;
    
    const exitsBeforeStart = events.filter(e => 
      e.date < filters.startDate && 
      ['TRANSFERENCIA', 'CANCELAMENTO', 'ABANDONO'].includes(e.eventType) &&
      (filters.schoolId ? e.schoolId === filters.schoolId : true) &&
      (filters.district ? getSchoolById(e.schoolId)?.district === filters.district : true)
    ).length;
    
    return Math.max(1, entriesBeforeStart - exitsBeforeStart);
  }, [events, filters]);
  
  // Overall stats
  const overallStats = useMemo((): MovementStats => {
    const countByType = (type: EnrollmentEventType) => {
      if (filters.mode === 'unique_students') {
        const unique = new Set(filteredEvents.filter(e => e.eventType === type).map(e => e.studentId));
        return unique.size;
      }
      return filteredEvents.filter(e => e.eventType === type).length;
    };
    
    const entradas = countByType('ENTRADA');
    const transferencias = countByType('TRANSFERENCIA');
    const cancelamentos = countByType('CANCELAMENTO');
    const abandono = countByType('ABANDONO');
    const conclusao = countByType('CONCLUSAO');
    
    const saidas = transferencias + cancelamentos + abandono;
    const saldo = entradas - saidas;
    
    return {
      entradas,
      transferencias,
      cancelamentos,
      abandono,
      conclusao,
      saidas,
      saldo,
      baseMatriculas,
      taxaTransferencia: baseMatriculas > 0 ? (transferencias / baseMatriculas) * 100 : 0,
      taxaAbandono: baseMatriculas > 0 ? (abandono / baseMatriculas) * 100 : 0,
      taxaCancelamento: baseMatriculas > 0 ? (cancelamentos / baseMatriculas) * 100 : 0,
    };
  }, [filteredEvents, filters.mode, baseMatriculas]);
  
  // School-level stats
  const schoolStats = useMemo((): SchoolMovementStats[] => {
    const statsMap = new Map<string, {
      entradas: number;
      transferencias: number;
      cancelamentos: number;
      abandono: number;
      conclusao: number;
      studentIds: Set<string>;
    }>();
    
    filteredEvents.forEach(e => {
      const stats = statsMap.get(e.schoolId) || {
        entradas: 0,
        transferencias: 0,
        cancelamentos: 0,
        abandono: 0,
        conclusao: 0,
        studentIds: new Set(),
      };
      
      if (filters.mode === 'unique_students') {
        if (!stats.studentIds.has(e.studentId)) {
          stats.studentIds.add(e.studentId);
          stats[e.eventType.toLowerCase() as keyof typeof stats]++;
        }
      } else {
        switch (e.eventType) {
          case 'ENTRADA': stats.entradas++; break;
          case 'TRANSFERENCIA': stats.transferencias++; break;
          case 'CANCELAMENTO': stats.cancelamentos++; break;
          case 'ABANDONO': stats.abandono++; break;
          case 'CONCLUSAO': stats.conclusao++; break;
        }
      }
      
      statsMap.set(e.schoolId, stats);
    });
    
    return Array.from(statsMap.entries()).map(([schoolId, stats]) => {
      const school = getSchoolById(schoolId);
      const saidas = stats.transferencias + stats.cancelamentos + stats.abandono;
      const saldo = stats.entradas - saidas;
      
      // Estimate base for this school
      const schoolBase = Math.max(1, Math.floor(baseMatriculas / schools.length));
      
      return {
        schoolId,
        schoolName: school?.name || '',
        district: school?.district || '',
        entradas: stats.entradas,
        transferencias: stats.transferencias,
        cancelamentos: stats.cancelamentos,
        abandono: stats.abandono,
        conclusao: stats.conclusao,
        saidas,
        saldo,
        baseMatriculas: schoolBase,
        taxaTransferencia: schoolBase > 0 ? (stats.transferencias / schoolBase) * 100 : 0,
        taxaAbandono: schoolBase > 0 ? (stats.abandono / schoolBase) * 100 : 0,
        taxaCancelamento: schoolBase > 0 ? (stats.cancelamentos / schoolBase) * 100 : 0,
      };
    });
  }, [filteredEvents, filters.mode, baseMatriculas]);
  
  // Time series data
  const timeSeries = useMemo((): TimeSeriesMovement[] => {
    const startDate = parseISO(filters.startDate);
    const endDate = parseISO(filters.endDate);
    
    const periods = filters.groupBy === 'week'
      ? eachWeekOfInterval({ start: startDate, end: endDate }, { weekStartsOn: 1 })
      : eachMonthOfInterval({ start: startDate, end: endDate });
    
    return periods.map(periodStart => {
      const periodEnd = filters.groupBy === 'week'
        ? endOfWeek(periodStart, { weekStartsOn: 1 })
        : endOfMonth(periodStart);
      
      const periodEvents = filteredEvents.filter(e => {
        const eventDate = parseISO(e.date);
        return isWithinInterval(eventDate, { start: periodStart, end: periodEnd });
      });
      
      const entradas = periodEvents.filter(e => e.eventType === 'ENTRADA').length;
      const transferencias = periodEvents.filter(e => e.eventType === 'TRANSFERENCIA').length;
      const cancelamentos = periodEvents.filter(e => e.eventType === 'CANCELAMENTO').length;
      const abandono = periodEvents.filter(e => e.eventType === 'ABANDONO').length;
      
      const periodLabel = filters.groupBy === 'week'
        ? `${format(periodStart, 'dd/MM', { locale: ptBR })} - ${format(periodEnd, 'dd/MM', { locale: ptBR })}`
        : format(periodStart, 'MMM/yy', { locale: ptBR });
      
      return {
        period: format(periodStart, 'yyyy-MM-dd'),
        periodLabel,
        entradas,
        transferencias,
        cancelamentos,
        abandono,
        saldo: entradas - (transferencias + cancelamentos + abandono),
      };
    });
  }, [filteredEvents, filters.startDate, filters.endDate, filters.groupBy]);
  
  // Heatmap data
  const heatmapData = useMemo((): MovementHeatmapCell[] => {
    const maxEvents = Math.max(...timeSeries.map(t => 
      t.entradas + t.transferencias + t.cancelamentos + t.abandono
    ), 1);
    
    return timeSeries.map(t => {
      const totalEvents = t.entradas + t.transferencias + t.cancelamentos + t.abandono;
      return {
        period: t.period,
        periodLabel: t.periodLabel,
        totalEvents,
        intensity: totalEvents / maxEvents,
      };
    });
  }, [timeSeries]);
  
  // Available grades
  const availableGrades = useMemo(() => {
    const grades = new Set<string>();
    classes.forEach(c => grades.add(c.grade));
    return Array.from(grades).sort();
  }, [classes]);
  
  // Rankings
  const abandonRanking = useMemo(() => 
    [...schoolStats].sort((a, b) => b.taxaAbandono - a.taxaAbandono),
    [schoolStats]
  );
  
  const transferRanking = useMemo(() => 
    [...schoolStats].sort((a, b) => b.taxaTransferencia - a.taxaTransferencia),
    [schoolStats]
  );
  
  return {
    overallStats,
    schoolStats,
    timeSeries,
    heatmapData,
    availableGrades,
    abandonRanking,
    transferRanking,
  };
}
