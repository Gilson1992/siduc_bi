import { 
  ClassCapacity, 
  CapacityDefault, 
  EnrollmentEvent,
  EnrollmentEventType 
} from '@/types/ieducar';
import { getClasses, getStudents, getCalendar } from './seedGenerator';
import { schools } from './schools';

// Seeded random for reproducibility (separate seed for i-Educar)
class SeededRandom {
  private seed: number;
  
  constructor(seed: number = 2025) {
    this.seed = seed;
  }
  
  next(): number {
    this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff;
    return this.seed / 0x7fffffff;
  }
  
  nextInt(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }
  
  pick<T>(arr: T[]): T {
    return arr[Math.floor(this.next() * arr.length)];
  }
  
  shuffle<T>(arr: T[]): T[] {
    const shuffled = [...arr];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }
}

const rng = new SeededRandom(20250130);

// ============================================================================
// Capacity Generation
// ============================================================================

export function generateClassCapacities(): ClassCapacity[] {
  const classes = getClasses();
  const capacities: ClassCapacity[] = [];
  
  classes.forEach(cls => {
    const roll = rng.next();
    
    if (roll < 0.70) {
      // 70% have capacity filled (20-35)
      capacities.push({
        classId: cls.id,
        capacity: rng.nextInt(20, 35),
      });
    } else if (roll < 0.90) {
      // 20% will use default (null here, resolved at query time)
      capacities.push({
        classId: cls.id,
        capacity: null,
      });
    } else {
      // 10% no capacity at all (for "cadastro pendente")
      capacities.push({
        classId: cls.id,
        capacity: null,
      });
    }
  });
  
  return capacities;
}

export function generateCapacityDefaults(): CapacityDefault[] {
  const defaults: CapacityDefault[] = [];
  const grades = [
    'Berçário', 'Maternal I', 'Maternal II', 'Pré I', 'Pré II',
    '1º Ano', '2º Ano', '3º Ano', '4º Ano', '5º Ano',
    '6º Ano', '7º Ano', '8º Ano', '9º Ano'
  ];
  const shifts = ['Manhã', 'Tarde', 'Integral'];
  
  // Create defaults for ~60% of school/grade/shift combinations
  schools.forEach(school => {
    const numDefaults = rng.nextInt(5, 10);
    const selectedGrades = rng.shuffle([...grades]).slice(0, numDefaults);
    
    selectedGrades.forEach(grade => {
      const shift = rng.pick(shifts);
      defaults.push({
        schoolId: school.id,
        grade,
        shift,
        defaultCapacity: rng.nextInt(22, 30),
      });
    });
  });
  
  return defaults;
}

// ============================================================================
// Enrollment Events Generation
// ============================================================================

function getSchoolDays(schoolId: string): string[] {
  const calendar = getCalendar();
  return calendar
    .filter(c => c.schoolId === schoolId && c.isSchoolDay)
    .map(c => c.date)
    .sort();
}

