// Types for i-Educar - School Management Dashboard

// ============================================================================
// Ocupação (Capacity & Enrollment)
// ============================================================================

export interface ClassCapacity {
  classId: string;
  capacity: number | null; // null = not informed
}

export interface CapacityDefault {
  schoolId: string;
  grade: string;
  shift: string;
  defaultCapacity: number;
}

export type OccupationLevel = 'ociosa' | 'ok' | 'alta' | 'superlotada' | 'pendente';

export interface ClassOccupation {
  classId: string;
  className: string;
  schoolId: string;
  schoolName: string;
  grade: string;
  gradeLevel: 'EI' | 'Fund I' | 'Fund II';
  shift: string;
  capacity: number | null;
  capacitySource: 'turma' | 'padrao' | 'nenhum';
  activeEnrollments: number;
  occupationPercent: number | null;
  level: OccupationLevel;
}

export interface SchoolOccupationStats {
  schoolId: string;
  schoolName: string;
  district: string;
  totalClasses: number;
  classesWithCapacity: number;
  capacityPercent: number;
  totalCapacity: number;
  totalEnrollments: number;
  averageOccupation: number;
  overcrowdedCount: number;
  idleCount: number;
}

export interface OccupationSnapshot {
  date: string;
  capacity: number | null;
  enrollments: number;
  occupationPercent: number | null;
}

export interface OccupationFilterState {
  startDate: string;
  endDate: string;
  schoolId: string;
  district: string;
  grade: string;
  gradeLevel: 'all' | 'EI' | 'Fund I' | 'Fund II';
  shift: 'all' | 'Manhã' | 'Tarde' | 'Noite' | 'Integral';
  mode: 'snapshot' | 'timeseries';
}

// ============================================================================
// Movimentação (Enrollment Events)
// ============================================================================

export type EnrollmentEventType = 
  | 'ENTRADA' 
  | 'TRANSFERENCIA' 
  | 'CANCELAMENTO' 
  | 'ABANDONO' 
  | 'CONCLUSAO';

export interface EnrollmentEvent {
  id: string;
  enrollmentId: string;
  studentId: string;
  schoolId: string;
  classId: string;
  date: string;
  eventType: EnrollmentEventType;
  meta?: string;
}

export interface MovementStats {
  entradas: number;
  transferencias: number;
  cancelamentos: number;
  abandono: number;
  conclusao: number;
  saidas: number; // transfer + cancel + abandono
  saldo: number; // entradas - saidas
  baseMatriculas: number;
  taxaTransferencia: number;
  taxaAbandono: number;
  taxaCancelamento: number;
}

export interface SchoolMovementStats extends MovementStats {
  schoolId: string;
  schoolName: string;
  district: string;
  grade?: string;
  shift?: string;
}

export interface TimeSeriesMovement {
  period: string;
  periodLabel: string;
  entradas: number;
  transferencias: number;
  cancelamentos: number;
  abandono: number;
  saldo: number;
}

export interface MovementHeatmapCell {
  period: string;
  periodLabel: string;
  totalEvents: number;
  intensity: number; // 0-1 normalized
}

export interface MovementFilterState {
  startDate: string;
  endDate: string;
  schoolId: string;
  district: string;
  grade: string;
  gradeLevel: 'all' | 'EI' | 'Fund I' | 'Fund II';
  shift: 'all' | 'Manhã' | 'Tarde' | 'Noite' | 'Integral';
  groupBy: 'week' | 'month';
  mode: 'events' | 'unique_students';
}
