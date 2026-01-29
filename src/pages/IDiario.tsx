import { useState, useMemo } from 'react';
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
  Calendar,
  TrendingUp,
  AlertTriangle,
  Plus,
  Search,
  Filter,
  ChevronDown,
  X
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
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
  Cell,
} from 'recharts';
import { DiaryFilterState, RegistrationMode, PendingItem } from '@/types/idiario';
import { useDiaryData } from '@/hooks/useDiaryData';
import { schools } from '@/data/schools';
import { getClasses } from '@/data/seedGenerator';
import { cn } from '@/lib/utils';
// Color constants
const COLORS = {
  primary: 'hsl(192, 100%, 50%)',
  deepIndigo: 'hsl(218, 48%, 20%)',
  ok: 'hsl(142, 60%, 40%)',
  alert: 'hsl(38, 92%, 50%)',
  critical: 'hsl(0, 72%, 50%)',
  muted: 'hsl(218, 30%, 45%)',
};

const registrationModeLabels: Record<RegistrationMode, string> = {
  minimum: 'Mínimo (Chamada OU Conteúdo)',
  strong: 'Forte (Chamada E Conteúdo)',
  attendance_only: 'Somente Chamada',
  content_only: 'Somente Conteúdo',
};

const districts = ['Sede', 'Tejucupapo', 'Ponta de Pedras'];

// Get all classes for filtering
const allClasses = getClasses();

