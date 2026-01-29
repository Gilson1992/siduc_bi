import { Layout } from '@/components/Layout';
import { GlobalFilters } from '@/components/GlobalFilters';
import { ComponentChart } from '@/components/Charts';
import { DataTable } from '@/components/DataTable';
import { useAppContext } from '@/contexts/AppContext';
import { useAttendanceData } from '@/hooks/useAttendanceData';
import { AlertCircle } from 'lucide-react';

export default function Components() {
  const { filters, thresholds } = useAppContext();
  const { components } = useAttendanceData(filters, thresholds);

  const isEnabled = filters.attendanceType === 'class';

  return (
    <Layout>
      <div className="page-header">
        <h1 className="page-title">Diagnóstico por Componente Curricular</h1>
        <p className="page-subtitle">
          Análise de frequência por disciplina (requer apuração por aula)
        </p>
      </div>

      <GlobalFilters className="mb-6" showAttendanceType={true} />

      {!isEnabled ? (
        <div className="chart-container text-center py-12">
          <AlertCircle className="h-12 w-12 text-status-alert mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Modo de Apuração Incorreto</h3>
          <p className="text-muted-foreground max-w-md mx-auto">
            Esta visualização está disponível apenas quando o tipo de apuração é 
            <strong> "Por Aula"</strong>. Altere o filtro de apuração acima para 
            habilitar esta análise.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Component Chart */}
          <ComponentChart data={components} />

          {/* Components Table */}
          <div className="chart-container">
            <h3 className="section-title">Detalhamento por Componente</h3>
            <DataTable
              data={components}
              columns={[
                {
                  key: 'component',
                  header: 'Componente Curricular',
                  render: (c) => (
                    <span className="font-medium">{c.component}</span>
                  ),
                  sortable: true,
                  sortValue: (c) => c.component,
                },
                {
                  key: 'totalPlanned',
                  header: 'Aulas Previstas',
                  render: (c) => c.totalPlanned.toLocaleString(),
                  sortable: true,
                  sortValue: (c) => c.totalPlanned,
                  className: 'text-right',
                },
                {
                  key: 'totalAbsences',
                  header: 'Faltas',
                  render: (c) => c.totalAbsences.toLocaleString(),
                  sortable: true,
                  sortValue: (c) => c.totalAbsences,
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
              ]}
              exportFilename="componentes-curriculares-goiana"
            />
          </div>

          {/* Methodology note */}
          <div className="p-4 rounded-lg bg-muted/50 border border-border">
            <h4 className="font-medium mb-2">Metodologia de Cálculo</h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• <strong>Aulas Previstas:</strong> Soma das aulas planejadas para o componente no período</li>
              <li>• <strong>Faltas:</strong> Soma das ausências registradas nas aulas do componente</li>
              <li>• <strong>Frequência (%):</strong> 1 - (Faltas ÷ Aulas Previstas) × 100</li>
            </ul>
          </div>
        </div>
      )}
    </Layout>
  );
}
