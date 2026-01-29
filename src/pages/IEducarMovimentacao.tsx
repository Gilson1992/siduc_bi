import { useState, useMemo } from 'react';
import { format, subMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
  Calendar,
  TrendingUp,
  TrendingDown,
  ArrowRightLeft,
  UserMinus,
  Users,
  Search,
  Filter,
  ChevronDown,
  Download,
  Info
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
  Cell,
} from 'recharts';
import { MovementFilterState, SchoolMovementStats } from '@/types/ieducar';
import { useMovementData } from '@/hooks/useMovementData';
import { schools } from '@/data/schools';
import { cn } from '@/lib/utils';

const COLORS = {
  primary: 'hsl(192, 100%, 50%)',
  deepIndigo: 'hsl(218, 48%, 20%)',
  entrada: 'hsl(142, 60%, 45%)',
  transferencia: 'hsl(38, 92%, 50%)',
  cancelamento: 'hsl(0, 72%, 55%)',
  abandono: 'hsl(280, 60%, 50%)',
  saldo: 'hsl(192, 100%, 45%)',
};

const districts = ['Sede', 'Tejucupapo', 'Ponta de Pedras'];

function exportToCSV(data: SchoolMovementStats[], filename: string) {
  const headers = ['Escola', 'Distrito', 'Entradas', 'Transferências', 'Cancelamentos', 'Abandono', 'Saídas', 'Saldo', 'Taxa Transf.', 'Taxa Aband.'];
  const rows = data.map(s => [
    s.schoolName,
    s.district,
    s.entradas,
    s.transferencias,
    s.cancelamentos,
    s.abandono,
    s.saidas,
    s.saldo,
    s.taxaTransferencia.toFixed(1) + '%',
    s.taxaAbandono.toFixed(1) + '%',
  ]);
  
  const csv = [headers, ...rows].map(row => row.join(';')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${filename}.csv`;
  link.click();
}

export default function IEducarMovimentacao() {
  const defaultEndDate = format(new Date(), 'yyyy-MM-dd');
  const defaultStartDate = format(subMonths(new Date(), 6), 'yyyy-MM-dd');
  
  const [filters, setFilters] = useState<MovementFilterState>({
    startDate: defaultStartDate,
    endDate: defaultEndDate,
    schoolId: '',
    district: '',
    grade: '',
    gradeLevel: 'all',
    shift: 'all',
    groupBy: 'month',
    mode: 'events',
  });
  
  const [showFilters, setShowFilters] = useState(false);
  const [tableSearch, setTableSearch] = useState('');
  
  const {
    overallStats,
    schoolStats,
    timeSeries,
    heatmapData,
    availableGrades,
    abandonRanking,
    transferRanking,
  } = useMovementData(filters);
  
  // Filtered schools based on district
  const filteredSchools = useMemo(() => {
    if (!filters.district) return schools;
    return schools.filter(s => s.district === filters.district);
  }, [filters.district]);
  
  // Filter table by search
  const filteredSchoolStats = useMemo(() => {
    if (!tableSearch) return schoolStats;
    const search = tableSearch.toLowerCase();
    return schoolStats.filter(s =>
      s.schoolName.toLowerCase().includes(search) ||
      s.district.toLowerCase().includes(search)
    );
  }, [schoolStats, tableSearch]);
  
  // Heatmap intensity to color
  const getHeatmapColor = (intensity: number) => {
    if (intensity > 0.8) return 'bg-red-600';
    if (intensity > 0.6) return 'bg-orange-500';
    if (intensity > 0.4) return 'bg-yellow-500';
    if (intensity > 0.2) return 'bg-green-400';
    return 'bg-green-200';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Movimentação de Matrícula</h1>
        <p className="text-muted-foreground">
          Entradas, transferências, cancelamentos e abandono
        </p>
      </div>
      
      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <Input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters(f => ({ ...f, startDate: e.target.value }))}
                className="w-36"
              />
              <span className="text-muted-foreground">a</span>
              <Input
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters(f => ({ ...f, endDate: e.target.value }))}
                className="w-36"
              />
            </div>
            
            <Select
              value={filters.groupBy}
              onValueChange={(v: 'week' | 'month') => setFilters(f => ({ ...f, groupBy: v }))}
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="week">Semanal</SelectItem>
                <SelectItem value="month">Mensal</SelectItem>
              </SelectContent>
            </Select>
            
            <Select
              value={filters.mode}
              onValueChange={(v: 'events' | 'unique_students') => setFilters(f => ({ ...f, mode: v }))}
            >
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="events">Eventos</SelectItem>
                <SelectItem value="unique_students">Alunos Únicos</SelectItem>
              </SelectContent>
            </Select>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className="ml-auto"
            >
              <Filter className="h-4 w-4 mr-2" />
              Filtros
              <ChevronDown className={cn('h-4 w-4 ml-2 transition-transform', showFilters && 'rotate-180')} />
            </Button>
          </div>
          
          {showFilters && (
            <div className="mt-4 pt-4 border-t border-border grid grid-cols-2 md:grid-cols-4 gap-3">
              <Select
                value={filters.district || 'all'}
                onValueChange={(v) => setFilters(f => ({ ...f, district: v === 'all' ? '' : v, schoolId: '' }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Distrito" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Distritos</SelectItem>
                  {districts.map(d => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Select
                value={filters.schoolId || 'all'}
                onValueChange={(v) => setFilters(f => ({ ...f, schoolId: v === 'all' ? '' : v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Escola" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as Escolas</SelectItem>
                  {filteredSchools.map(s => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Select
                value={filters.gradeLevel}
                onValueChange={(v: 'all' | 'EI' | 'Fund I' | 'Fund II') => setFilters(f => ({ ...f, gradeLevel: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Nível" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Níveis</SelectItem>
                  <SelectItem value="EI">Ed. Infantil</SelectItem>
                  <SelectItem value="Fund I">Fund. I</SelectItem>
                  <SelectItem value="Fund II">Fund. II</SelectItem>
                </SelectContent>
              </Select>
              
              <Select
                value={filters.shift}
                onValueChange={(v: 'all' | 'Manhã' | 'Tarde' | 'Noite' | 'Integral') => setFilters(f => ({ ...f, shift: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Turno" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Turnos</SelectItem>
                  <SelectItem value="Manhã">Manhã</SelectItem>
                  <SelectItem value="Tarde">Tarde</SelectItem>
                  <SelectItem value="Integral">Integral</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </CardContent>
      </Card>
      
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <TrendingUp className="h-4 w-4 text-green-600" />
                <span className="text-sm">Entradas</span>
              </div>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p>Matrículas efetivadas no período</p>
                </TooltipContent>
              </Tooltip>
            </div>
            <div className="text-2xl font-bold text-green-600">
              +{overallStats.entradas.toLocaleString()}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <TrendingDown className="h-4 w-4 text-red-600" />
                <span className="text-sm">Saídas</span>
              </div>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p>Transferências + Cancelamentos + Abandono</p>
                </TooltipContent>
              </Tooltip>
            </div>
            <div className="text-2xl font-bold text-red-600">
              -{overallStats.saidas.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              T:{overallStats.transferencias} | C:{overallStats.cancelamentos} | A:{overallStats.abandono}
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <ArrowRightLeft className="h-4 w-4" />
                <span className="text-sm">Saldo</span>
              </div>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p>Entradas - Saídas (variação líquida)</p>
                </TooltipContent>
              </Tooltip>
            </div>
            <div className={cn(
              'text-2xl font-bold',
              overallStats.saldo >= 0 ? 'text-green-600' : 'text-red-600'
            )}>
              {overallStats.saldo >= 0 ? '+' : ''}{overallStats.saldo.toLocaleString()}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <UserMinus className="h-4 w-4 text-purple-600" />
                <span className="text-sm">Taxa de Abandono</span>
              </div>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p>Abandonos / Base de matrículas no início do período</p>
                </TooltipContent>
              </Tooltip>
            </div>
            <div className="text-2xl font-bold text-purple-600">
              {overallStats.taxaAbandono.toFixed(1)}%
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Charts Row */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Time Series */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Série Temporal de Movimentações</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timeSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="periodLabel" 
                    tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                    angle={-45}
                    textAnchor="end"
                    height={60}
                  />
                  <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                  <RechartsTooltip 
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                  />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="entradas" 
                    name="Entradas"
                    stroke={COLORS.entrada}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="transferencias" 
                    name="Transferências"
                    stroke={COLORS.transferencia}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="cancelamentos" 
                    name="Cancelamentos"
                    stroke={COLORS.cancelamento}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="abandono" 
                    name="Abandono"
                    stroke={COLORS.abandono}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
        
        {/* Heatmap */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Mapa de Calor — Volume de Eventos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {heatmapData.map((cell, i) => (
                <Tooltip key={i}>
                  <TooltipTrigger>
                    <div 
                      className={cn(
                        'w-12 h-12 rounded flex items-center justify-center text-xs font-medium text-white',
                        getHeatmapColor(cell.intensity)
                      )}
                    >
                      {cell.totalEvents}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{cell.periodLabel}: {cell.totalEvents} eventos</p>
                  </TooltipContent>
                </Tooltip>
              ))}
            </div>
            <div className="flex items-center justify-end gap-2 mt-4 text-xs text-muted-foreground">
              <span>Menos</span>
              <div className="flex gap-1">
                <div className="w-4 h-4 rounded bg-green-200" />
                <div className="w-4 h-4 rounded bg-green-400" />
                <div className="w-4 h-4 rounded bg-yellow-500" />
                <div className="w-4 h-4 rounded bg-orange-500" />
                <div className="w-4 h-4 rounded bg-red-600" />
              </div>
              <span>Mais</span>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Rankings */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Abandonment Ranking */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base text-purple-600">📉 Maior Taxa de Abandono</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {abandonRanking.slice(0, 10).map((s, i) => (
                <div key={s.schoolId} className="flex items-center gap-3 p-2 rounded-lg bg-muted/30">
                  <span className="text-xs font-medium text-muted-foreground w-5">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{s.schoolName}</p>
                    <p className="text-xs text-muted-foreground">{s.abandono} casos</p>
                  </div>
                  <Badge variant={s.taxaAbandono > 5 ? 'destructive' : 'secondary'}>
                    {s.taxaAbandono.toFixed(1)}%
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        
        {/* Transfer Ranking */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base text-yellow-600">🔄 Maior Taxa de Transferência</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {transferRanking.slice(0, 10).map((s, i) => (
                <div key={s.schoolId} className="flex items-center gap-3 p-2 rounded-lg bg-muted/30">
                  <span className="text-xs font-medium text-muted-foreground w-5">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{s.schoolName}</p>
                    <p className="text-xs text-muted-foreground">{s.transferencias} casos</p>
                  </div>
                  <Badge variant={s.taxaTransferencia > 10 ? 'destructive' : 'secondary'}>
                    {s.taxaTransferencia.toFixed(1)}%
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Detail Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Movimentação por Escola</CardTitle>
            <div className="flex items-center gap-2">
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar..."
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => exportToCSV(filteredSchoolStats, 'movimentacao-escolas')}
              >
                <Download className="h-4 w-4 mr-2" />
                CSV
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Escola</TableHead>
                  <TableHead>Distrito</TableHead>
                  <TableHead className="text-right text-green-600">Entradas</TableHead>
                  <TableHead className="text-right text-yellow-600">Transf.</TableHead>
                  <TableHead className="text-right text-red-600">Cancel.</TableHead>
                  <TableHead className="text-right text-purple-600">Aband.</TableHead>
                  <TableHead className="text-right">Saldo</TableHead>
                  <TableHead className="text-right">Taxa Aband.</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSchoolStats.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                      Nenhuma escola encontrada
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredSchoolStats.map(s => (
                    <TableRow key={s.schoolId}>
                      <TableCell className="font-medium truncate max-w-48">{s.schoolName}</TableCell>
                      <TableCell>{s.district}</TableCell>
                      <TableCell className="text-right text-green-600">+{s.entradas}</TableCell>
                      <TableCell className="text-right text-yellow-600">{s.transferencias}</TableCell>
                      <TableCell className="text-right text-red-600">{s.cancelamentos}</TableCell>
                      <TableCell className="text-right text-purple-600">{s.abandono}</TableCell>
                      <TableCell className={cn(
                        'text-right font-medium',
                        s.saldo >= 0 ? 'text-green-600' : 'text-red-600'
                      )}>
                        {s.saldo >= 0 ? '+' : ''}{s.saldo}
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge variant={s.taxaAbandono > 5 ? 'destructive' : s.taxaAbandono > 2 ? 'secondary' : 'outline'}>
                          {s.taxaAbandono.toFixed(1)}%
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