export default function IDiario() {
  // Default date range: last 3 months
  const defaultEndDate = format(new Date(), 'yyyy-MM-dd');
  const defaultStartDate = format(subMonths(new Date(), 3), 'yyyy-MM-dd');
  
  const [filters, setFilters] = useState<DiaryFilterState>({
    startDate: defaultStartDate,
    endDate: defaultEndDate,
    schoolId: '',
    district: '',
    classId: '',
    gradeLevel: 'all',
    shift: 'all',
    component: '',
    teacherId: '',
    registrationMode: 'minimum',
  });
  
  const [showFilters, setShowFilters] = useState(false);
  const [pendingSearch, setPendingSearch] = useState('');
  const [drilldownItem, setDrilldownItem] = useState<PendingItem | null>(null);
  
  const {
    teachers,
    classes,
    components,
    overallStats,
    classRankings,
    componentRankings,
    teacherRankings,
    pendingItems,
    weeklyTrend,
    getDayDetails,
  } = useDiaryData(filters);
  
  // Filtered schools based on district
  const filteredSchools = useMemo(() => {
    if (!filters.district) return schools;
    return schools.filter(s => s.district === filters.district);
  }, [filters.district]);
  
  // Filtered classes based on school and other filters
  const filteredClasses = useMemo(() => {
    return allClasses.filter(cls => {
      if (filters.schoolId && cls.schoolId !== filters.schoolId) return false;
      if (filters.district) {
        const school = schools.find(s => s.id === cls.schoolId);
        if (!school || school.district !== filters.district) return false;
      }
      if (filters.gradeLevel !== 'all' && cls.gradeLevel !== filters.gradeLevel) return false;
      if (filters.shift !== 'all' && cls.shift !== filters.shift) return false;
      return true;
    });
  }, [filters.schoolId, filters.district, filters.gradeLevel, filters.shift]);
  
  // Filtered teachers based on district
  const filteredTeachers = useMemo(() => {
    if (!filters.district) return teachers;
    return teachers.filter(t => t.district === filters.district);
  }, [teachers, filters.district]);
  
  // Day details for drilldown
  const dayDetails = useMemo(() => {
    if (!drilldownItem) return [];
    return getDayDetails(drilldownItem.classId, drilldownItem.component, drilldownItem.teacherId);
  }, [drilldownItem, getDayDetails]);
  
  // Filter pending items by search
  const filteredPendingItems = useMemo(() => {
    if (!pendingSearch) return pendingItems.slice(0, 50);
    const search = pendingSearch.toLowerCase();
    return pendingItems
      .filter(item => 
        item.schoolName.toLowerCase().includes(search) ||
        item.className.toLowerCase().includes(search) ||
        item.component.toLowerCase().includes(search) ||
        item.teacherName.toLowerCase().includes(search)
      )
      .slice(0, 50);
  }, [pendingItems, pendingSearch]);
  
  // Get status color based on percentage
  const getStatusColor = (percent: number) => {
    if (percent >= 90) return 'text-green-600';
    if (percent >= 75) return 'text-yellow-600';
    return 'text-red-600';
  };
  
  const getBarColor = (percent: number) => {
    if (percent >= 90) return COLORS.ok;
    if (percent >= 75) return COLORS.alert;
    return COLORS.critical;
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">i-Diário</h1>
        <p className="text-muted-foreground">
          Execução de Aulas — Planejado × Registrado
        </p>
      </div>
      
      {/* Filters Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* Date Range */}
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
            
            {/* Registration Mode */}
            <Select
              value={filters.registrationMode}
              onValueChange={(v: RegistrationMode) => setFilters(f => ({ ...f, registrationMode: v }))}
            >
              <SelectTrigger className="w-64">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(registrationModeLabels).map(([value, label]) => (
                  <SelectItem key={value} value={value}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            {/* Toggle More Filters */}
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
          
          {/* Expanded Filters */}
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
                onValueChange={(v) => setFilters(f => ({ ...f, schoolId: v === 'all' ? '' : v, classId: '' }))}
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
                value={filters.classId || 'all'}
                onValueChange={(v) => setFilters(f => ({ ...f, classId: v === 'all' ? '' : v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Turma" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as Turmas</SelectItem>
                  {filteredClasses.slice(0, 100).map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.name} - {schools.find(s => s.id === c.schoolId)?.name.substring(0, 20)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Select
                value={filters.component || 'all'}
                onValueChange={(v) => setFilters(f => ({ ...f, component: v === 'all' ? '' : v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Componente" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Componentes</SelectItem>
                  {components.map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Select
                value={filters.teacherId || 'all'}
                onValueChange={(v) => setFilters(f => ({ ...f, teacherId: v === 'all' ? '' : v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Professor" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Professores</SelectItem>
                  {filteredTeachers.slice(0, 50).map(t => (
                    <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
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
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <TrendingUp className="h-4 w-4" />
              <span className="text-sm">Execução</span>
            </div>
            <div className={cn('text-2xl font-bold', getStatusColor(overallStats.executionPercent))}>
              {overallStats.executionPercent.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {overallStats.recordedLessons.toLocaleString()} / {overallStats.plannedLessons.toLocaleString()} aulas
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <TrendingUp className="h-4 w-4" />
              <span className="text-sm">Execução Completa</span>
            </div>
            <div className={cn('text-2xl font-bold', getStatusColor(overallStats.executionStrongPercent))}>
              {overallStats.executionStrongPercent.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Chamada E Conteúdo
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <AlertTriangle className="h-4 w-4" />
              <span className="text-sm">Backlog</span>
            </div>
            <div className="text-2xl font-bold text-foreground">
              {overallStats.backlog.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              aulas não registradas
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Plus className="h-4 w-4" />
              <span className="text-sm">Aulas Extras</span>
            </div>
            <div className="text-2xl font-bold text-primary">
              {overallStats.extraLessons.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              fora do planejamento
            </p>
          </CardContent>
        </Card>
      </div>
      
      {/* Charts Row */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Weekly Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Tendência Semanal</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weeklyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="weekLabel" 
                    tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                    angle={-45}
                    textAnchor="end"
                    height={60}
                  />
                  <YAxis 
                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                    domain={[0, 100]}
                  />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                    formatter={(value: number, name: string) => [
                      name === 'executionPercent' ? `${value.toFixed(1)}%` : value.toLocaleString(),
                      name === 'executionPercent' ? 'Execução' : 'Backlog'
                    ]}
                  />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="executionPercent" 
                    name="Execução %" 
                    stroke={COLORS.primary}
                    strokeWidth={2}
                    dot={{ fill: COLORS.primary, r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
        
        {/* Component Ranking */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Execução por Componente</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart 
                  data={componentRankings} 
                  layout="vertical"
                  margin={{ left: 100 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis 
                    type="number" 
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                  />
                  <YAxis 
                    type="category" 
                    dataKey="component"
                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                    width={95}
                  />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                    formatter={(value: number) => [`${value.toFixed(1)}%`, 'Execução']}
                  />
                  <Bar dataKey="executionPercent" radius={[0, 4, 4, 0]}>
                    {componentRankings.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={getBarColor(entry.executionPercent)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Rankings Row */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Class Ranking (worst first) */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Turmas com Menor Execução</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {classRankings.slice(0, 10).map((cls, i) => (
                <div key={cls.classId} className="flex items-center gap-3 p-2 rounded-lg bg-muted/30">
                  <span className="text-xs font-medium text-muted-foreground w-5">
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{cls.className}</p>
                    <p className="text-xs text-muted-foreground truncate">{cls.schoolName}</p>
                  </div>
                  <Badge variant={cls.executionPercent < 75 ? 'destructive' : cls.executionPercent < 90 ? 'secondary' : 'default'}>
                    {cls.executionPercent.toFixed(0)}%
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        
        {/* Teacher Ranking (worst first) */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Professores com Menor Execução</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {teacherRankings.slice(0, 10).map((t, i) => (
                <div key={t.teacherId} className="flex items-center gap-3 p-2 rounded-lg bg-muted/30">
                  <span className="text-xs font-medium text-muted-foreground w-5">
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{t.teacherName}</p>
                    <p className="text-xs text-muted-foreground">
                      {t.backlog} aulas pendentes
                    </p>
                  </div>
                  <Badge variant={t.executionPercent < 75 ? 'destructive' : t.executionPercent < 90 ? 'secondary' : 'default'}>
                    {t.executionPercent.toFixed(0)}%
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Pending Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Pendências (Backlog {'>'} 0)</CardTitle>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar..."
                value={pendingSearch}
                onChange={(e) => setPendingSearch(e.target.value)}
                className="pl-9"
              />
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
                  <TableHead>Componente</TableHead>
                  <TableHead>Professor</TableHead>
                  <TableHead className="text-right">Planejadas</TableHead>
                  <TableHead className="text-right">Registradas</TableHead>
                  <TableHead className="text-right">Backlog</TableHead>
                  <TableHead className="text-right">Execução</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPendingItems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                      Nenhuma pendência encontrada
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPendingItems.map((item, i) => (
                    <TableRow 
                      key={`${item.classId}-${item.component}-${item.teacherId}`}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => setDrilldownItem(item)}
                    >
                      <TableCell className="font-medium truncate max-w-32">
                        {item.schoolName}
                      </TableCell>
                      <TableCell>{item.className}</TableCell>
                      <TableCell>{item.component}</TableCell>
                      <TableCell className="truncate max-w-32">{item.teacherName}</TableCell>
                      <TableCell className="text-right">{item.plannedLessons}</TableCell>
                      <TableCell className="text-right">{item.recordedLessons}</TableCell>
                      <TableCell className="text-right font-medium text-red-600">
                        {item.backlog}
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge variant={item.executionPercent < 75 ? 'destructive' : item.executionPercent < 90 ? 'secondary' : 'default'}>
                          {item.executionPercent.toFixed(0)}%
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          {pendingItems.length > 50 && (
            <p className="text-xs text-muted-foreground mt-2 text-center">
              Mostrando 50 de {pendingItems.length} pendências
            </p>
          )}
        </CardContent>
      </Card>
      
      {/* Drilldown Modal */}
      <Dialog open={!!drilldownItem} onOpenChange={(open) => !open && setDrilldownItem(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Detalhes — {drilldownItem?.className}</DialogTitle>
            <p className="text-sm text-muted-foreground">
              {drilldownItem?.component} • {drilldownItem?.teacherName}
            </p>
          </DialogHeader>
          
          <div className="flex-1 overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead className="text-right">Planejadas</TableHead>
                  <TableHead className="text-right">Registradas</TableHead>
                  <TableHead className="text-center">Chamada</TableHead>
                  <TableHead className="text-center">Conteúdo</TableHead>
                  <TableHead className="text-center">Extra?</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dayDetails.map(day => (
                  <TableRow key={day.date}>
                    <TableCell>
                      {format(new Date(day.date), 'dd/MM/yyyy (EEE)', { locale: ptBR })}
                    </TableCell>
                    <TableCell className="text-right">{day.plannedLessons}</TableCell>
                    <TableCell className="text-right">
                      <span className={day.recordedLessons < day.plannedLessons ? 'text-red-600' : ''}>
                        {day.recordedLessons}
                      </span>
                    </TableCell>
                    <TableCell className="text-center">
                      {day.hasAttendance ? '✓' : '—'}
                    </TableCell>
                    <TableCell className="text-center">
                      {day.hasContent ? '✓' : '—'}
                    </TableCell>
                    <TableCell className="text-center">
                      {day.isExtra && <Badge variant="outline">Extra</Badge>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
