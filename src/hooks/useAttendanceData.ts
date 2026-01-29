import { useMemo } from 'react';
import { 
  FilterState, 
  StudentAttendanceStats, 
  SchoolStats, 
  ClassStats,
  NetworkStats,
  TrendDataPoint,
  ComponentStats,
  StatusThresholds,
  AttendanceStatus,
  DailyPresence
} from '@/types/attendance';
import { schools, getSchoolById } from '@/data/schools';
import { 
  getClasses, 
  getStudents, 
  getCalendar, 
  getAttendanceDaily,
  getAttendanceClass 
} from '@/data/seedGenerator';

const DEFAULT_THRESHOLDS: StatusThresholds = {
  criticalBelow: 75,
  alertBelow: 80,
};

function getStatus(percent: number | null, thresholds: StatusThresholds): AttendanceStatus {
  if (percent === null) return 'critical';
  if (percent < thresholds.criticalBelow) return 'critical';
  if (percent < thresholds.alertBelow) return 'alert';
  return 'ok';
}

function calculatePriorityScore(
  status: AttendanceStatus,
  streak: number,
  absences7d: number
): number {
  let score = 0;
  if (status === 'critical') score += 3;
  else if (status === 'alert') score += 2;
  if (streak >= 3) score += 2;
  if (absences7d >= 2) score += 1;
  return score;
}

