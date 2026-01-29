import { useMemo } from 'react';
import { 
  OccupationFilterState, 
  ClassOccupation, 
  SchoolOccupationStats,
  OccupationSnapshot,
  OccupationLevel
} from '@/types/ieducar';
import { getClassCapacities, getCapacityDefaults } from '@/data/ieducarGenerator';
import { getClasses, getStudents, getCalendar } from '@/data/seedGenerator';
import { schools, getSchoolById } from '@/data/schools';
import { format, parseISO, startOfMonth, endOfMonth, eachMonthOfInterval } from 'date-fns';
import { ptBR } from 'date-fns/locale';

function getOccupationLevel(percent: number | null): OccupationLevel {
  if (percent === null) return 'pendente';
  if (percent > 100) return 'superlotada';
  if (percent > 95) return 'alta';
  if (percent >= 70) return 'ok';
  return 'ociosa';
}

export function useOccupationData(filters: OccupationFilterState) {
  const capacities = useMemo(() => getClassCapacities(), []);
  const defaults = useMemo(() => getCapacityDefaults(), []);
  const classes = useMemo(() => getClasses(), []);
  const students = useMemo(() => getStudents(), []);
  const calendar = useMemo(() => getCalendar(), []);
  
  // Build lookup maps
  const capacityMap = useMemo(() => 
    new Map(capacities.map(c => [c.classId, c.capacity])), 
    [capacities]
  );
  
  const defaultsMap = useMemo(() => {
    const map = new Map<string, number>();
    defaults.forEach(d => {
      map.set(`${d.schoolId}-${d.grade}-${d.shift}`, d.defaultCapacity);
    });
    return map;
  }, [defaults]);
  
  // Count active enrollments per class (at reference date)
  const enrollmentsByClass = useMemo(() => {
    const map = new Map<string, number>();
    students.forEach(s => {
      if (s.enrollmentStatus === 'active') {
        const count = map.get(s.classId) || 0;
        map.set(s.classId, count + 1);
      }
    });
    return map;
  }, [students]);
  
  // Calculate class occupations
  const classOccupations = useMemo((): ClassOccupation[] => {
    return classes
      .filter(cls => {
        // Apply filters
        if (filters.schoolId && cls.schoolId !== filters.schoolId) return false;
        
        if (filters.district) {
          const school = getSchoolById(cls.schoolId);
          if (!school || school.district !== filters.district) return false;
        }
        
        if (filters.gradeLevel !== 'all' && cls.gradeLevel !== filters.gradeLevel) return false;
        if (filters.shift !== 'all' && cls.shift !== filters.shift) return false;
        if (filters.grade && cls.grade !== filters.grade) return false;
        
        return true;
      })
      .map(cls => {
        const school = getSchoolById(cls.schoolId);
        
        // Get capacity
        let capacity = capacityMap.get(cls.id);
        let capacitySource: 'turma' | 'padrao' | 'nenhum' = 'nenhum';
        
        if (capacity !== null && capacity !== undefined) {
          capacitySource = 'turma';
        } else {
          // Try default
          const defaultKey = `${cls.schoolId}-${cls.grade}-${cls.shift}`;
          const defaultCap = defaultsMap.get(defaultKey);
          if (defaultCap) {
            capacity = defaultCap;
            capacitySource = 'padrao';
          }
        }
        
        const activeEnrollments = enrollmentsByClass.get(cls.id) || 0;
        const occupationPercent = capacity && capacity > 0 
          ? (activeEnrollments / capacity) * 100 
          : null;
        
        return {
          classId: cls.id,
          className: cls.name,
          schoolId: cls.schoolId,
          schoolName: school?.name || '',
          grade: cls.grade,
          gradeLevel: cls.gradeLevel,
          shift: cls.shift,
          capacity: capacity ?? null,
          capacitySource,
          activeEnrollments,
          occupationPercent,
          level: getOccupationLevel(occupationPercent),
        };
      });
  }, [classes, filters, capacityMap, defaultsMap, enrollmentsByClass]);
  
  // Calculate school-level stats
  const schoolStats = useMemo((): SchoolOccupationStats[] => {
    const statsMap = new Map<string, {
      totalClasses: number;
      classesWithCapacity: number;
      totalCapacity: number;
      totalEnrollments: number;
      overcrowdedCount: number;
      idleCount: number;
      occupationSum: number;
      occupationCount: number;
    }>();
    
    classOccupations.forEach(cls => {
      const stats = statsMap.get(cls.schoolId) || {
        totalClasses: 0,
        classesWithCapacity: 0,
        totalCapacity: 0,
        totalEnrollments: 0,
        overcrowdedCount: 0,
        idleCount: 0,
        occupationSum: 0,
        occupationCount: 0,
      };
      
      stats.totalClasses++;
      stats.totalEnrollments += cls.activeEnrollments;
      
      if (cls.capacity) {
        stats.classesWithCapacity++;
        stats.totalCapacity += cls.capacity;
      }
      
      if (cls.occupationPercent !== null) {
        stats.occupationSum += cls.occupationPercent;
        stats.occupationCount++;
        
        if (cls.level === 'superlotada') stats.overcrowdedCount++;
        if (cls.level === 'ociosa') stats.idleCount++;
      }
      
      statsMap.set(cls.schoolId, stats);
    });
    
    return Array.from(statsMap.entries()).map(([schoolId, stats]) => {
      const school = getSchoolById(schoolId);
      return {
        schoolId,
        schoolName: school?.name || '',
        district: school?.district || '',
        ...stats,
        capacityPercent: stats.totalClasses > 0 
          ? (stats.classesWithCapacity / stats.totalClasses) * 100 
          : 0,
        averageOccupation: stats.occupationCount > 0 
          ? stats.occupationSum / stats.occupationCount 
          : 0,
      };
    });
  }, [classOccupations]);
  
  // Overall KPIs
  const overallStats = useMemo(() => {
    const totalClasses = classOccupations.length;
    const classesWithCapacity = classOccupations.filter(c => c.capacity !== null).length;
    const overcrowded = classOccupations.filter(c => c.level === 'superlotada').length;
    const idle = classOccupations.filter(c => c.level === 'ociosa').length;
    
    return {
      totalClasses,
      classesWithCapacity,
      capacityPercent: totalClasses > 0 ? (classesWithCapacity / totalClasses) * 100 : 0,
      overcrowdedCount: overcrowded,
      idleCount: idle,
    };
  }, [classOccupations]);
  
  // Get historical snapshots for a class (monthly)
  const getClassHistory = (classId: string): OccupationSnapshot[] => {
    const cls = classes.find(c => c.id === classId);
    if (!cls) return [];
    
    const capacity = capacityMap.get(classId) || 
      defaultsMap.get(`${cls.schoolId}-${cls.grade}-${cls.shift}`) || 
      null;
    
    const baseEnrollments = enrollmentsByClass.get(classId) || 0;
    
    // Generate monthly snapshots with some variation
    const start = parseISO('2025-02-01');
    const end = parseISO(filters.endDate);
    const months = eachMonthOfInterval({ start, end });
    
    let currentEnrollments = Math.floor(baseEnrollments * 0.85); // Start lower
    
    return months.map((month, idx) => {
      // Simulate enrollment changes
      const variation = Math.floor(Math.random() * 4) - 1; // -1 to +3
      currentEnrollments = Math.max(0, Math.min(baseEnrollments + 5, currentEnrollments + variation));
      
      // Trend towards current enrollment
      if (idx === months.length - 1) {
        currentEnrollments = baseEnrollments;
      }
      
      return {
        date: format(endOfMonth(month), 'yyyy-MM-dd'),
        capacity,
        enrollments: currentEnrollments,
        occupationPercent: capacity ? (currentEnrollments / capacity) * 100 : null,
      };
    });
  };
  
  // Available grades for filter
  const availableGrades = useMemo(() => {
    const grades = new Set<string>();
    classes.forEach(c => grades.add(c.grade));
    return Array.from(grades).sort();
  }, [classes]);
  
  return {
    classOccupations,
    schoolStats,
    overallStats,
    getClassHistory,
    availableGrades,
    // Rankings
    overcrowdedClasses: classOccupations
      .filter(c => c.level === 'superlotada')
      .sort((a, b) => (b.occupationPercent || 0) - (a.occupationPercent || 0)),
    idleClasses: classOccupations
      .filter(c => c.level === 'ociosa')
      .sort((a, b) => (a.occupationPercent || 100) - (b.occupationPercent || 100)),
  };
}