export function generateEnrollmentEvents(): EnrollmentEvent[] {
  const students = getStudents();
  const classes = getClasses();
  const events: EnrollmentEvent[] = [];
  let eventCounter = 1;
  
  // Build class lookup
  const classMap = new Map(classes.map(c => [c.id, c]));
  
  // Group students by school for realistic distribution
  const studentsBySchool = new Map<string, typeof students>();
  students.forEach(s => {
    const list = studentsBySchool.get(s.schoolId) || [];
    list.push(s);
    studentsBySchool.set(s.schoolId, list);
  });
  
  // Assign event patterns to schools
  const schoolPatterns = new Map<string, 'stable' | 'moderate' | 'high_turnover'>();
  schools.forEach((school, idx) => {
    const shuffled = rng.shuffle([...Array(schools.length).keys()]);
    const pos = shuffled.indexOf(idx);
    
    if (pos < Math.floor(schools.length * 0.15)) {
      schoolPatterns.set(school.id, 'high_turnover');
    } else if (pos >= Math.floor(schools.length * 0.85)) {
      schoolPatterns.set(school.id, 'stable');
    } else {
      schoolPatterns.set(school.id, 'moderate');
    }
  });
  
  // Key dates for event peaks
  const peakPeriods = [
    { start: '2025-02-03', end: '2025-02-28', weight: 3 }, // Start of year
    { start: '2025-03-01', end: '2025-03-15', weight: 1.5 }, // Post-start adjustments
    { start: '2025-07-28', end: '2025-08-15', weight: 2 }, // Post-vacation
    { start: '2025-11-01', end: '2025-11-30', weight: 1.2 }, // End of year movements
  ];
  
  const isInPeakPeriod = (date: string): number => {
    for (const period of peakPeriods) {
      if (date >= period.start && date <= period.end) {
        return period.weight;
      }
    }
    return 1;
  };
  
  // Generate events for each school
  schools.forEach(school => {
    const pattern = schoolPatterns.get(school.id) || 'moderate';
    const schoolStudents = studentsBySchool.get(school.id) || [];
    const schoolDays = getSchoolDays(school.id);
    
    if (schoolStudents.length === 0 || schoolDays.length === 0) return;
    
    // Base rates by pattern
    let entryRate: number, transferRate: number, cancelRate: number, abandonRate: number;
    
    switch (pattern) {
      case 'high_turnover':
        entryRate = 0.08;
        transferRate = 0.06;
        cancelRate = 0.04;
        abandonRate = 0.03;
        break;
      case 'stable':
        entryRate = 0.02;
        transferRate = 0.01;
        cancelRate = 0.005;
        abandonRate = 0.002;
        break;
      default: // moderate
        entryRate = 0.04;
        transferRate = 0.025;
        cancelRate = 0.015;
        abandonRate = 0.008;
    }
    
    // Generate ENTRADA events (all active students have an entry)
    schoolStudents.forEach(student => {
      if (student.enrollmentStatus === 'active') {
        const cls = classMap.get(student.classId);
        // Entry date - mostly at start of year
        const entryDate = rng.next() < 0.85 
          ? '2025-02-03' 
          : schoolDays[rng.nextInt(0, Math.min(30, schoolDays.length - 1))];
        
        events.push({
          id: `evt-${String(eventCounter++).padStart(6, '0')}`,
          enrollmentId: `enr-${student.id}`,
          studentId: student.id,
          schoolId: school.id,
          classId: student.classId,
          date: entryDate,
          eventType: 'ENTRADA',
        });
      }
    });
    
    // Generate movement events throughout the year
    const numTransfers = Math.floor(schoolStudents.length * transferRate);
    const numCancels = Math.floor(schoolStudents.length * cancelRate);
    const numAbandono = Math.floor(schoolStudents.length * abandonRate);
    
    // TRANSFERENCIA events
    const transferStudents = rng.shuffle([...schoolStudents]).slice(0, numTransfers);
    transferStudents.forEach(student => {
      const dayIdx = rng.nextInt(20, schoolDays.length - 30);
      const date = schoolDays[dayIdx];
      const weight = isInPeakPeriod(date);
      
      if (rng.next() < weight * 0.5) {
        events.push({
          id: `evt-${String(eventCounter++).padStart(6, '0')}`,
          enrollmentId: `enr-${student.id}`,
          studentId: student.id,
          schoolId: school.id,
          classId: student.classId,
          date,
          eventType: 'TRANSFERENCIA',
          meta: rng.next() < 0.6 ? 'interna' : 'externa',
        });
      }
    });
    
    // CANCELAMENTO events
    const cancelStudents = rng.shuffle([...schoolStudents]).slice(0, numCancels);
    cancelStudents.forEach(student => {
      const dayIdx = rng.nextInt(10, schoolDays.length - 20);
      const date = schoolDays[dayIdx];
      
      events.push({
        id: `evt-${String(eventCounter++).padStart(6, '0')}`,
        enrollmentId: `enr-${student.id}`,
        studentId: student.id,
        schoolId: school.id,
        classId: student.classId,
        date,
        eventType: 'CANCELAMENTO',
      });
    });
    
    // ABANDONO events (typically later in the year)
    const abandonStudents = rng.shuffle([...schoolStudents]).slice(0, numAbandono);
    abandonStudents.forEach(student => {
      const dayIdx = rng.nextInt(60, schoolDays.length - 10);
      const date = schoolDays[Math.min(dayIdx, schoolDays.length - 1)];
      
      events.push({
        id: `evt-${String(eventCounter++).padStart(6, '0')}`,
        enrollmentId: `enr-${student.id}`,
        studentId: student.id,
        schoolId: school.id,
        classId: student.classId,
        date,
        eventType: 'ABANDONO',
      });
    });
    
    // CONCLUSAO events (end of year for some students)
    const conclusionRate = 0.02;
    const conclusionStudents = rng.shuffle([...schoolStudents]).slice(0, Math.floor(schoolStudents.length * conclusionRate));
    conclusionStudents.forEach(student => {
      events.push({
        id: `evt-${String(eventCounter++).padStart(6, '0')}`,
        enrollmentId: `enr-${student.id}`,
        studentId: student.id,
        schoolId: school.id,
        classId: student.classId,
        date: '2025-12-15',
        eventType: 'CONCLUSAO',
      });
    });
    
    // Add some late entries throughout the year
    const lateEntries = Math.floor(schoolStudents.length * entryRate * 0.3);
    for (let i = 0; i < lateEntries; i++) {
      const student = rng.pick(schoolStudents);
      const dayIdx = rng.nextInt(30, schoolDays.length - 30);
      const date = schoolDays[dayIdx];
      
      events.push({
        id: `evt-${String(eventCounter++).padStart(6, '0')}`,
        enrollmentId: `enr-late-${student.id}-${i}`,
        studentId: `new-${student.id}-${i}`,
        schoolId: school.id,
        classId: student.classId,
        date,
        eventType: 'ENTRADA',
      });
    }
  });
  
  return events.sort((a, b) => a.date.localeCompare(b.date));
}

// ============================================================================
// Cache
// ============================================================================

let cachedClassCapacities: ClassCapacity[] | null = null;
let cachedCapacityDefaults: CapacityDefault[] | null = null;
let cachedEnrollmentEvents: EnrollmentEvent[] | null = null;

export function getClassCapacities(): ClassCapacity[] {
  if (!cachedClassCapacities) {
    cachedClassCapacities = generateClassCapacities();
  }
  return cachedClassCapacities;
}

export function getCapacityDefaults(): CapacityDefault[] {
  if (!cachedCapacityDefaults) {
    cachedCapacityDefaults = generateCapacityDefaults();
  }
  return cachedCapacityDefaults;
}

export function getEnrollmentEvents(): EnrollmentEvent[] {
  if (!cachedEnrollmentEvents) {
    cachedEnrollmentEvents = generateEnrollmentEvents();
  }
  return cachedEnrollmentEvents;
}
