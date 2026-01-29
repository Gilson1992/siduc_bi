import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Cell,
  Legend,
  LabelList,
} from 'recharts';
import { cn } from '@/lib/utils';

// Colors from our design system - Electric Cyan & Deep Indigo
const COLORS = {
  primary: 'hsl(192, 100%, 50%)',
  deepIndigo: 'hsl(218, 48%, 20%)',
  ok: 'hsl(142, 60%, 40%)',
  alert: 'hsl(38, 92%, 50%)',
  critical: 'hsl(0, 72%, 50%)',
  muted: 'hsl(218, 30%, 45%)',
};

interface SchoolRankingChartProps {
  data: Array<{
    name: string;
    slug: string;
    attendance: number;
    criticalPercent: number;
  }>;
  maxItems?: number;
  className?: string;
  onBarClick?: (slug: string) => void;
}

export function SchoolRankingChart({ data, maxItems = 10, className, onBarClick }: SchoolRankingChartProps) {
  const chartData = data.slice(0, maxItems).map(d => ({
    name: d.name.length > 25 ? d.name.substring(0, 22) + '...' : d.name,
    fullName: d.name,
    slug: d.slug,
    attendance: d.attendance,
    criticalPercent: d.criticalPercent,
  }));

  const getBarColor = (attendance: number) => {
    if (attendance < 75) return COLORS.critical;
    if (attendance < 80) return COLORS.alert;
    return COLORS.ok;
  };

  const handleBarClick = (data: { slug: string }) => {
    if (onBarClick) {
      onBarClick(data.slug);
    }
  };

  return (
    <div className={cn('chart-container', className)}>
      <h3 className="section-title">Ranking de Escolas (Menor → Maior Frequência)</h3>
      <ResponsiveContainer width="100%" height={400}>
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 20%, 88%)" />
          <XAxis 
            type="number" 
            domain={[0, 100]} 
            tickFormatter={(v) => `${v}%`}
            stroke="hsl(215, 15%, 45%)"
            fontSize={12}
          />
          <YAxis 
            type="category" 
            dataKey="name" 
            width={180}
            stroke="hsl(215, 15%, 45%)"
            fontSize={11}
          />
          <Tooltip
            formatter={(value: number) => [`${value.toFixed(1)}%`, 'Frequência']}
            labelFormatter={(label, payload) => payload?.[0]?.payload?.fullName || label}
            contentStyle={{
              backgroundColor: 'hsl(0, 0%, 100%)',
              border: '1px solid hsl(214, 20%, 88%)',
              borderRadius: '8px',
            }}
          />
          <Bar 
            dataKey="attendance" 
            radius={[0, 4, 4, 0]}
            onClick={(data) => handleBarClick(data)}
            style={{ cursor: onBarClick ? 'pointer' : 'default' }}
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={getBarColor(entry.attendance)} style={{ cursor: onBarClick ? 'pointer' : 'default' }} />
            ))}
            <LabelList
              dataKey="attendance"
              position="right"
              formatter={(v: number) => `${v.toFixed(1)}%`}
              fill="hsl(var(--foreground))"
              fontSize={11}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

interface TrendChartProps {
  data: Array<{
    label: string;
    attendance: number;
  }>;
  className?: string;
}

export function TrendChart({ data, className }: TrendChartProps) {
  return (
    <div className={cn('chart-container', className)}>
      <h3 className="section-title">Tendência de Frequência (Semanal)</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 20%, 88%)" />
          <XAxis 
            dataKey="label" 
            stroke="hsl(215, 15%, 45%)"
            fontSize={12}
          />
          <YAxis 
            domain={[70, 100]} 
            tickFormatter={(v) => `${v}%`}
            stroke="hsl(215, 15%, 45%)"
            fontSize={12}
          />
          <Tooltip
            formatter={(value: number) => [`${value.toFixed(1)}%`, 'Frequência']}
            contentStyle={{
              backgroundColor: 'hsl(0, 0%, 100%)',
              border: '1px solid hsl(214, 20%, 88%)',
              borderRadius: '8px',
            }}
          />
          <Line 
            type="monotone" 
            dataKey="attendance" 
            stroke={COLORS.primary}
            strokeWidth={2}
            dot={{ fill: COLORS.primary, strokeWidth: 2 }}
            activeDot={{ r: 6, fill: COLORS.primary }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

interface ShiftComparisonChartProps {
  data: Array<{
    shift: string;
    attendance: number;
    criticalPercent: number;
  }>;
  className?: string;
}

export function ShiftComparisonChart({ data, className }: ShiftComparisonChartProps) {
  return (
    <div className={cn('chart-container', className)}>
      <h3 className="section-title">Comparativo por Turno</h3>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 20%, 88%)" />
          <XAxis 
            dataKey="shift" 
            stroke="hsl(215, 15%, 45%)"
            fontSize={12}
          />
          <YAxis 
            domain={[0, 100]} 
            tickFormatter={(v) => `${v}%`}
            stroke="hsl(215, 15%, 45%)"
            fontSize={12}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'hsl(0, 0%, 100%)',
              border: '1px solid hsl(214, 20%, 88%)',
              borderRadius: '8px',
            }}
          />
          <Legend />
          <Bar 
            dataKey="attendance" 
            name="Frequência Média" 
            fill={COLORS.primary} 
            radius={[4, 4, 0, 0]}
          >
            <LabelList
              dataKey="attendance"
              position="top"
              formatter={(v: number) => `${v.toFixed(1)}%`}
              fill="hsl(var(--foreground))"
              fontSize={11}
            />
          </Bar>
          <Bar 
            dataKey="criticalPercent" 
            name="% Críticos" 
            fill={COLORS.critical} 
            radius={[4, 4, 0, 0]}
          >
            <LabelList
              dataKey="criticalPercent"
              position="top"
              formatter={(v: number) => `${v.toFixed(1)}%`}
              fill="hsl(var(--foreground))"
              fontSize={11}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

interface ComponentChartProps {
  data: Array<{
    component: string;
    averageAttendance: number;
    totalAbsences: number;
  }>;
  className?: string;
}

export function ComponentChart({ data, className }: ComponentChartProps) {
  const getBarColor = (attendance: number) => {
    if (attendance < 75) return COLORS.critical;
    if (attendance < 80) return COLORS.alert;
    return COLORS.ok;
  };

  return (
    <div className={cn('chart-container', className)}>
      <h3 className="section-title">Frequência por Componente Curricular</h3>
      <ResponsiveContainer width="100%" height={350}>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 20%, 88%)" />
          <XAxis 
            type="number" 
            domain={[0, 100]} 
            tickFormatter={(v) => `${v}%`}
            stroke="hsl(215, 15%, 45%)"
            fontSize={12}
          />
          <YAxis 
            type="category" 
            dataKey="component" 
            width={140}
            stroke="hsl(215, 15%, 45%)"
            fontSize={12}
          />
          <Tooltip
            formatter={(value: number) => [`${value.toFixed(1)}%`, 'Frequência']}
            contentStyle={{
              backgroundColor: 'hsl(0, 0%, 100%)',
              border: '1px solid hsl(214, 20%, 88%)',
              borderRadius: '8px',
            }}
          />
          <Bar dataKey="averageAttendance" radius={[0, 4, 4, 0]}>
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={getBarColor(entry.averageAttendance)} />
            ))}
            <LabelList
              dataKey="averageAttendance"
              position="right"
              formatter={(v: number) => `${v.toFixed(1)}%`}
              fill="hsl(var(--foreground))"
              fontSize={11}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
