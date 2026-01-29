// Types for i-Diário - Teacher Diary Execution Dashboard

export interface Teacher {
  id: string;
  name: string;
  schoolId?: string;
  district: string;
}

export interface SchedulePlan {
  schoolId: string;
  classId: string;
  component: string;
  teacherId: string;
  date: string;
  lessonsPlanned: number; // 0-3
}

export interface DiaryRecord {
  schoolId: string;
  classId: string;
  component: string;
  teacherId: string;
  date: string;
  lessonsRecorded: number; // 0-3
  hasAttendance: boolean;
  hasContent: boolean;
  isExtra: boolean; // record without plan
}

export type RegistrationMode = 'minimum' | 'strong' | 'attendance_only' | 'content_only';

export interface DiaryStats {
  plannedLessons: number;
  recordedLessons: number;
  recordedStrongLessons: number; // both attendance AND content
  executionPercent: number;
  executionStrongPercent: number;
  backlog: number;
  extraLessons: number;
}

export interface TeacherStats extends DiaryStats {
  teacherId: string;
  teacherName: string;
  schoolId?: string;
  schoolName?: string;
}

export interface ClassDiaryStats extends DiaryStats {
  classId: string;
  className: string;
  schoolId: string;
  schoolName: string;
  grade: string;
  shift: string;
}

export interface ComponentDiaryStats extends DiaryStats {
  component: string;
}

export interface SchoolDiaryStats extends DiaryStats {
  schoolId: string;
  schoolName: string;
  district: string;
}

export interface PendingItem {
  schoolId: string;
  schoolName: string;
  classId: string;
  className: string;
  component: string;
  teacherId: string;
  teacherName: string;
  plannedLessons: number;
  recordedLessons: number;
  backlog: number;
  executionPercent: number;
}

export interface DayDetail {
  date: string;
  plannedLessons: number;
  recordedLessons: number;
  hasAttendance: boolean;
  hasContent: boolean;
  isExtra: boolean;
}

export interface WeeklyTrendPoint {
  weekLabel: string;
  weekStart: string;
  executionPercent: number;
  backlog: number;
  planned: number;
  recorded: number;
}

export interface DiaryFilterState {
  startDate: string;
  endDate: string;
  schoolId: string;
  district: string;
  classId: string;
  gradeLevel: 'all' | 'EI' | 'Fund I' | 'Fund II';
  shift: 'all' | 'Manhã' | 'Tarde' | 'Noite' | 'Integral';
  component: string;
  teacherId: string;
  registrationMode: RegistrationMode;
}
