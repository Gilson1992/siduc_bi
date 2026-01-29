import { useMemo } from 'react';
import { Layout } from '@/components/Layout';
import { GlobalFilters } from '@/components/GlobalFilters';
import { DataTable } from '@/components/DataTable';
import { ShiftComparisonChart } from '@/components/Charts';
import { AttendanceHeatmap } from '@/components/Heatmap';
import { useAppContext } from '@/contexts/AppContext';
import { useAttendanceData } from '@/hooks/useAttendanceData';

export default function Comparatives() {
  const { filters, thresholds } = useAppContext();
  const { schools, classes } = useAttendanceData(filters, thresholds);

  // Group data for heatmap
  const heatmapData = useMemo(() => {
    const schoolGrades = new Map<string, Map<string, { attendance: number; critical: number; count: number }>>();
    
    classes.forEach(cls => {
      if (!schoolGrades.has(cls.schoolId)) {
        schoolGrades.set(cls.schoolId, new Map());
      }
      const grades = schoolGrades.get(cls.schoolId)!;
      
      if (!grades.has(cls.grade)) {
        grades.set(cls.grade, { attendance: 0, critical: 0, count: 0 });
      }
      
      const entry = grades.get(cls.grade)!;
      entry.attendance += cls.averageAttendance;
      entry.critical += cls.criticalPercent;
      entry.count += 1;
    });

    return schools
      .slice(0, 15)
      .map(school => ({
        school: school.schoolName,
        schoolId: school.schoolId,
        grades: Array.from(schoolGrades.get(school.schoolId)?.entries() || []).map(([grade, data]) => ({
          grade,
          attendance: data.count > 0 ? data.attendance / data.count : 0,
          criticalPercent: data.count > 0 ? data.critical / data.count : 0,
        })),
      }));
  }, [schools, classes]);

  // Shift comparison data
  const shiftData = useMemo(() => {
    const shifts = new Map<string, { attendance: number; critical: number; count: number }>();
    
    classes.forEach(cls => {
      if (!shifts.has(cls.shift)) {
        shifts.set(cls.shift, { attendance: 0, critical: 0, count: 0 });
      }
      const entry = shifts.get(cls.shift)!;
      entry.attendance += cls.averageAttendance;
      entry.critical += cls.criticalPercent;
      entry.count += 1;
    });

    return Array.from(shifts.entries()).map(([shift, data]) => ({
      shift,
      attendance: data.count > 0 ? data.attendance / data.count : 0,
      criticalPercent: data.count > 0 ? data.critical / data.count : 0,
    }));
  }, [classes]);

  // Grade level comparison
  const gradeLevelData = useMemo(() => {
    const levels = new Map<string, { attendance: number; critical: number; students: number; count: number }>();
    
    classes.forEach(cls => {
      if (!levels.has(cls.gradeLevel)) {
        levels.set(cls.gradeLevel, { attendance: 0, critical: 0, students: 0, count: 0 });
      }
      const entry = levels.get(cls.gradeLevel)!;
      entry.attendance += cls.averageAttendance;
      entry.critical += cls.criticalCount;
      entry.students += cls.totalStudents;
      entry.count += 1;
    });

    return Array.from(levels.entries()).map(([level, data]) => ({
      level,
      label: level === 'EI' ? 'Ed. Infantil' : level === 'Fund I' ? 'Fundamental I' : 'Fundamental II',
      attendance: data.count > 0 ? data.attendance / data.count : 0,
      criticalCount: data.critical,
      students: data.students,
      criticalPercent: data.students > 0 ? (data.critical / data.students) * 100 : 0,
    }));
  }, [classes]);

  return (
    <Layout>
      <div className="page-header">
        <h1 className="page-title">Comparativos</h1>
        <p className="page-subtitle">
          Análise comparativa entre escolas, séries, turmas e turnos
        </p>
      </div>

      <GlobalFilters className="mb-6" showAttendanceType={false} />

      {/* Shift Comparison */}
      <div className="mb-8">
        <ShiftComparisonChart data={shiftData} />
      </div>

      {/* Grade Level Comparison */}
      <div className="chart-container mb-8">
        <h3 className="section-title">Comparativo por Etapa de Ensino</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {gradeLevelData.map(level => (
            <div 
              key={level.level}
              className="p-4 rounded-lg border border-border bg-muted/20"
            >
              <p className="text-sm font-medium text-muted-foreground">{level.label}</p>
              <p className={`text-2xl font-bold mt-1 ${
                level.attendance < thresholds.criticalBelow 
                  ? 'text-status-critical'
                  : level.attendance < thresholds.alertBelow
                    ? 'text-status-alert'
                    : 'text-status-ok'
              }`}>
                {level.attendance.toFixed(1)}%
              </p>
              <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                <span>{level.students.toLocaleString()} alunos</span>
                <span className="text-status-critical">
                  {level.criticalCount} críticos ({level.criticalPercent.toFixed(1)}%)
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Heatmap */}
      <div className="mb-8">
        <AttendanceHeatmap data={heatmapData} maxSchools={15} />
      </div>

      {/* Classes Ranking */}
      <div className="chart-container">
        <h3 className="section-title">Ranking de Turmas (Pior → Melhor)</h3>
        <DataTable
          data={classes.slice(0, 50)}
          columns={[
            {
              key: 'schoolName',
              header: 'Escola',
              render: (c) => (
                <span className="text-sm">{c.schoolName}</span>
              ),
              sortable: true,
              sortValue: (c) => c.schoolName,
            },
            {
              key: 'className',
              header: 'Turma',
              render: (c) => (
                <span className="font-medium">{c.className}</span>
              ),
              sortable: true,
              sortValue: (c) => c.className,
            },
            {
              key: 'gradeLevel',
              header: 'Etapa',
              render: (c) => c.gradeLevel,
              sortable: true,
              sortValue: (c) => c.gradeLevel,
            },
            {
              key: 'shift',
              header: 'Turno',
              render: (c) => c.shift,
            },
            {
              key: 'totalStudents',
              header: 'Alunos',
              render: (c) => c.totalStudents,
              sortable: true,
              sortValue: (c) => c.totalStudents,
              className: 'text-right',
            },
            {
              key: 'averageAttendance',
              header: 'Frequência',
              render: (c) => (
                <span className={
                  c.averageAttendance < thresholds.criticalBelow 
                    ? 'text-status-critical font-medium'
                    : c.averageAttendance < thresholds.alertBelow
                      ? 'text-status-alert font-medium'
                      : 'text-status-ok font-medium'
                }>
                  {c.averageAttendance.toFixed(1)}%
                </span>
              ),
              sortable: true,
              sortValue: (c) => c.averageAttendance,
              className: 'text-right',
            },
            {
              key: 'criticalPercent',
              header: '% Críticos',
              render: (c) => (
                <span className="text-status-critical">
                  {c.criticalPercent.toFixed(1)}%
                </span>
              ),
              sortable: true,
              sortValue: (c) => c.criticalPercent,
              className: 'text-right',
            },
          ]}
          searchPlaceholder="Buscar turma ou escola..."
          searchKeys={['schoolName', 'className']}
          exportFilename="ranking-turmas-goiana"
        />
      </div>
    </Layout>
  );
}