export function useAttendanceData(
  filters: FilterState,
  thresholds: StatusThresholds = DEFAULT_THRESHOLDS
) {
  const classes = useMemo(() => getClasses(), []);
  const students = useMemo(() => getStudents(), []);
  const calendar = useMemo(() => getCalendar(), []);
  const attendanceDaily = useMemo(() => getAttendanceDaily(), []);
  const attendanceClass = useMemo(() => getAttendanceClass(), []);

  const studentMap = useMemo(() => {
    return new Map(students.map(s => [s.id, s] as const));
  }, [students]);

  // Filter dates
  const filteredDates = useMemo(() => {
    const start = new Date(filters.startDate);
    const end = new Date(filters.endDate);
    return { start, end };
  }, [filters.startDate, filters.endDate]);

  // Create lookup maps
  const classMap = useMemo(() => {
    return new Map(classes.map(c => [c.id, c]));
  }, [classes]);

  const schoolCalendarMap = useMemo(() => {
    const map = new Map<string, Map<string, boolean>>();
    calendar.forEach(c => {
      if (!map.has(c.schoolId)) {
        map.set(c.schoolId, new Map());
      }
      map.get(c.schoolId)!.set(c.date, c.isSchoolDay);
    });
    return map;
  }, [calendar]);

  // Filter students based on criteria
  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      if (filters.enrollmentStatus !== 'all' && s.enrollmentStatus !== filters.enrollmentStatus) {
        return false;
      }
      
      const cls = classMap.get(s.classId);
      if (!cls) return false;
      
      if (filters.gradeLevel !== 'all' && cls.gradeLevel !== filters.gradeLevel) {
        return false;
      }
      
      if (filters.shift !== 'all' && cls.shift !== filters.shift) {
        return false;
      }
      
      return true;
    });
  }, [students, filters, classMap]);

  // Get school days in period for each school
  const schoolDaysInPeriod = useMemo(() => {
    const map = new Map<string, string[]>();
    
    schools.forEach(school => {
      const schoolCal = schoolCalendarMap.get(school.id);
      if (!schoolCal) {
        map.set(school.id, []);
        return;
      }
      
      const days: string[] = [];
      schoolCal.forEach((isSchoolDay, date) => {
        if (!isSchoolDay) return;
        const d = new Date(date);
        if (d >= filteredDates.start && d <= filteredDates.end) {
          days.push(date);
        }
      });
      
      days.sort();
      map.set(school.id, days);
    });
    
    return map;
  }, [schoolCalendarMap, filteredDates]);

  // Build attendance map
  const attendanceMap = useMemo(() => {
    const map = new Map<string, Map<string, { absent: boolean; justified: boolean }>>();
    
    attendanceDaily.forEach(a => {
      const d = new Date(a.date);
      if (d < filteredDates.start || d > filteredDates.end) return;
      
      if (!map.has(a.studentId)) {
        map.set(a.studentId, new Map());
      }
      map.get(a.studentId)!.set(a.date, { absent: a.absent, justified: a.justified });
    });
    
    return map;
  }, [attendanceDaily, filteredDates]);

  // Calculate student stats
  const studentStats = useMemo((): StudentAttendanceStats[] => {
    const today = new Date(filters.endDate);
    const d7 = new Date(today);
    d7.setDate(d7.getDate() - 7);
    const d15 = new Date(today);
    d15.setDate(d15.getDate() - 15);
    const d30 = new Date(today);
    d30.setDate(d30.getDate() - 30);

    return filteredStudents.map(student => {
      const cls = classMap.get(student.classId)!;
      const school = getSchoolById(student.schoolId)!;
      const schoolDays = schoolDaysInPeriod.get(student.schoolId) || [];
      const studentAttendance = attendanceMap.get(student.id) || new Map();
      
      // Calculate basic stats
      let absences = 0;
      let absences7d = 0;
      let absences15d = 0;
      let absences30d = 0;
      
      schoolDays.forEach(date => {
        const record = studentAttendance.get(date);
        if (record?.absent) {
          absences++;
          
          const d = new Date(date);
          if (d >= d7) absences7d++;
          if (d >= d15) absences15d++;
          if (d >= d30) absences30d++;
        }
      });
      
      // Calculate streak (consecutive absences from end)
      let streak = 0;
      const sortedDays = [...schoolDays].sort().reverse();
      for (const date of sortedDays) {
        const record = studentAttendance.get(date);
        if (record?.absent) {
          streak++;
        } else {
          break;
        }
      }
      
      const plannedDays = schoolDays.length;
      const attendancePercent = plannedDays > 0 
        ? ((plannedDays - absences) / plannedDays) * 100 
        : null;
      
      const status = getStatus(attendancePercent, thresholds);
      const priorityScore = calculatePriorityScore(status, streak, absences7d);
      
      return {
        studentId: student.id,
        studentName: student.name,
        schoolId: student.schoolId,
        schoolName: school.name,
        classId: student.classId,
        className: cls.name,
        grade: cls.grade,
        shift: cls.shift,
        plannedDays,
        absences,
        attendancePercent,
        status,
        absences7d,
        absences15d,
        absences30d,
        streak,
        priorityScore,
      };
    }).sort((a, b) => b.priorityScore - a.priorityScore);
  }, [filteredStudents, classMap, schoolDaysInPeriod, attendanceMap, thresholds, filters.endDate]);

  // Calculate school stats
  const schoolStats = useMemo((): SchoolStats[] => {
    const statsMap = new Map<string, {
      students: StudentAttendanceStats[];
      totalAbsences: number;
    }>();
    
    studentStats.forEach(s => {
      if (!statsMap.has(s.schoolId)) {
        statsMap.set(s.schoolId, { students: [], totalAbsences: 0 });
      }
      const entry = statsMap.get(s.schoolId)!;
      entry.students.push(s);
      entry.totalAbsences += s.absences;
    });
    
    return schools.map(school => {
      const data = statsMap.get(school.id);
      if (!data || data.students.length === 0) {
        return {
          schoolId: school.id,
          schoolName: school.name,
          schoolSlug: school.slug,
          district: school.district,
          totalStudents: 0,
          averageAttendance: 0,
          criticalCount: 0,
          criticalPercent: 0,
          alertCount: 0,
          alertPercent: 0,
          okCount: 0,
          absencesPer100: 0,
        };
      }
      
      const total = data.students.length;
      const criticalCount = data.students.filter(s => s.status === 'critical').length;
      const alertCount = data.students.filter(s => s.status === 'alert').length;
      const okCount = data.students.filter(s => s.status === 'ok').length;
      
      const avgAttendance = data.students.reduce((sum, s) => 
        sum + (s.attendancePercent || 0), 0) / total;
      
      const absencesPer100 = (data.totalAbsences / total) * 100;
      
      return {
        schoolId: school.id,
        schoolName: school.name,
        schoolSlug: school.slug,
        district: school.district,
        totalStudents: total,
        averageAttendance: avgAttendance,
        criticalCount,
        criticalPercent: (criticalCount / total) * 100,
        alertCount,
        alertPercent: (alertCount / total) * 100,
        okCount,
        absencesPer100,
      };
    }).filter(s => s.totalStudents > 0)
      .sort((a, b) => a.averageAttendance - b.averageAttendance);
  }, [studentStats]);

  // Calculate class stats
  const classStats = useMemo((): ClassStats[] => {
    const statsMap = new Map<string, {
      students: StudentAttendanceStats[];
      totalAbsences: number;
    }>();
    
    studentStats.forEach(s => {
      if (!statsMap.has(s.classId)) {
        statsMap.set(s.classId, { students: [], totalAbsences: 0 });
      }
      const entry = statsMap.get(s.classId)!;
      entry.students.push(s);
      entry.totalAbsences += s.absences;
    });
    
    return classes.map(cls => {
      const data = statsMap.get(cls.id);
      const school = getSchoolById(cls.schoolId)!;
      
      if (!data || data.students.length === 0) {
        return {
          classId: cls.id,
          className: cls.name,
          schoolId: cls.schoolId,
          schoolName: school.name,
          grade: cls.grade,
          gradeLevel: cls.gradeLevel,
          shift: cls.shift,
          totalStudents: 0,
          averageAttendance: 0,
          criticalCount: 0,
          criticalPercent: 0,
          alertCount: 0,
          absencesPer100: 0,
        };
      }
      
      const total = data.students.length;
      const criticalCount = data.students.filter(s => s.status === 'critical').length;
      const alertCount = data.students.filter(s => s.status === 'alert').length;
      
      const avgAttendance = data.students.reduce((sum, s) => 
        sum + (s.attendancePercent || 0), 0) / total;
      
      const absencesPer100 = (data.totalAbsences / total) * 100;
      
      return {
        classId: cls.id,
        className: cls.name,
        schoolId: cls.schoolId,
        schoolName: school.name,
        grade: cls.grade,
        gradeLevel: cls.gradeLevel,
        shift: cls.shift,
        totalStudents: total,
        averageAttendance: avgAttendance,
        criticalCount,
        criticalPercent: (criticalCount / total) * 100,
        alertCount,
        absencesPer100,
      };
    }).filter(c => c.totalStudents > 0)
      .sort((a, b) => a.averageAttendance - b.averageAttendance);
  }, [studentStats, classes]);

  // Calculate network stats
  const networkStats = useMemo((): NetworkStats => {
    const total = studentStats.length;
    if (total === 0) {
      return {
        totalStudents: 0,
        averageAttendance: 0,
        criticalCount: 0,
        criticalPercent: 0,
        alertCount: 0,
        alertPercent: 0,
        okCount: 0,
      };
    }
    
    const criticalCount = studentStats.filter(s => s.status === 'critical').length;
    const alertCount = studentStats.filter(s => s.status === 'alert').length;
    const okCount = studentStats.filter(s => s.status === 'ok').length;
    
    const avgAttendance = studentStats.reduce((sum, s) => 
      sum + (s.attendancePercent || 0), 0) / total;
    
    return {
      totalStudents: total,
      averageAttendance: avgAttendance,
      criticalCount,
      criticalPercent: (criticalCount / total) * 100,
      alertCount,
      alertPercent: (alertCount / total) * 100,
      okCount,
    };
  }, [studentStats]);

  // Calculate trend data (weekly)
  const trendData = useMemo((): TrendDataPoint[] => {
    const startDate = new Date(filters.startDate);
    const endDate = new Date(filters.endDate);

    // Monday-aligned week start key for a given date
    const getWeekKey = (dateStr: string) => {
      const d = new Date(dateStr);
      const day = d.getDay();
      const diff = day === 0 ? -6 : 1 - day;
      d.setDate(d.getDate() + diff);
      return d.toISOString().split('T')[0];
    };

    const weekAgg = new Map<string, { planned: number; present: number }>();

    // Single pass across all planned school days for all filtered students
    filteredStudents.forEach(student => {
      const schoolDays = schoolDaysInPeriod.get(student.schoolId) || [];
      const studentAttendance = attendanceMap.get(student.id) || new Map();

      for (const date of schoolDays) {
        const d = new Date(date);
        if (d < startDate || d > endDate) continue;

        const weekKey = getWeekKey(date);
        if (!weekAgg.has(weekKey)) weekAgg.set(weekKey, { planned: 0, present: 0 });
        const entry = weekAgg.get(weekKey)!;
        entry.planned++;
        const record = studentAttendance.get(date);
        if (!record?.absent) entry.present++;
      }
    });

    const weeks = Array.from(weekAgg.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([weekStart, data]) => {
        const ws = new Date(weekStart);
        return {
          date: weekStart,
          label: `${ws.getDate()}/${ws.getMonth() + 1}`,
          attendance: data.planned > 0 ? (data.present / data.planned) * 100 : 0,
        };
      });

    return weeks;
  }, [filters.startDate, filters.endDate, filteredStudents, schoolDaysInPeriod, attendanceMap]);

  // Component stats (for class-based attendance)
  const componentStats = useMemo((): ComponentStats[] => {
    if (filters.attendanceType !== 'class') return [];
    
    const statsMap = new Map<string, { absences: number; planned: number }>();
    
    attendanceClass.forEach(a => {
      const d = new Date(a.date);
      if (d < filteredDates.start || d > filteredDates.end) return;

      const student = studentMap.get(a.studentId);
      if (!student || student.enrollmentStatus !== 'active') return;
      
      if (!statsMap.has(a.component)) {
        statsMap.set(a.component, { absences: 0, planned: 0 });
      }
      
      const entry = statsMap.get(a.component)!;
      entry.absences += a.absences;
      entry.planned += a.classesPlanned;
    });
    
    return Array.from(statsMap.entries()).map(([component, data]) => ({
      component,
      totalAbsences: data.absences,
      totalPlanned: data.planned,
      averageAttendance: data.planned > 0 
        ? ((data.planned - data.absences) / data.planned) * 100 
        : 0,
    })).sort((a, b) => a.averageAttendance - b.averageAttendance);
  }, [attendanceClass, filteredDates, filters.attendanceType, studentMap]);

  // Get student daily presence for detail view
  const getStudentDailyPresence = (studentId: string): DailyPresence[] => {
    const student = students.find(s => s.id === studentId);
    if (!student) return [];
    
    const schoolDays = schoolDaysInPeriod.get(student.schoolId) || [];
    const studentAttendance = attendanceMap.get(studentId) || new Map();
    const last30Days = schoolDays.slice(-30);
    
    return last30Days.map(date => {
      const record = studentAttendance.get(date);
      return {
        date,
        isSchoolDay: true,
        present: record ? !record.absent : null,
        justified: record?.justified || false,
      };
    });
  };

  return {
    students: studentStats,
    schools: schoolStats,
    classes: classStats,
    network: networkStats,
    trends: trendData,
    components: componentStats,
    getStudentDailyPresence,
    thresholds,
  };
}

export function useStudentsForSchool(
  schoolId: string,
  filters: FilterState,
  thresholds: StatusThresholds = DEFAULT_THRESHOLDS
) {
  const { students } = useAttendanceData(filters, thresholds);
  
  return useMemo(() => {
    return students.filter(s => s.schoolId === schoolId);
  }, [students, schoolId]);
}

export function useClassesForSchool(
  schoolId: string,
  filters: FilterState,
  thresholds: StatusThresholds = DEFAULT_THRESHOLDS
) {
  const { classes } = useAttendanceData(filters, thresholds);
  
  return useMemo(() => {
    return classes.filter(c => c.schoolId === schoolId);
  }, [classes, schoolId]);
}
