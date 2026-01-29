// Types for the School Attendance Dashboard - Goiana/PE

export interface School {
  id: string;
  name: string;
  slug: string;
  district: string;
}

export interface SchoolClass {
  id: string;
  schoolId: string;
  year: number;
  grade: string;
  gradeLevel: 'EI' | 'Fund I' | 'Fund II';
  shift: 'Manhã' | 'Tarde' | 'Noite' | 'Integral';
  name: string;
}

export interface Student {
  id: string;
  schoolId: string;
  classId: string;
  name: string;
  enrollmentStatus: 'active' | 'inactive' | 'transferred';
  startDate: string;
  endDate?: string;
}

export interface SchoolCalendar {
  schoolId: string;
  date: string;
  isSchoolDay: boolean;
}

export interface AttendanceDaily {
  studentId: string;
  date: string;
  absent: boolean;
  justified: boolean;
}

export interface AttendanceClass {
  studentId: string;
  date: string;
  component: string;
  classesPlanned: number;
  absences: number;
}

export type AttendanceStatus = 'ok' | 'alert' | 'critical';

export interface StatusThresholds {
  criticalBelow: number; // Below this = Critical
  alertBelow: number;    // Below this but >= critical = Alert
  // >= alertBelow = OK
}

export interface StudentAttendanceStats {
  studentId: string;
  studentName: string;
  schoolId: string;
  schoolName: string;
  classId: string;
  className: string;
  grade: string;
  shift: string;
  plannedDays: number;
  absences: number;
  attendancePercent: number | null;
  status: AttendanceStatus;
  absences7d: number;
  absences15d: number;
  absences30d: number;
  streak: number;
  priorityScore: number;
}

export interface SchoolStats {
  schoolId: string;
  schoolName: string;
  schoolSlug: string;
  district: string;
  totalStudents: number;
  averageAttendance: number;
  criticalCount: number;
  criticalPercent: number;
  alertCount: number;
  alertPercent: number;
  okCount: number;
  absencesPer100: number;
}

export interface ClassStats {
  classId: string;
  className: string;
  schoolId: string;
  schoolName: string;
  grade: string;
  gradeLevel: string;
  shift: string;
  totalStudents: number;
  averageAttendance: number;
  criticalCount: number;
  criticalPercent: number;
  alertCount: number;
  absencesPer100: number;
}

export interface NetworkStats {
  totalStudents: number;
  averageAttendance: number;
  criticalCount: number;
  criticalPercent: number;
  alertCount: number;
  alertPercent: number;
  okCount: number;
}

export interface TrendDataPoint {
  date: string;
  label: string;
  attendance: number;
}

export interface ComponentStats {
  component: string;
  averageAttendance: number;
  totalAbsences: number;
  totalPlanned: number;
}

export interface FilterState {
  year: number;
  startDate: string;
  endDate: string;
  gradeLevel: 'all' | 'EI' | 'Fund I' | 'Fund II';
  shift: 'all' | 'Manhã' | 'Tarde' | 'Noite' | 'Integral';
  attendanceType: 'daily' | 'class';
  enrollmentStatus: 'active' | 'inactive' | 'all';
}

export interface DailyPresence {
  date: string;
  isSchoolDay: boolean;
  present: boolean | null;
  justified: boolean;
}
