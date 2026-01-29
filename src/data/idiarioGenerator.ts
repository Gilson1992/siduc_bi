import { Teacher, SchedulePlan, DiaryRecord } from '@/types/idiario';
import { schools } from './schools';
import { getClasses, getCalendar } from './seedGenerator';

// Seeded random for reproducibility (separate seed for i-Diário)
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

const rng = new SeededRandom(20250129);

// Brazilian teacher first names
const teacherFirstNames = [
  'Maria', 'Ana', 'José', 'Carlos', 'Paulo', 'Sandra', 'Márcia', 'Antônio',
  'Francisca', 'Rosana', 'Luciana', 'Roberto', 'Fernanda', 'Cláudia', 'Patrícia',
  'Adriana', 'Marcos', 'Simone', 'Cristina', 'Regina', 'Eliana', 'Sérgio',
  'Vera', 'Lúcia', 'Helena', 'Mônica', 'Renata', 'Denise', 'Marta', 'Eduardo'
];

const teacherLastNames = [
  'Silva', 'Santos', 'Oliveira', 'Souza', 'Rodrigues', 'Ferreira', 'Alves',
  'Pereira', 'Lima', 'Gomes', 'Costa', 'Ribeiro', 'Martins', 'Carvalho',
  'Almeida', 'Lopes', 'Soares', 'Fernandes', 'Vieira', 'Barbosa'
];

// Curriculum components
export const curriculumComponents = [
  'Língua Portuguesa',
  'Matemática', 
  'Ciências',
  'História',
  'Geografia',
  'Artes',
  'Educação Física',
  'Inglês'
];

// Generate teachers
export function generateTeachers(): Teacher[] {
  const teachers: Teacher[] = [];
  let teacherCounter = 1;
  
  // Create ~120 teachers distributed across districts
  const districts = ['Sede', 'Tejucupapo', 'Ponta de Pedras'];
  const teachersPerDistrict = { 'Sede': 70, 'Tejucupapo': 30, 'Ponta de Pedras': 20 };
  
  districts.forEach(district => {
    const count = teachersPerDistrict[district as keyof typeof teachersPerDistrict];
    for (let i = 0; i < count; i++) {
      const firstName = rng.pick(teacherFirstNames);
      const lastName = rng.pick(teacherLastNames);
      const secondLastName = rng.pick(teacherLastNames);
      
      teachers.push({
        id: `tch-${String(teacherCounter++).padStart(4, '0')}`,
        name: `${firstName} ${lastName} ${secondLastName}`,
        district,
      });
    }
  });
  
  return teachers;
}

// Assign teachers to classes/components
interface TeacherAssignment {
  classId: string;
  component: string;
  teacherId: string;
}

function generateTeacherAssignments(teachers: Teacher[]): TeacherAssignment[] {
  const assignments: TeacherAssignment[] = [];
  const classes = getClasses();
  
  // Group teachers by district
  const teachersByDistrict = new Map<string, Teacher[]>();
  teachers.forEach(t => {
    const list = teachersByDistrict.get(t.district) || [];
    list.push(t);
    teachersByDistrict.set(t.district, list);
  });
  
  classes.forEach(cls => {
    const school = schools.find(s => s.id === cls.schoolId);
    if (!school) return;
    
    const districtTeachers = teachersByDistrict.get(school.district) || teachers;
    
    // Assign 5-7 components per class
    const classComponents = rng.shuffle([...curriculumComponents]).slice(0, rng.nextInt(5, 7));
    
    classComponents.forEach(component => {
      const teacher = rng.pick(districtTeachers);
      assignments.push({
        classId: cls.id,
        component,
        teacherId: teacher.id,
      });
    });
  });
  
  return assignments;
}

// Generate schedule plan for the year
export function generateSchedulePlan(teachers: Teacher[]): SchedulePlan[] {
  const plans: SchedulePlan[] = [];
  const classes = getClasses();
  const calendar = getCalendar();
  const assignments = generateTeacherAssignments(teachers);
  
  // Build assignment lookup
  const assignmentMap = new Map<string, TeacherAssignment[]>();
  assignments.forEach(a => {
    const key = a.classId;
    const list = assignmentMap.get(key) || [];
    list.push(a);
    assignmentMap.set(key, list);
  });
  
  // Build school day lookup
  const schoolDays = new Map<string, Set<string>>();
  calendar.forEach(c => {
    if (c.isSchoolDay) {
      const set = schoolDays.get(c.schoolId) || new Set();
      set.add(c.date);
      schoolDays.set(c.schoolId, set);
    }
  });
  
  // For each class, generate daily schedule
  classes.forEach(cls => {
    const classAssignments = assignmentMap.get(cls.id) || [];
    const days = schoolDays.get(cls.schoolId);
    if (!days || classAssignments.length === 0) return;
    
    // Create weekly schedule pattern (which components on which days)
    const weeklySchedule: Map<number, TeacherAssignment[]> = new Map();
    
    // Mon-Fri (1-5)
    for (let dow = 1; dow <= 5; dow++) {
      // 2-3 components per day
      const dayComponents = rng.shuffle([...classAssignments]).slice(0, rng.nextInt(2, 3));
      weeklySchedule.set(dow, dayComponents);
    }
    
    // Generate plans for each school day
    days.forEach(date => {
      const dow = new Date(date).getDay();
      if (dow === 0 || dow === 6) return; // Skip weekends
      
      const dayAssignments = weeklySchedule.get(dow) || [];
      
      dayAssignments.forEach(assignment => {
        // 1-2 lessons per component per day
        const lessonsPlanned = rng.nextInt(1, 2);
        
        plans.push({
          schoolId: cls.schoolId,
          classId: cls.id,
          component: assignment.component,
          teacherId: assignment.teacherId,
          date,
          lessonsPlanned,
        });
      });
    });
  });
  
  return plans;
}

