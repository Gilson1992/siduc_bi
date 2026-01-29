import { useState, useMemo } from 'react';
import { format, subMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
  Calendar,
  Users,
  AlertTriangle,
  MinusCircle,
  Search,
  Filter,
  ChevronDown,
  Download,
  Info,
  Building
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
  Cell,
  LineChart,
  Line,
} from 'recharts';
import { OccupationFilterState, ClassOccupation, OccupationLevel } from '@/types/ieducar';
import { useOccupationData } from '@/hooks/useOccupationData';
import { schools } from '@/data/schools';
import { cn } from '@/lib/utils';

const COLORS = {
  primary: 'hsl(192, 100%, 50%)',
  deepIndigo: 'hsl(218, 48%, 20%)',
  ok: 'hsl(142, 60%, 40%)',
  alta: 'hsl(38, 92%, 50%)',
  superlotada: 'hsl(0, 72%, 50%)',
  ociosa: 'hsl(218, 30%, 60%)',
  pendente: 'hsl(218, 20%, 75%)',
};

const levelLabels: Record<OccupationLevel, string> = {
  ociosa: 'Ociosa',
  ok: 'OK',
  alta: 'Alta',
  superlotada: 'Superlotada',
  pendente: 'Pendente',
};

const levelColors: Record<OccupationLevel, string> = {
  ociosa: 'bg-slate-500',
  ok: 'bg-green-600',
  alta: 'bg-yellow-500',
  superlotada: 'bg-red-600',
  pendente: 'bg-gray-400',
};

const districts = ['Sede', 'Tejucupapo', 'Ponta de Pedras'];

