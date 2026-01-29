import { useMemo } from 'react';
import { 
  DiaryFilterState, 
  DiaryStats, 
  TeacherStats, 
  ClassDiaryStats, 
  ComponentDiaryStats,
  SchoolDiaryStats,
  PendingItem,
  WeeklyTrendPoint,
  DayDetail,
  RegistrationMode 
} from '@/types/idiario';
import { getTeachers, getSchedulePlans, getDiaryRecords, curriculumComponents } from '@/data/idiarioGenerator';
import { getClasses } from '@/data/seedGenerator';
import { schools, getSchoolById } from '@/data/schools';
import { startOfWeek, endOfWeek, format, parseISO, isWithinInterval } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// Check if a record counts as "recorded" based on mode
function isRecordedByMode(
  hasAttendance: boolean, 
  hasContent: boolean, 
  mode: RegistrationMode
): boolean {
  switch (mode) {
    case 'minimum': return hasAttendance || hasContent;
    case 'strong': return hasAttendance && hasContent;
    case 'attendance_only': return hasAttendance;
    case 'content_only': return hasContent;
  }
}

export function useDiaryData(filters: DiaryFilterState) {
  const teachers = useMemo(() => getTeachers(), []);
  const plans = useMemo(() => getSchedulePlans(), []);
  const records = useMemo(() => getDiaryRecords(), []);
  const classes = useMemo(() => getClasses(), []);
  
  // Filter plans and records by date range and other filters
  const filteredData = useMemo(() => {
    const startDate = filters.startDate;
    const endDate = filters.endDate;
    
    // Build lookup maps
    const classMap = new Map(classes.map(c => [c.id, c]));
    const teacherMap = new Map(teachers.map(t => [t.id, t]));
    
    // Filter plans
    const filteredPlans = plans.filter(p => {
      // Date filter
      if (p.date < startDate || p.date > endDate) return false;
      
      // School filter
      if (filters.schoolId && p.schoolId !== filters.schoolId) return false;
      
      // District filter
      if (filters.district) {
        const school = schools.find(s => s.id === p.schoolId);
        if (!school || school.district !== filters.district) return false;
      }
      
      // Class filter
      if (filters.classId && p.classId !== filters.classId) return false;
      
      // Grade level filter
      if (filters.gradeLevel !== 'all') {
        const cls = classMap.get(p.classId);
        if (!cls || cls.gradeLevel !== filters.gradeLevel) return false;
      }
      
      // Shift filter
      if (filters.shift !== 'all') {
        const cls = classMap.get(p.classId);
        if (!cls || cls.shift !== filters.shift) return false;
      }
      
      // Component filter
      if (filters.component && p.component !== filters.component) return false;
      
      // Teacher filter
      if (filters.teacherId && p.teacherId !== filters.teacherId) return false;
      
      return true;
    });
    
    // Filter records (including extras)
    const filteredRecords = records.filter(r => {
      // Date filter
      if (r.date < startDate || r.date > endDate) return false;
      
      // School filter
      if (filters.schoolId && r.schoolId !== filters.schoolId) return false;
      
      // District filter
      if (filters.district) {
        const school = schools.find(s => s.id === r.schoolId);
        if (!school || school.district !== filters.district) return false;
      }
      
      // Class filter
      if (filters.classId && r.classId !== filters.classId) return false;
      
      // Grade level filter
      if (filters.gradeLevel !== 'all') {
        const cls = classMap.get(r.classId);
        if (!cls || cls.gradeLevel !== filters.gradeLevel) return false;
      }
      
      // Shift filter
      if (filters.shift !== 'all') {
        const cls = classMap.get(r.classId);
        if (!cls || cls.shift !== filters.shift) return false;
      }
      
      // Component filter
      if (filters.component && r.component !== filters.component) return false;
      
      // Teacher filter
      if (filters.teacherId && r.teacherId !== filters.teacherId) return false;
      
      return true;
    });
    
    return { filteredPlans, filteredRecords, classMap, teacherMap };
  }, [filters, plans, records, classes, teachers]);
  
  // Calculate overall stats
  const overallStats = useMemo((): DiaryStats => {
    const { filteredPlans, filteredRecords } = filteredData;
    const mode = filters.registrationMode;
    
    const plannedLessons = filteredPlans.reduce((sum, p) => sum + p.lessonsPlanned, 0);
    
    // Match records to plans for counting
    const planKeys = new Set(filteredPlans.map(p => 
      `${p.classId}-${p.component}-${p.date}`
    ));
    
    let recordedLessons = 0;
    let recordedStrongLessons = 0;
    let extraLessons = 0;
    
    filteredRecords.forEach(r => {
      const key = `${r.classId}-${r.component}-${r.date}`;
      
      if (r.isExtra || !planKeys.has(key)) {
        extraLessons += r.lessonsRecorded;
      } else {
        if (isRecordedByMode(r.hasAttendance, r.hasContent, mode)) {
          recordedLessons += r.lessonsRecorded;
        }
        if (r.hasAttendance && r.hasContent) {
          recordedStrongLessons += r.lessonsRecorded;
        }
      }
    });
    
    return {
      plannedLessons,
      recordedLessons,
      recordedStrongLessons,
      executionPercent: plannedLessons > 0 ? (recordedLessons / plannedLessons) * 100 : 0,
      executionStrongPercent: plannedLessons > 0 ? (recordedStrongLessons / plannedLessons) * 100 : 0,
      backlog: Math.max(0, plannedLessons - recordedLessons),
      extraLessons,
    };
  }, [filteredData, filters.registrationMode]);
  
  // Class rankings
  const classRankings = useMemo((): ClassDiaryStats[] => {
    const { filteredPlans, filteredRecords, classMap } = filteredData;
    const mode = filters.registrationMode;
    
    // Group by class
    const classStats = new Map<string, { planned: number; recorded: number; strong: number }>();
    
    filteredPlans.forEach(p => {
      const stats = classStats.get(p.classId) || { planned: 0, recorded: 0, strong: 0 };
      stats.planned += p.lessonsPlanned;
      classStats.set(p.classId, stats);
    });
    
    const planKeys = new Set(filteredPlans.map(p => 
      `${p.classId}-${p.component}-${p.date}`
    ));
    
    filteredRecords.forEach(r => {
      if (r.isExtra) return;
      const key = `${r.classId}-${r.component}-${r.date}`;
      if (!planKeys.has(key)) return;
      
      const stats = classStats.get(r.classId);
      if (!stats) return;
      
      if (isRecordedByMode(r.hasAttendance, r.hasContent, mode)) {
        stats.recorded += r.lessonsRecorded;
      }
      if (r.hasAttendance && r.hasContent) {
        stats.strong += r.lessonsRecorded;
      }
    });
    
    return Array.from(classStats.entries())
      .map(([classId, stats]) => {
        const cls = classMap.get(classId);
        const school = cls ? getSchoolById(cls.schoolId) : undefined;
        
        return {
          classId,
          className: cls?.name || classId,
          schoolId: cls?.schoolId || '',
          schoolName: school?.name || '',
          grade: cls?.grade || '',
          shift: cls?.shift || '',
          plannedLessons: stats.planned,
          recordedLessons: stats.recorded,
          recordedStrongLessons: stats.strong,
          executionPercent: stats.planned > 0 ? (stats.recorded / stats.planned) * 100 : 0,
          executionStrongPercent: stats.planned > 0 ? (stats.strong / stats.planned) * 100 : 0,
          backlog: Math.max(0, stats.planned - stats.recorded),
          extraLessons: 0,
        };
      })
      .sort((a, b) => a.executionPercent - b.executionPercent);
  }, [filteredData, filters.registrationMode]);
  
  // Component rankings
  const componentRankings = useMemo((): ComponentDiaryStats[] => {
    const { filteredPlans, filteredRecords } = filteredData;
    const mode = filters.registrationMode;
    
    const compStats = new Map<string, { planned: number; recorded: number; strong: number }>();
    
    filteredPlans.forEach(p => {
      const stats = compStats.get(p.component) || { planned: 0, recorded: 0, strong: 0 };
      stats.planned += p.lessonsPlanned;
      compStats.set(p.component, stats);
    });
    
    const planKeys = new Set(filteredPlans.map(p => 
      `${p.classId}-${p.component}-${p.date}`
    ));
    
    filteredRecords.forEach(r => {
      if (r.isExtra) return;
      const key = `${r.classId}-${r.component}-${r.date}`;
      if (!planKeys.has(key)) return;
      
      const stats = compStats.get(r.component);
      if (!stats) return;
      
      if (isRecordedByMode(r.hasAttendance, r.hasContent, mode)) {
        stats.recorded += r.lessonsRecorded;
      }
      if (r.hasAttendance && r.hasContent) {
        stats.strong += r.lessonsRecorded;
      }
    });
    
    return Array.from(compStats.entries())
      .map(([component, stats]) => ({
        component,
        plannedLessons: stats.planned,
        recordedLessons: stats.recorded,
        recordedStrongLessons: stats.strong,
        executionPercent: stats.planned > 0 ? (stats.recorded / stats.planned) * 100 : 0,
        executionStrongPercent: stats.planned > 0 ? (stats.strong / stats.planned) * 100 : 0,
        backlog: Math.max(0, stats.planned - stats.recorded),
        extraLessons: 0,
      }))
      .sort((a, b) => a.executionPercent - b.executionPercent);
  }, [filteredData, filters.registrationMode]);
  
  // Teacher rankings
  const teacherRankings = useMemo((): TeacherStats[] => {
    const { filteredPlans, filteredRecords, teacherMap } = filteredData;
    const mode = filters.registrationMode;
    
    const teacherStats = new Map<string, { planned: number; recorded: number; strong: number }>();
    
    filteredPlans.forEach(p => {
      const stats = teacherStats.get(p.teacherId) || { planned: 0, recorded: 0, strong: 0 };
      stats.planned += p.lessonsPlanned;
      teacherStats.set(p.teacherId, stats);
    });
    
    const planKeys = new Set(filteredPlans.map(p => 
      `${p.classId}-${p.component}-${p.date}-${p.teacherId}`
    ));
    
    filteredRecords.forEach(r => {
      if (r.isExtra) return;
      const key = `${r.classId}-${r.component}-${r.date}-${r.teacherId}`;
      if (!planKeys.has(key)) return;
      
      const stats = teacherStats.get(r.teacherId);
      if (!stats) return;
      
      if (isRecordedByMode(r.hasAttendance, r.hasContent, mode)) {
        stats.recorded += r.lessonsRecorded;
      }
      if (r.hasAttendance && r.hasContent) {
        stats.strong += r.lessonsRecorded;
      }
    });
    
    return Array.from(teacherStats.entries())
      .map(([teacherId, stats]) => {
        const teacher = teacherMap.get(teacherId);
        
        return {
          teacherId,
          teacherName: teacher?.name || teacherId,
          schoolId: teacher?.schoolId,
          plannedLessons: stats.planned,
          recordedLessons: stats.recorded,
          recordedStrongLessons: stats.strong,
          executionPercent: stats.planned > 0 ? (stats.recorded / stats.planned) * 100 : 0,
          executionStrongPercent: stats.planned > 0 ? (stats.strong / stats.planned) * 100 : 0,
          backlog: Math.max(0, stats.planned - stats.recorded),
          extraLessons: 0,
        };
      })
      .sort((a, b) => a.executionPercent - b.executionPercent);
  }, [filteredData, filters.registrationMode]);
  
  // Pending items (backlog > 0)
  const pendingItems = useMemo((): PendingItem[] => {
    const { filteredPlans, filteredRecords, classMap, teacherMap } = filteredData;
    const mode = filters.registrationMode;
    
    // Group by class+component+teacher
    const groups = new Map<string, { 
      schoolId: string;
      classId: string;
      component: string;
      teacherId: string;
      planned: number;
      recorded: number;
    }>();
    
    filteredPlans.forEach(p => {
      const key = `${p.classId}-${p.component}-${p.teacherId}`;
      const group = groups.get(key) || {
        schoolId: p.schoolId,
        classId: p.classId,
        component: p.component,
        teacherId: p.teacherId,
        planned: 0,
        recorded: 0,
      };
      group.planned += p.lessonsPlanned;
      groups.set(key, group);
    });
    
    const planKeys = new Set(filteredPlans.map(p => 
      `${p.classId}-${p.component}-${p.date}-${p.teacherId}`
    ));
    
    filteredRecords.forEach(r => {
      if (r.isExtra) return;
      const pkey = `${r.classId}-${r.component}-${r.date}-${r.teacherId}`;
      if (!planKeys.has(pkey)) return;
      
      const key = `${r.classId}-${r.component}-${r.teacherId}`;
      const group = groups.get(key);
      if (!group) return;
      
      if (isRecordedByMode(r.hasAttendance, r.hasContent, mode)) {
        group.recorded += r.lessonsRecorded;
      }
    });
    
    return Array.from(groups.values())
      .filter(g => g.planned > g.recorded)
      .map(g => {
        const cls = classMap.get(g.classId);
        const school = g.schoolId ? getSchoolById(g.schoolId) : undefined;
        const teacher = teacherMap.get(g.teacherId);
        const backlog = g.planned - g.recorded;
        
        return {
          schoolId: g.schoolId,
          schoolName: school?.name || '',
          classId: g.classId,
          className: cls?.name || '',
          component: g.component,
          teacherId: g.teacherId,
          teacherName: teacher?.name || '',
          plannedLessons: g.planned,
          recordedLessons: g.recorded,
          backlog,
          executionPercent: g.planned > 0 ? (g.recorded / g.planned) * 100 : 0,
        };
      })
      .sort((a, b) => b.backlog - a.backlog);
  }, [filteredData, filters.registrationMode]);
  
  // Weekly trend
  const weeklyTrend = useMemo((): WeeklyTrendPoint[] => {
    const { filteredPlans, filteredRecords } = filteredData;
    const mode = filters.registrationMode;
    
    // Group by week
    const weeks = new Map<string, { planned: number; recorded: number }>();
    
    filteredPlans.forEach(p => {
      const date = parseISO(p.date);
      const weekStart = startOfWeek(date, { weekStartsOn: 1 });
      const weekKey = format(weekStart, 'yyyy-MM-dd');
      
      const stats = weeks.get(weekKey) || { planned: 0, recorded: 0 };
      stats.planned += p.lessonsPlanned;
      weeks.set(weekKey, stats);
    });
    
    const planKeys = new Set(filteredPlans.map(p => 
      `${p.classId}-${p.component}-${p.date}`
    ));
    
    filteredRecords.forEach(r => {
      if (r.isExtra) return;
      const key = `${r.classId}-${r.component}-${r.date}`;
      if (!planKeys.has(key)) return;
      
      const date = parseISO(r.date);
      const weekStart = startOfWeek(date, { weekStartsOn: 1 });
      const weekKey = format(weekStart, 'yyyy-MM-dd');
      
      const stats = weeks.get(weekKey);
      if (!stats) return;
      
      if (isRecordedByMode(r.hasAttendance, r.hasContent, mode)) {
        stats.recorded += r.lessonsRecorded;
      }
    });
    
    return Array.from(weeks.entries())
      .map(([weekStart, stats]) => {
        const date = parseISO(weekStart);
        const weekEnd = endOfWeek(date, { weekStartsOn: 1 });
        
        return {
          weekLabel: `${format(date, 'dd/MM', { locale: ptBR })} - ${format(weekEnd, 'dd/MM', { locale: ptBR })}`,
          weekStart,
          planned: stats.planned,
          recorded: stats.recorded,
          executionPercent: stats.planned > 0 ? (stats.recorded / stats.planned) * 100 : 0,
          backlog: Math.max(0, stats.planned - stats.recorded),
        };
      })
      .sort((a, b) => a.weekStart.localeCompare(b.weekStart));
  }, [filteredData, filters.registrationMode]);
  
  // Get day details for drilldown
  const getDayDetails = (classId: string, component: string, teacherId: string): DayDetail[] => {
    const { filteredPlans, filteredRecords } = filteredData;
    
    const relevantPlans = filteredPlans.filter(p => 
      p.classId === classId && p.component === component && p.teacherId === teacherId
    );
    
    const recordMap = new Map<string, typeof filteredRecords[0]>();
    filteredRecords.forEach(r => {
      if (r.classId === classId && r.component === component && r.teacherId === teacherId) {
        recordMap.set(r.date, r);
      }
    });
    
    // Combine plans and records
    const allDates = new Set([
      ...relevantPlans.map(p => p.date),
      ...Array.from(recordMap.keys()),
    ]);
    
    return Array.from(allDates)
      .sort()
      .map(date => {
        const plan = relevantPlans.find(p => p.date === date);
        const record = recordMap.get(date);
        
        return {
          date,
          plannedLessons: plan?.lessonsPlanned || 0,
          recordedLessons: record?.lessonsRecorded || 0,
          hasAttendance: record?.hasAttendance || false,
          hasContent: record?.hasContent || false,
          isExtra: record?.isExtra || (!plan && !!record),
        };
      });
  };
  
  return {
    teachers,
    classes,
    components: curriculumComponents,
    overallStats,
    classRankings,
    componentRankings,
    teacherRankings,
    pendingItems,
    weeklyTrend,
    getDayDetails,
  };
}
