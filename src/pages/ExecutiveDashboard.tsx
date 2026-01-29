import { useNavigate } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { GlobalFilters } from '@/components/GlobalFilters';
import { KPICard } from '@/components/KPICard';
import { DataTable } from '@/components/DataTable';
import { SchoolRankingChart, TrendChart } from '@/components/Charts';
import { useAppContext } from '@/contexts/AppContext';
import { useAttendanceData } from '@/hooks/useAttendanceData';
import { Users, AlertTriangle, AlertCircle, TrendingUp } from 'lucide-react';
import { SchoolStats } from '@/types/attendance';

export default function ExecutiveDashboard() {
  const navigate = useNavigate();
  const { filters, thresholds } = useAppContext();
  const { network, schools, trends } = useAttendanceData(filters, thresholds);

  const handleSchoolClick = (school: SchoolStats) => {
    navigate(`/escolas/${school.schoolSlug}`);
  };

  return (
    <Layout>
      <div className="page-header">
        <h1 className="page-title">Visão Executivo da Rede</h1>
        <p className="page-subtitle">
          Indicadores de frequência escolar da rede municipal de Goiana/PE
        </p>
      </div>

      <GlobalFilters className="mb-6" />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <KPICard
          title="Frequência Média da Rede"
          value={`${network.averageAttendance.toFixed(1)}%`}
          icon={<TrendingUp className="h-5 w-5" />}
          tooltip="Média ponderada da frequência de todos os alunos ativos no período selecionado"
        />
        <KPICard
          title="Alunos Críticos"
          value={`${network.criticalPercent.toFixed(1)}%`}
          subtitle={`${network.criticalCount.toLocaleString()} alunos`}
          variant="critical"
          icon={<AlertTriangle className="h-5 w-5" />}
          tooltip={`Alunos com frequência abaixo de ${thresholds.criticalBelow}%`}
        />
        <KPICard
          title="Alunos em Alerta"
          value={`${network.alertPercent.toFixed(1)}%`}
          subtitle={`${network.alertCount.toLocaleString()} alunos`}
          variant="alert"
          icon={<AlertCircle className="h-5 w-5" />}
          tooltip={`Alunos com frequência entre ${thresholds.criticalBelow}% e ${thresholds.alertBelow}%`}
        />
        <KPICard
          title="Total de Alunos"
          value={network.totalStudents.toLocaleString()}
          subtitle="matrículas ativas"
          icon={<Users className="h-5 w-5" />}
          tooltip="Total de matrículas ativas no período selecionado"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <SchoolRankingChart
          data={schools.map(s => ({
            name: s.schoolName,
            slug: s.schoolSlug,
            attendance: s.averageAttendance,
            criticalPercent: s.criticalPercent,
          }))}
          maxItems={12}
          onBarClick={(slug) => navigate(`/escolas/${slug}`)}
        />
        <TrendChart
          data={trends.map(t => ({
            label: t.label,
            attendance: t.attendance,
          }))}
        />
      </div>

      {/* Schools Table */}
      <div className="chart-container">
        <h3 className="section-title">Ranking de Escolas</h3>
        <DataTable
          data={schools}
          columns={[
            {
              key: 'schoolName',
              header: 'Escola',
              render: (s) => (
                <span className="font-medium text-foreground">{s.schoolName}</span>
              ),
              sortable: true,
              sortValue: (s) => s.schoolName,
            },
            {
              key: 'district',
              header: 'Distrito',
              render: (s) => s.district,
              sortable: true,
              sortValue: (s) => s.district,
            },
            {
              key: 'totalStudents',
              header: 'Alunos',
              render: (s) => s.totalStudents.toLocaleString(),
              sortable: true,
              sortValue: (s) => s.totalStudents,
              className: 'text-right',
            },
            {
              key: 'averageAttendance',
              header: 'Frequência',
              render: (s) => (
                <span className={
                  s.averageAttendance < thresholds.criticalBelow 
                    ? 'text-status-critical font-medium'
                    : s.averageAttendance < thresholds.alertBelow
                      ? 'text-status-alert font-medium'
                      : 'text-status-ok font-medium'
                }>
                  {s.averageAttendance.toFixed(1)}%
                </span>
              ),
              sortable: true,
              sortValue: (s) => s.averageAttendance,
              className: 'text-right',
            },
            {
              key: 'criticalPercent',
              header: '% Críticos',
              render: (s) => (
                <span className="text-status-critical">
                  {s.criticalPercent.toFixed(1)}%
                </span>
              ),
              sortable: true,
              sortValue: (s) => s.criticalPercent,
              className: 'text-right',
            },
            {
              key: 'alertPercent',
              header: '% Alerta',
              render: (s) => (
                <span className="text-status-alert">
                  {s.alertPercent.toFixed(1)}%
                </span>
              ),
              sortable: true,
              sortValue: (s) => s.alertPercent,
              className: 'text-right',
            },
            {
              key: 'absencesPer100',
              header: 'Faltas/100',
              render: (s) => s.absencesPer100.toFixed(1),
              sortable: true,
              sortValue: (s) => s.absencesPer100,
              className: 'text-right',
            },
          ]}
          searchPlaceholder="Buscar escola..."
          searchKeys={['schoolName', 'district']}
          onRowClick={handleSchoolClick}
          exportFilename="ranking-escolas-goiana"
        />
      </div>
    </Layout>
  );
}