function exportToCSV(data: ClassOccupation[], filename: string) {
  const headers = ['Escola', 'Turma', 'Série', 'Turno', 'Vagas', 'Matrículas', 'Ocupação %', 'Classificação', 'Fonte Capacidade'];
  const rows = data.map(c => [
    c.schoolName,
    c.className,
    c.grade,
    c.shift,
    c.capacity ?? 'N/I',
    c.activeEnrollments,
    c.occupationPercent?.toFixed(1) ?? 'N/A',
    levelLabels[c.level],
    c.capacitySource,
  ]);
  
  const csv = [headers, ...rows].map(row => row.join(';')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${filename}.csv`;
  link.click();
}

export default function IEducarOcupacao() {
  const defaultEndDate = format(new Date(), 'yyyy-MM-dd');
  const defaultStartDate = format(subMonths(new Date(), 3), 'yyyy-MM-dd');
  
  const [filters, setFilters] = useState<OccupationFilterState>({
    startDate: defaultStartDate,
    endDate: defaultEndDate,
    schoolId: '',
    district: '',
    grade: '',
    gradeLevel: 'all',
    shift: 'all',
    mode: 'snapshot',
  });
  
  const [showFilters, setShowFilters] = useState(false);
  const [tableSearch, setTableSearch] = useState('');
  const [drilldownClass, setDrilldownClass] = useState<ClassOccupation | null>(null);
  
  const {
    classOccupations,
    schoolStats,
    overallStats,
    getClassHistory,
    availableGrades,
    overcrowdedClasses,
    idleClasses,
  } = useOccupationData(filters);
  
  // Filtered schools based on district
  const filteredSchools = useMemo(() => {
    if (!filters.district) return schools;
    return schools.filter(s => s.district === filters.district);
  }, [filters.district]);
  
  // History for drilldown
  const classHistory = useMemo(() => {
    if (!drilldownClass) return [];
    return getClassHistory(drilldownClass.classId);
  }, [drilldownClass, getClassHistory]);
  
  // Filter table by search
  const filteredOccupations = useMemo(() => {
    if (!tableSearch) return classOccupations;
    const search = tableSearch.toLowerCase();
    return classOccupations.filter(c =>
      c.schoolName.toLowerCase().includes(search) ||
      c.className.toLowerCase().includes(search) ||
      c.grade.toLowerCase().includes(search)
    );
  }, [classOccupations, tableSearch]);
  
  // School chart data
  const schoolChartData = useMemo(() => {
    return schoolStats
      .filter(s => s.averageOccupation > 0)
      .sort((a, b) => b.averageOccupation - a.averageOccupation)
      .slice(0, 15)
      .map(s => ({
        name: s.schoolName.replace('Escola Municipal ', '').substring(0, 20),
        fullName: s.schoolName,
        occupation: s.averageOccupation,
      }));
  }, [schoolStats]);
  
  const getBarColor = (percent: number) => {
    if (percent > 100) return COLORS.superlotada;
    if (percent > 95) return COLORS.alta;
    if (percent >= 70) return COLORS.ok;
    return COLORS.ociosa;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Enturmação & Ocupação</h1>
        <p className="text-muted-foreground">
          Taxa de ocupação de turmas — Vagas × Matrículas Ativas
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
                value={filters.endDate}
                onChange={(e) => setFilters(f => ({ ...f, endDate: e.target.value }))}
                className="w-36"
              />
              <span className="text-xs text-muted-foreground">(data de referência)</span>
            </div>
            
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
              
              <Select
                value={filters.grade || 'all'}
                onValueChange={(v) => setFilters(f => ({ ...f, grade: v === 'all' ? '' : v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Série/Ano" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as Séries</SelectItem>
                  {availableGrades.map(g => (
                    <SelectItem key={g} value={g}>{g}</SelectItem>
                  ))}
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
                <Building className="h-4 w-4" />
                <span className="text-sm">Turmas Elegíveis</span>
              </div>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p>Turmas ativas no período selecionado</p>
                </TooltipContent>
              </Tooltip>
            </div>
            <div className="text-2xl font-bold text-foreground">
              {overallStats.totalClasses}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <Users className="h-4 w-4" />
                <span className="text-sm">Capacidade Informada</span>
              </div>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p>% de turmas com capacidade cadastrada (turma ou padrão)</p>
                </TooltipContent>
              </Tooltip>
            </div>
            <div className="text-2xl font-bold text-foreground">
              {overallStats.capacityPercent.toFixed(0)}%
            </div>
            <p className="text-xs text-muted-foreground">
              {overallStats.classesWithCapacity} de {overallStats.totalClasses}
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <AlertTriangle className="h-4 w-4" />
                <span className="text-sm">Superlotadas</span>
              </div>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p>Ocupação &gt; 100% da capacidade</p>
                </TooltipContent>
              </Tooltip>
            </div>
            <div className="text-2xl font-bold text-red-600">
              {overallStats.overcrowdedCount}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <MinusCircle className="h-4 w-4" />
                <span className="text-sm">Ociosas</span>
              </div>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="h-3.5 w-3.5 text-muted-foreground" />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p>Ocupação &lt; 70% da capacidade</p>
                </TooltipContent>
              </Tooltip>
            </div>
            <div className="text-2xl font-bold text-slate-600">
              {overallStats.idleCount}
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* School Occupation Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Ocupação Média por Escola</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart 
                  data={schoolChartData} 
                  layout="vertical"
                  margin={{ left: 10, right: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis 
                    type="number" 
                    domain={[0, 120]}
                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                  />
                  <YAxis 
                    type="category" 
                    dataKey="name"
                    tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                    width={120}
                  />
                  <RechartsTooltip 
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                    formatter={(value: number, name: string, props: any) => [
                      `${value.toFixed(1)}%`,
                      props.payload.fullName
                    ]}
                  />
                  <Bar dataKey="occupation" radius={[0, 4, 4, 0]}>
                    {schoolChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={getBarColor(entry.occupation)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
        
        {/* Rankings */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base text-red-600">🚨 Turmas Superlotadas</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-36 overflow-y-auto">
                {overcrowdedClasses.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhuma turma superlotada</p>
                ) : (
                  overcrowdedClasses.slice(0, 5).map((c, i) => (
                    <div 
                      key={c.classId} 
                      className="flex items-center gap-3 p-2 rounded-lg bg-red-50 dark:bg-red-950/20 cursor-pointer hover:bg-red-100"
                      onClick={() => setDrilldownClass(c)}
                    >
                      <span className="text-xs font-medium text-red-600 w-5">{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{c.className}</p>
                        <p className="text-xs text-muted-foreground truncate">{c.schoolName}</p>
                      </div>
                      <Badge variant="destructive">{c.occupationPercent?.toFixed(0)}%</Badge>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base text-slate-600">📉 Turmas Ociosas</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-36 overflow-y-auto">
                {idleClasses.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhuma turma ociosa</p>
                ) : (
                  idleClasses.slice(0, 5).map((c, i) => (
                    <div 
                      key={c.classId} 
                      className="flex items-center gap-3 p-2 rounded-lg bg-slate-50 dark:bg-slate-950/20 cursor-pointer hover:bg-slate-100"
                      onClick={() => setDrilldownClass(c)}
                    >
                      <span className="text-xs font-medium text-slate-600 w-5">{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{c.className}</p>
                        <p className="text-xs text-muted-foreground truncate">{c.schoolName}</p>
                      </div>
                      <Badge variant="secondary">{c.occupationPercent?.toFixed(0)}%</Badge>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      
      {/* Main Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Ocupação por Turma</CardTitle>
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
                onClick={() => exportToCSV(filteredOccupations, 'ocupacao-turmas')}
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
                  <TableHead>Turma</TableHead>
                  <TableHead>Série</TableHead>
                  <TableHead>Turno</TableHead>
                  <TableHead className="text-right">Vagas</TableHead>
                  <TableHead className="text-right">Matrículas</TableHead>
                  <TableHead className="text-right">Ocupação</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOccupations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                      Nenhuma turma encontrada
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredOccupations.slice(0, 50).map(c => (
                    <TableRow 
                      key={c.classId}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => setDrilldownClass(c)}
                    >
                      <TableCell className="font-medium truncate max-w-40">{c.schoolName}</TableCell>
                      <TableCell>{c.className}</TableCell>
                      <TableCell>{c.grade}</TableCell>
                      <TableCell>{c.shift}</TableCell>
                      <TableCell className="text-right">
                        {c.capacity ?? <span className="text-muted-foreground">N/I</span>}
                        {c.capacitySource === 'padrao' && (
                          <span className="text-xs text-muted-foreground ml-1">*</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">{c.activeEnrollments}</TableCell>
                      <TableCell className="text-right">
                        {c.occupationPercent !== null 
                          ? `${c.occupationPercent.toFixed(0)}%`
                          : <span className="text-muted-foreground">—</span>
                        }
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge className={cn('text-white', levelColors[c.level])}>
                          {levelLabels[c.level]}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          {filteredOccupations.length > 50 && (
            <p className="text-xs text-muted-foreground mt-2 text-center">
              Mostrando 50 de {filteredOccupations.length} turmas
            </p>
          )}
          <p className="text-xs text-muted-foreground mt-2">
            * Capacidade obtida do padrão escola/série/turno
          </p>
        </CardContent>
      </Card>
      
      {/* Drilldown Modal */}
      <Dialog open={!!drilldownClass} onOpenChange={(open) => !open && setDrilldownClass(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Histórico — {drilldownClass?.className}</DialogTitle>
            <p className="text-sm text-muted-foreground">
              {drilldownClass?.schoolName} • {drilldownClass?.grade} • {drilldownClass?.shift}
            </p>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-muted-foreground">Capacidade</p>
                <p className="text-lg font-bold">{drilldownClass?.capacity ?? 'N/I'}</p>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-muted-foreground">Matrículas Atuais</p>
                <p className="text-lg font-bold">{drilldownClass?.activeEnrollments}</p>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-muted-foreground">Ocupação</p>
                <p className="text-lg font-bold">
                  {drilldownClass?.occupationPercent?.toFixed(1) ?? '—'}%
                </p>
              </div>
            </div>
            
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={classHistory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="date" 
                    tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                    tickFormatter={(d) => format(new Date(d), 'MMM', { locale: ptBR })}
                  />
                  <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                  <RechartsTooltip 
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                    labelFormatter={(d) => format(new Date(d), 'MMMM yyyy', { locale: ptBR })}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="enrollments" 
                    name="Matrículas"
                    stroke={COLORS.primary}
                    strokeWidth={2}
                    dot={{ fill: COLORS.primary, r: 3 }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="capacity" 
                    name="Capacidade"
                    stroke={COLORS.deepIndigo}
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
