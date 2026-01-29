import { useNavigate } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { GlobalFilters } from '@/components/GlobalFilters';
import { DataTable } from '@/components/DataTable';
import { SchoolRankingChart } from '@/components/Charts';
import { useAppContext } from '@/contexts/AppContext';
import { useAttendanceData } from '@/hooks/useAttendanceData';
import { SchoolStats } from '@/types/attendance';
import { MapPin, ChevronRight } from 'lucide-react';

export default function SchoolsList() {
  const navigate = useNavigate();
  const { filters, thresholds } = useAppContext();
  const { schools } = useAttendanceData(filters, thresholds);

  const handleSchoolClick = (school: SchoolStats) => {
    navigate(`/escolas/${school.schoolSlug}`);
  };

  // Group by district
  const districts = [...new Set(schools.map(s => s.district))].sort();

  return (
    <Layout>
      <div className="page-header">
        <h1 className="page-title">Escolas</h1>
        <p className="page-subtitle">
          Lista completa das escolas da rede municipal
        </p>
      </div>

      <GlobalFilters className="mb-6" showAttendanceType={false} />

      {/* Chart */}
      <div className="mb-8">
        <SchoolRankingChart
          data={schools.map(s => ({
            name: s.schoolName,
            slug: s.schoolSlug,
            attendance: s.averageAttendance,
            criticalPercent: s.criticalPercent,
          }))}
          maxItems={15}
          onBarClick={(slug) => navigate(`/escolas/${slug}`)}
        />
      </div>

      {/* Schools by District */}
      <div className="space-y-6">
        {districts.map(district => {
          const districtSchools = schools.filter(s => s.district === district);
          return (
            <div key={district} className="chart-container">
              <div className="flex items-center gap-2 mb-4">
                <MapPin className="h-4 w-4 text-primary" />
                <h3 className="section-title mb-0">{district}</h3>
                <span className="text-sm text-muted-foreground">
                  ({districtSchools.length} escolas)
                </span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {districtSchools
                  .sort((a, b) => a.averageAttendance - b.averageAttendance)
                  .map(school => (
                    <button
                      key={school.schoolId}
                      onClick={() => handleSchoolClick(school)}
                      className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-muted/50 transition-colors text-left group"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground text-sm truncate">
                          {school.schoolName}
                        </p>
                        <div className="flex items-center gap-3 mt-1">
                          <span className={
                            school.averageAttendance < thresholds.criticalBelow 
                              ? 'text-status-critical text-xs font-medium'
                              : school.averageAttendance < thresholds.alertBelow
                                ? 'text-status-alert text-xs font-medium'
                                : 'text-status-ok text-xs font-medium'
                          }>
                            {school.averageAttendance.toFixed(1)}% freq.
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {school.totalStudents} alunos
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                    </button>
                  ))}
              </div>
            </div>
          );
        })}
      </div>
    </Layout>
  );
}