// Assign execution patterns to teacher groups
function getTeacherExecutionPattern(teacherId: string, teachers: Teacher[]): 'low' | 'medium' | 'high' {
  const idx = teachers.findIndex(t => t.id === teacherId);
  const shuffledIndices = rng.shuffle([...Array(teachers.length).keys()]);
  const position = shuffledIndices.indexOf(idx);
  
  // 15% low execution (60-75%), 15% excellent (95-100%), 70% medium (80-94%)
  if (position < Math.floor(teachers.length * 0.15)) return 'low';
  if (position >= Math.floor(teachers.length * 0.85)) return 'high';
  return 'medium';
}

// Generate diary records
export function generateDiaryRecords(teachers: Teacher[], plans: SchedulePlan[]): DiaryRecord[] {
  const records: DiaryRecord[] = [];
  
  // Pre-compute teacher patterns
  const teacherPatterns = new Map<string, 'low' | 'medium' | 'high'>();
  teachers.forEach(t => {
    teacherPatterns.set(t.id, getTeacherExecutionPattern(t.id, teachers));
  });
  
  // Group plans by teacher+class+component for consistent behavior
  const planGroups = new Map<string, SchedulePlan[]>();
  plans.forEach(p => {
    const key = `${p.teacherId}-${p.classId}-${p.component}`;
    const list = planGroups.get(key) || [];
    list.push(p);
    planGroups.set(key, list);
  });
  
  // For each plan, decide if it was executed
  plans.forEach(plan => {
    const pattern = teacherPatterns.get(plan.teacherId) || 'medium';
    
    // Base execution rate by pattern
    let executionRate: number;
    switch (pattern) {
      case 'low': executionRate = 0.65 + rng.next() * 0.12; break; // 65-77%
      case 'high': executionRate = 0.94 + rng.next() * 0.06; break; // 94-100%
      default: executionRate = 0.82 + rng.next() * 0.12; break; // 82-94%
    }
    
    // Monday effect - slightly lower
    const dow = new Date(plan.date).getDay();
    if (dow === 1) executionRate *= 0.95;
    
    // Friday effect - slightly lower
    if (dow === 5) executionRate *= 0.97;
    
    // Decide if recorded
    const wasRecorded = rng.next() < executionRate;
    
    if (wasRecorded) {
      // Decide attendance and content
      let hasAttendance: boolean;
      let hasContent: boolean;
      
      if (pattern === 'high') {
        // High performers usually do both
        hasAttendance = rng.next() < 0.98;
        hasContent = rng.next() < 0.95;
      } else if (pattern === 'low') {
        // Low performers often skip one
        hasAttendance = rng.next() < 0.75;
        hasContent = rng.next() < 0.60;
        // But at least one must exist
        if (!hasAttendance && !hasContent) {
          hasAttendance = true;
        }
      } else {
        hasAttendance = rng.next() < 0.92;
        hasContent = rng.next() < 0.85;
        if (!hasAttendance && !hasContent) {
          hasAttendance = true;
        }
      }
      
      records.push({
        schoolId: plan.schoolId,
        classId: plan.classId,
        component: plan.component,
        teacherId: plan.teacherId,
        date: plan.date,
        lessonsRecorded: plan.lessonsPlanned,
        hasAttendance,
        hasContent,
        isExtra: false,
      });
    }
  });
  
  // Generate some extra records (lessons without plans)
  // About 2% of teachers have extra lessons
  const calendar = getCalendar();
  const schoolDays = new Map<string, string[]>();
  calendar.forEach(c => {
    if (c.isSchoolDay) {
      const list = schoolDays.get(c.schoolId) || [];
      list.push(c.date);
      schoolDays.set(c.schoolId, list);
    }
  });
  
  const classes = getClasses();
  const numExtras = Math.floor(plans.length * 0.02);
  
  for (let i = 0; i < numExtras; i++) {
    const cls = rng.pick(classes);
    const teacher = rng.pick(teachers);
    const component = rng.pick(curriculumComponents);
    const days = schoolDays.get(cls.schoolId) || [];
    
    if (days.length === 0) continue;
    
    const date = rng.pick(days);
    
    // Check if there's already a plan for this combination
    const hasPlan = plans.some(p => 
      p.classId === cls.id && 
      p.component === component && 
      p.date === date
    );
    
    if (!hasPlan) {
      records.push({
        schoolId: cls.schoolId,
        classId: cls.id,
        component,
        teacherId: teacher.id,
        date,
        lessonsRecorded: rng.nextInt(1, 2),
        hasAttendance: rng.next() < 0.85,
        hasContent: rng.next() < 0.80,
        isExtra: true,
      });
    }
  }
  
  return records;
}

// Cache generated data
let cachedTeachers: Teacher[] | null = null;
let cachedSchedulePlans: SchedulePlan[] | null = null;
let cachedDiaryRecords: DiaryRecord[] | null = null;

export function getTeachers(): Teacher[] {
  if (!cachedTeachers) {
    cachedTeachers = generateTeachers();
  }
  return cachedTeachers;
}

export function getSchedulePlans(): SchedulePlan[] {
  if (!cachedSchedulePlans) {
    cachedSchedulePlans = generateSchedulePlan(getTeachers());
  }
  return cachedSchedulePlans;
}

export function getDiaryRecords(): DiaryRecord[] {
  if (!cachedDiaryRecords) {
    cachedDiaryRecords = generateDiaryRecords(getTeachers(), getSchedulePlans());
  }
  return cachedDiaryRecords;
}
