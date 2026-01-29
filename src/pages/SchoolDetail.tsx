import { useParams, useNavigate, Link } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { GlobalFilters } from '@/components/GlobalFilters';
import { KPICard } from '@/components/KPICard';
import { DataTable } from '@/components/DataTable';
import { StatusBadge } from '@/components/StatusBadge';
import { StudentPresenceCalendar } from '@/components/StudentPresenceCalendar';
import { useAppContext } from '@/contexts/AppContext';
import { useAttendanceData } from '@/hooks/useAttendanceData';
import { getSchoolBySlug } from '@/data/schools';
import { 
  Users, 
  AlertTriangle, 
  AlertCircle, 
  TrendingUp, 
  ChevronLeft,
  Eye,
  Phone
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useState } from 'react';
import { StudentAttendanceStats } from '@/types/attendance';
import { useMemo } from 'react';

export default function SchoolDetail() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { filters, thresholds } = useAppContext();
  const { getStudentDailyPresence, students: allStudents, classes: allClasses } = useAttendanceData(filters, thresholds);
  
  const school = getSchoolBySlug(slug || '');

  const students = useMemo(() => {
    if (!school?.id) return [];
    return allStudents.filter(s => s.schoolId === school.id);
  }, [allStudents, school?.id]);

  const classes = useMemo(() => {
    if (!school?.id) return [];
    return allClasses.filter(c => c.schoolId === school.id);
  }, [allClasses, school?.id]);
  
  const [selectedStudent, setSelectedStudent] = useState<StudentAttendanceStats | null>(null);

  if (!school) {
    return (
      <Layout>
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold mb-2">Escola não encontrada</h1>
          <p className="text-muted-foreground mb-4">
            A escola solicitada não foi encontrada no sistema.
          </p>
          <Button onClick={() => navigate('/escolas')}>
            <ChevronLeft className="h-4 w-4 mr-2" />
            Voltar para lista
          </Button>
        </div>
      </Layout>
    );
  }

  // Calculate school stats
  const totalStudents = students.length;
  const criticalCount = students.filter(s => s.status === 'critical').length;
  const alertCount = students.filter(s => s.status === 'alert').length;
  const avgAttendance = totalStudents > 0 
    ? students.reduce((sum, s) => sum + (s.attendancePercent || 0), 0) / totalStudents
    : 0;
  const totalAbsences = students.reduce((sum, s) => sum + s.absences, 0);
  const absencesPer100 = totalStudents > 0 ? (totalAbsences / totalStudents) * 100 : 0;

  // Top students for intervention
  const priorityStudents = students
    .filter(s => s.priorityScore > 0)
    .slice(0, 20);

  return (
    <Layout>
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
        <Link to="/escolas" className="hover:text-foreground transition-colors">
          Escolas
        </Link>
        <span>/</span>
        <span className="text-foreground font-medium">{school.name}</span>
      </div>

      <div className="page-header">
        <h1 className="page-title">{school.name}</h1>
        <p className="page-subtitle">
          Painel do Diretor • {school.district}
        </p>
      </div>

      <GlobalFilters className="mb-6" showAttendanceType={false} />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <KPICard
          title="Frequência Média"
          value={`${avgAttendance.toFixed(1)}%`}
          icon={<TrendingUp className="h-5 w-5" />}
          variant={
            avgAttendance < thresholds.criticalBelow ? 'critical' :
            avgAttendance < thresholds.alertBelow ? 'alert' : 'ok'
          }
        />
        <KPICard
          title="Alunos Críticos"
          value={criticalCount.toString()}
          subtitle={`${((criticalCount / totalStudents) * 100).toFixed(1)}% do total`}
          variant="critical"
          icon={<AlertTriangle className="h-5 w-5" />}
        />
        <KPICard
          title="Alunos em Alerta"
          value={alertCount.toString()}
          subtitle={`${((alertCount / totalStudents) * 100).toFixed(1)}% do total`}
          variant="alert"
          icon={<AlertCircle className="h-5 w-5" />}
        />
        <KPICard
          title="Faltas por 100 Alunos"
          value={absencesPer100.toFixed(1)}
          icon={<Users className="h-5 w-5" />}
          tooltip="(Total de faltas ÷ Total de alunos) × 100"
        />
      </div>

      {/* Priority List */}
      <div className="chart-container mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="section-title mb-0">Lista de Ação — Top Alunos para Contato</h3>
            <p className="text-sm text-muted-foreground">
              Ordenado por score de prioridade (críticos e com padrões de ausência)
            </p>
          </div>
        </div>

        <DataTable
          data={priorityStudents}
          columns={[
            {
              key: 'studentName',
              header: 'Aluno',
              render: (s) => (
                <span className="font-medium text-foreground">{s.studentName}</span>
              ),
              sortable: true,
              sortValue: (s) => s.studentName,
            },
            {
              key: 'className',
              header: 'Turma',
              render: (s) => s.className,
              sortable: true,
              sortValue: (s) => s.className,
            },
            {
              key: 'grade',
              header: 'Série',
              render: (s) => s.grade,
              sortable: true,
              sortValue: (s) => s.grade,
            },
            {
              key: 'shift',
              header: 'Turno',
              render: (s) => s.shift,
            },
            {
              key: 'attendancePercent',
              header: 'Frequência',
              render: (s) => (
                <span className={
                  s.status === 'critical' ? 'text-status-critical font-medium' :
                  s.status === 'alert' ? 'text-status-alert font-medium' :
                  'text-status-ok font-medium'
                }>
                  {s.attendancePercent?.toFixed(1) || '-'}%
                </span>
              ),
              sortable: true,
              sortValue: (s) => s.attendancePercent || 0,
              className: 'text-right',
            },
            {
              key: 'status',
              header: 'Status',
              render: (s) => <StatusBadge status={s.status} />,
            },
            {
              key: 'absences7d',
              header: '7d',
              render: (s) => (
                <span className={s.absences7d >= 2 ? 'text-status-critical font-medium' : ''}>
                  {s.absences7d}
                </span>
              ),
              sortable: true,
              sortValue: (s) => s.absences7d,
              className: 'text-center',
            },
            {
              key: 'absences15d',
              header: '15d',
              render: (s) => s.absences15d,
              sortable: true,
              sortValue: (s) => s.absences15d,
              className: 'text-center',
            },
            {
              key: 'absences30d',
              header: '30d',
              render: (s) => s.absences30d,
              sortable: true,
              sortValue: (s) => s.absences30d,
              className: 'text-center',
            },
            {
              key: 'streak',
              header: 'Streak',
              render: (s) => (
                <span className={s.streak >= 3 ? 'text-status-critical font-medium' : ''}>
                  {s.streak}
                </span>
              ),
              sortable: true,
              sortValue: (s) => s.streak,
              className: 'text-center',
            },
            {
              key: 'priorityScore',
              header: 'Score',
              render: (s) => (
                <span className="font-bold text-primary">{s.priorityScore}</span>
              ),
              sortable: true,
              sortValue: (s) => s.priorityScore,
              className: 'text-center',
            },
            {
              key: 'actions',
              header: '',
              render: (s) => (
                <Dialog>
                  <DialogTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => setSelectedStudent(s)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-lg">
                    <DialogHeader>
                      <DialogTitle>Detalhes do Aluno</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <p className="font-semibold text-lg">{s.studentName}</p>
                        <p className="text-sm text-muted-foreground">
                          {s.className} • {s.grade} • {s.shift}
                        </p>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-3 rounded-lg bg-muted">
                          <p className="text-xs text-muted-foreground">Frequência</p>
                          <p className="text-xl font-bold">
                            {s.attendancePercent?.toFixed(1)}%
                          </p>
                        </div>
                        <div className="p-3 rounded-lg bg-muted">
                          <p className="text-xs text-muted-foreground">Status</p>
                          <div className="mt-1">
                            <StatusBadge status={s.status} size="md" />
                          </div>
                        </div>
                        <div className="p-3 rounded-lg bg-muted">
                          <p className="text-xs text-muted-foreground">Total de Faltas</p>
                          <p className="text-xl font-bold">{s.absences}</p>
                        </div>
                        <div className="p-3 rounded-lg bg-muted">
                          <p className="text-xs text-muted-foreground">Dias Letivos</p>
                          <p className="text-xl font-bold">{s.plannedDays}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-2 text-center">
                        <div className="p-2 rounded border">
                          <p className="text-xs text-muted-foreground">7 dias</p>
                          <p className="font-semibold">{s.absences7d}</p>
                        </div>
                        <div className="p-2 rounded border">
                          <p className="text-xs text-muted-foreground">15 dias</p>
                          <p className="font-semibold">{s.absences15d}</p>
                        </div>
                        <div className="p-2 rounded border">
                          <p className="text-xs text-muted-foreground">30 dias</p>
                          <p className="font-semibold">{s.absences30d}</p>
                        </div>
                        <div className="p-2 rounded border">
                          <p className="text-xs text-muted-foreground">Streak</p>
                          <p className="font-semibold">{s.streak}</p>
                        </div>
                      </div>

                      <StudentPresenceCalendar 
                        data={getStudentDailyPresence(s.studentId)} 
                      />
                    </div>
                  </DialogContent>
                </Dialog>
              ),
            },
          ]}
          searchPlaceholder="Buscar aluno..."
          searchKeys={['studentName', 'className', 'grade']}
          exportFilename={`lista-acao-${school.slug}`}
        />
      </div>

      {/* Classes Summary */}
      <div className="chart-container">
        <h3 className="section-title">Resumo por Turma</h3>
        <DataTable
          data={classes}
          columns={[
            {
              key: 'className',
              header: 'Turma',
              render: (c) => (
                <span className="font-medium text-foreground">{c.className}</span>
              ),
              sortable: true,
              sortValue: (c) => c.className,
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
              key: 'criticalCount',
              header: 'Críticos',
              render: (c) => (
                <span className="text-status-critical">{c.criticalCount}</span>
              ),
              sortable: true,
              sortValue: (c) => c.criticalCount,
              className: 'text-right',
            },
            {
              key: 'alertCount',
              header: 'Alertas',
              render: (c) => (
                <span className="text-status-alert">{c.alertCount}</span>
              ),
              sortable: true,
              sortValue: (c) => c.alertCount,
              className: 'text-right',
            },
          ]}
          searchPlaceholder="Buscar turma..."
          searchKeys={['className']}
          exportFilename={`turmas-${school.slug}`}
        />
      </div>
    </Layout>
  );
}
