import { 
  SchoolClass, 
  Student, 
  SchoolCalendar, 
  AttendanceDaily,
  AttendanceClass
} from '@/types/attendance';
import { schools } from './schools';

// Seeded random for reproducibility
class SeededRandom {
  private seed: number;
  
  constructor(seed: number = 42) {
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

const rng = new SeededRandom(2025);

// Brazilian first names
const firstNames = [
  'Ana', 'Maria', 'João', 'Pedro', 'Lucas', 'Gabriel', 'Matheus', 'Rafaela', 
  'Beatriz', 'Larissa', 'Felipe', 'Gustavo', 'Mariana', 'Júlia', 'Thiago',
  'Bruno', 'Camila', 'Carolina', 'Daniel', 'Eduardo', 'Fernanda', 'Helena',
  'Isabela', 'José', 'Leonardo', 'Letícia', 'Marcos', 'Miguel', 'Natália',
  'Paulo', 'Raquel', 'Ricardo', 'Sofia', 'Vinícius', 'Yasmin', 'Amanda',
  'Arthur', 'Bianca', 'Carlos', 'Diego', 'Enzo', 'Flávia', 'Guilherme',
  'Heitor', 'Íris', 'Kevin', 'Laura', 'Manuela', 'Nicolas', 'Olivia'
];

const lastNames = [
  'Silva', 'Santos', 'Oliveira', 'Souza', 'Rodrigues', 'Ferreira', 'Alves',
  'Pereira', 'Lima', 'Gomes', 'Costa', 'Ribeiro', 'Martins', 'Carvalho',
  'Almeida', 'Lopes', 'Soares', 'Fernandes', 'Vieira', 'Barbosa', 'Rocha',
  'Dias', 'Nascimento', 'Andrade', 'Moreira', 'Nunes', 'Marques', 'Machado',
  'Mendes', 'Freitas', 'Cardoso', 'Ramos', 'Gonçalves', 'Santana', 'Teixeira'
];

const components = [
  'Língua Portuguesa', 'Matemática', 'História', 'Geografia', 
  'Ciências', 'Educação Física', 'Artes', 'Inglês'
];

// Generate classes for all schools
export function generateClasses(): SchoolClass[] {
  const classes: SchoolClass[] = [];
  let classCounter = 1;
  
  schools.forEach(school => {
    const isCreche = school.name.includes('Creche');
    const numClasses = isCreche ? rng.nextInt(4, 8) : rng.nextInt(8, 18);
    
    type GradeOption = { grade: string; level: 'EI' | 'Fund I' | 'Fund II' };
    
    const gradeOptions: GradeOption[] = isCreche 
      ? [
          { grade: 'Berçário', level: 'EI' },
          { grade: 'Maternal I', level: 'EI' },
          { grade: 'Maternal II', level: 'EI' },
          { grade: 'Pré I', level: 'EI' },
          { grade: 'Pré II', level: 'EI' },
        ]
      : [
          { grade: '1º Ano', level: 'Fund I' },
          { grade: '2º Ano', level: 'Fund I' },
          { grade: '3º Ano', level: 'Fund I' },
          { grade: '4º Ano', level: 'Fund I' },
          { grade: '5º Ano', level: 'Fund I' },
          { grade: '6º Ano', level: 'Fund II' },
          { grade: '7º Ano', level: 'Fund II' },
          { grade: '8º Ano', level: 'Fund II' },
          { grade: '9º Ano', level: 'Fund II' },
        ];
    
    const shifts: Array<'Manhã' | 'Tarde' | 'Integral'> = isCreche 
      ? ['Integral'] 
      : ['Manhã', 'Tarde'];
    
    for (let i = 0; i < numClasses; i++) {
      const gradeInfo = rng.pick(gradeOptions);
      const shift = rng.pick(shifts);
      const section = String.fromCharCode(65 + (i % 4)); // A, B, C, D
      
      classes.push({
        id: `cls-${String(classCounter++).padStart(4, '0')}`,
        schoolId: school.id,
        year: 2025,
        grade: gradeInfo.grade,
        gradeLevel: gradeInfo.level,
        shift,
        name: `${gradeInfo.grade} ${section}`,
      });
    }
  });
  
  return classes;
}

// Generate students for all classes
export function generateStudents(classes: SchoolClass[]): Student[] {
  const students: Student[] = [];
  let studentCounter = 1;
  
  classes.forEach(cls => {
    const numStudents = rng.nextInt(18, 35);
    
    for (let i = 0; i < numStudents; i++) {
      const firstName = rng.pick(firstNames);
      const lastName = rng.pick(lastNames);
      const secondLastName = rng.pick(lastNames);
      
      students.push({
        id: `std-${String(studentCounter++).padStart(5, '0')}`,
        schoolId: cls.schoolId,
        classId: cls.id,
        name: `${firstName} ${lastName} ${secondLastName}`,
        enrollmentStatus: rng.next() > 0.05 ? 'active' : 'inactive',
        startDate: '2025-02-03',
        endDate: undefined,
      });
    }
  });
  
  return students;
}

// Generate school calendar for 2025
export function generateCalendar(): SchoolCalendar[] {
  const calendar: SchoolCalendar[] = [];
  const year = 2025;
  
  // Holidays and non-school days (Brazilian calendar)
  const holidays = new Set([
    '2025-01-01', // Ano Novo
    '2025-03-03', '2025-03-04', // Carnaval
    '2025-04-18', // Sexta-feira Santa
    '2025-04-21', // Tiradentes
    '2025-05-01', // Dia do Trabalho
    '2025-06-19', // Corpus Christi
    '2025-09-07', // Independência
    '2025-10-12', // N.S. Aparecida
    '2025-11-02', // Finados
    '2025-11-15', // Proclamação da República
    '2025-12-25', // Natal
  ]);
  
  // Vacation periods
  const isVacation = (date: Date): boolean => {
    const month = date.getMonth();
    const day = date.getDate();
    
    // January vacation (until Feb 2)
    if (month === 0) return true;
    if (month === 1 && day < 3) return true;
    
    // July vacation (July 1-31)
    if (month === 6) return true;
    
    // December vacation (Dec 20 onwards)
    if (month === 11 && day >= 20) return true;
    
    return false;
  };
  
  schools.forEach(school => {
    // Each school has slightly different calendar (variation in planning days)
    const extraNonSchoolDays = new Set<string>();
    const numExtraDays = rng.nextInt(3, 8);
    
    for (let i = 0; i < numExtraDays; i++) {
      const month = rng.nextInt(2, 10);
      const day = rng.nextInt(1, 28);
      extraNonSchoolDays.add(`2025-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
    }
    
    for (let month = 0; month < 12; month++) {
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      
      for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day);
        const dateStr = date.toISOString().split('T')[0];
        const dayOfWeek = date.getDay();
        
        // Is it a school day?
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
        const isHoliday = holidays.has(dateStr);
        const isVacationDay = isVacation(date);
        const isExtraDay = extraNonSchoolDays.has(dateStr);
        
        const isSchoolDay = !isWeekend && !isHoliday && !isVacationDay && !isExtraDay;
        
        calendar.push({
          schoolId: school.id,
          date: dateStr,
          isSchoolDay,
        });
      }
    }
  });
  
  return calendar;
}

// Assign attendance patterns to schools
function getSchoolAttendancePattern(schoolId: string): 'low' | 'medium' | 'high' {
  const idx = schools.findIndex(s => s.id === schoolId);
  const shuffledIndices = rng.shuffle([...Array(schools.length).keys()]);
  const position = shuffledIndices.indexOf(idx);
  
  // 15% critical/alert (low), 70% OK (medium), 15% excellent (high)
  if (position < Math.floor(schools.length * 0.15)) return 'low';
  if (position >= Math.floor(schools.length * 0.85)) return 'high';
  return 'medium';
}

// Generate daily attendance
export function generateAttendanceDaily(
  students: Student[], 
  calendar: SchoolCalendar[]
): AttendanceDaily[] {
  const attendance: AttendanceDaily[] = [];
  
  // Pre-compute school patterns
  const schoolPatterns = new Map<string, 'low' | 'medium' | 'high'>();
  schools.forEach(s => {
    schoolPatterns.set(s.id, getSchoolAttendancePattern(s.id));
  });
  
  // Pre-compute calendar by school
  const calendarBySchool = new Map<string, Map<string, boolean>>();
  calendar.forEach(c => {
    if (!calendarBySchool.has(c.schoolId)) {
      calendarBySchool.set(c.schoolId, new Map());
    }
    calendarBySchool.get(c.schoolId)!.set(c.date, c.isSchoolDay);
  });
  
  // Rainy months have higher absence
  const isRainyMonth = (date: string): boolean => {
    const month = parseInt(date.split('-')[1]);
    return [4, 5, 6].includes(month); // April, May, June
  };
  
  // Post-holiday dates
  const postHolidayDates = new Set([
    '2025-03-05', // After Carnaval
    '2025-04-22', // After Easter/Tiradentes
    '2025-05-02', // After Labor Day
    '2025-06-20', // After Corpus Christi
  ]);
  
  students.forEach(student => {
    if (student.enrollmentStatus !== 'active') return;
    
    const schoolCalendar = calendarBySchool.get(student.schoolId);
    if (!schoolCalendar) return;
    
    const pattern = schoolPatterns.get(student.schoolId)!;
    
    // Individual student tendency
    const studentTendency = rng.next();
    let baseAbsenceRate: number;
    
    if (studentTendency < 0.1) {
      // 10% of students are chronic absentees
      baseAbsenceRate = pattern === 'low' ? 0.35 : pattern === 'medium' ? 0.28 : 0.22;
    } else if (studentTendency < 0.25) {
      // 15% have moderate issues
      baseAbsenceRate = pattern === 'low' ? 0.20 : pattern === 'medium' ? 0.15 : 0.10;
    } else {
      // 75% are regular attendees
      baseAbsenceRate = pattern === 'low' ? 0.08 : pattern === 'medium' ? 0.05 : 0.02;
    }
    
    // Generate streak patterns for some students
    const hasStreakPattern = rng.next() < 0.08;
    let currentStreak = 0;
    const streakStartDate = hasStreakPattern 
      ? `2025-${String(rng.nextInt(8, 11)).padStart(2, '0')}-${String(rng.nextInt(1, 20)).padStart(2, '0')}`
      : null;
    
    schoolCalendar.forEach((isSchoolDay, date) => {
      if (!isSchoolDay) return;
      
      let absenceRate = baseAbsenceRate;
      
      // Adjust for rainy season
      if (isRainyMonth(date)) {
        absenceRate *= 1.4;
      }
      
      // Adjust for post-holiday
      if (postHolidayDates.has(date)) {
        absenceRate *= 1.6;
      }
      
      // Monday effect
      const dayOfWeek = new Date(date).getDay();
      if (dayOfWeek === 1) {
        absenceRate *= 1.2;
      }
      
      // Friday effect
      if (dayOfWeek === 5) {
        absenceRate *= 1.1;
      }
      
      // Streak pattern
      if (hasStreakPattern && streakStartDate && date >= streakStartDate) {
        if (currentStreak < rng.nextInt(3, 8)) {
          absenceRate = 1; // Will be absent
          currentStreak++;
        }
      }
      
      const isAbsent = rng.next() < Math.min(absenceRate, 0.95);
      const isJustified = isAbsent && rng.next() < 0.15;
      
      attendance.push({
        studentId: student.id,
        date,
        absent: isAbsent,
        justified: isJustified,
      });
    });
  });
  
  return attendance;
}

// Generate class-based attendance (for component view)
export function generateAttendanceClass(
  students: Student[],
  calendar: SchoolCalendar[]
): AttendanceClass[] {
  const attendance: AttendanceClass[] = [];
  
  // Pre-compute calendar by school
  const calendarBySchool = new Map<string, string[]>();
  calendar.forEach(c => {
    if (c.isSchoolDay) {
      if (!calendarBySchool.has(c.schoolId)) {
        calendarBySchool.set(c.schoolId, []);
      }
      calendarBySchool.get(c.schoolId)!.push(c.date);
    }
  });
  
  students.forEach(student => {
    if (student.enrollmentStatus !== 'active') return;
    
    const schoolDays = calendarBySchool.get(student.schoolId);
    if (!schoolDays) return;
    
    // Each day has classes in different components
    schoolDays.forEach(date => {
      // 4-5 classes per day
      const dayComponents = rng.shuffle([...components]).slice(0, rng.nextInt(4, 5));
      
      dayComponents.forEach(component => {
        const classesPlanned = rng.nextInt(1, 2); // 1-2 classes per component per day
        const absenceChance = 0.08; // Base 8% absence per class
        const absences = rng.next() < absenceChance ? 1 : 0;
        
        attendance.push({
          studentId: student.id,
          date,
          component,
          classesPlanned,
          absences: Math.min(absences, classesPlanned),
        });
      });
    });
  });
  
  return attendance;
}

// Cache generated data
let cachedClasses: SchoolClass[] | null = null;
let cachedStudents: Student[] | null = null;
let cachedCalendar: SchoolCalendar[] | null = null;
let cachedAttendanceDaily: AttendanceDaily[] | null = null;
let cachedAttendanceClass: AttendanceClass[] | null = null;

export function getClasses(): SchoolClass[] {
  if (!cachedClasses) {
    cachedClasses = generateClasses();
  }
  return cachedClasses;
}

export function getStudents(): Student[] {
  if (!cachedStudents) {
    cachedStudents = generateStudents(getClasses());
  }
  return cachedStudents;
}

export function getCalendar(): SchoolCalendar[] {
  if (!cachedCalendar) {
    cachedCalendar = generateCalendar();
  }
  return cachedCalendar;
}

export function getAttendanceDaily(): AttendanceDaily[] {
  if (!cachedAttendanceDaily) {
    cachedAttendanceDaily = generateAttendanceDaily(getStudents(), getCalendar());
  }
  return cachedAttendanceDaily;
}

export function getAttendanceClass(): AttendanceClass[] {
  if (!cachedAttendanceClass) {
    cachedAttendanceClass = generateAttendanceClass(getStudents(), getCalendar());
  }
  return cachedAttendanceClass;
}
