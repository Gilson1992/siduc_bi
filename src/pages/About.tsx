import { useState } from 'react';
import { Layout } from '@/components/Layout';
import { useAppContext } from '@/contexts/AppContext';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { 
  Calculator, 
  Info, 
  Settings, 
  BookOpen,
  AlertTriangle,
  AlertCircle,
  CheckCircle,
  Target
} from 'lucide-react';

export default function About() {
  const { thresholds, setThresholds } = useAppContext();
  const [localThresholds, setLocalThresholds] = useState(thresholds);

  const handleSave = () => {
    setThresholds(localThresholds);
  };

  const handleReset = () => {
    const defaults = { criticalBelow: 75, alertBelow: 80 };
    setLocalThresholds(defaults);
    setThresholds(defaults);
  };

  return (
    <Layout>
      <div className="page-header">
        <h1 className="page-title">Sobre o Painel</h1>
        <p className="page-subtitle">
          Metodologia, regras de negócio e configurações
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Settings Panel */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Configurações
            </CardTitle>
            <CardDescription>
              Ajuste as faixas de status
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="critical" className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-status-critical" />
                Crítico abaixo de (%)
              </Label>
              <Input
                id="critical"
                type="number"
                min={0}
                max={100}
                value={localThresholds.criticalBelow}
                onChange={(e) => setLocalThresholds(t => ({ 
                  ...t, 
                  criticalBelow: Number(e.target.value) 
                }))}
              />
              <p className="text-xs text-muted-foreground">
                Alunos com frequência abaixo deste valor são considerados críticos
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="alert" className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-status-alert" />
                Alerta abaixo de (%)
              </Label>
              <Input
                id="alert"
                type="number"
                min={0}
                max={100}
                value={localThresholds.alertBelow}
                onChange={(e) => setLocalThresholds(t => ({ 
                  ...t, 
                  alertBelow: Number(e.target.value) 
                }))}
              />
              <p className="text-xs text-muted-foreground">
                Alunos com frequência entre crítico e este valor ficam em alerta
              </p>
            </div>

            <Separator />

            <div className="flex gap-2">
              <Button onClick={handleSave} className="flex-1">
                Salvar
              </Button>
              <Button variant="outline" onClick={handleReset}>
                Resetar
              </Button>
            </div>

            <div className="p-3 rounded-lg bg-muted/50 space-y-2">
              <p className="text-xs font-medium">Faixas atuais:</p>
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-3 w-3 text-status-critical" />
                <span className="text-xs">Crítico: &lt; {thresholds.criticalBelow}%</span>
              </div>
              <div className="flex items-center gap-2">
                <AlertCircle className="h-3 w-3 text-status-alert" />
                <span className="text-xs">Alerta: {thresholds.criticalBelow}% - {thresholds.alertBelow}%</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-3 w-3 text-status-ok" />
                <span className="text-xs">OK: ≥ {thresholds.alertBelow}%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Methodology */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5" />
              Metodologia de Cálculo
            </CardTitle>
            <CardDescription>
              Baseada nas regras do i-Educar
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h4 className="font-medium mb-2">1. Frequência (%)</h4>
              <div className="p-3 rounded-lg bg-muted font-mono text-sm">
                frequência_pct = (1 - faltas_total / previsto_total) × 100
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                Onde <code>previsto_total</code> são os dias letivos (ou aulas previstas) e 
                <code> faltas_total</code> são as faltas registradas no período.
              </p>
            </div>

            <div>
              <h4 className="font-medium mb-2">2. Dias Letivos</h4>
              <p className="text-sm text-muted-foreground">
                São considerados dias letivos aqueles marcados no calendário escolar, 
                excluindo fins de semana, feriados e recessos. O sistema usa o calendário 
                específico de cada escola para maior precisão.
              </p>
            </div>

            <div>
              <h4 className="font-medium mb-2">3. Janelas Móveis</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• <strong>Faltas 7d:</strong> Faltas nos últimos 7 dias letivos</li>
                <li>• <strong>Faltas 15d:</strong> Faltas nos últimos 15 dias letivos</li>
                <li>• <strong>Faltas 30d:</strong> Faltas nos últimos 30 dias letivos</li>
              </ul>
            </div>

            <div>
              <h4 className="font-medium mb-2">4. Streak (Sequência de Faltas)</h4>
              <p className="text-sm text-muted-foreground">
                Conta quantos dias letivos consecutivos o aluno faltou até o último dia 
                do período selecionado. Útil para identificar padrões de abandono.
              </p>
            </div>

            <div>
              <h4 className="font-medium mb-2 flex items-center gap-2">
                <Target className="h-4 w-4" />
                5. Score de Prioridade
              </h4>
              <div className="p-3 rounded-lg bg-muted text-sm space-y-1">
                <p>+3 pontos se status = Crítico</p>
                <p>+2 pontos se status = Alerta</p>
                <p>+2 pontos se streak ≥ 3</p>
                <p>+1 ponto se faltas_7d ≥ 2</p>
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                Alunos com maior score devem ter prioridade nas ações de busca ativa.
              </p>
            </div>

            <div>
              <h4 className="font-medium mb-2">6. Faltas por 100 Alunos</h4>
              <div className="p-3 rounded-lg bg-muted font-mono text-sm">
                faltas_100 = (total_faltas / qtd_alunos) × 100
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                Indicador normalizado que permite comparar escolas/turmas de diferentes tamanhos.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Data Info */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Info className="h-5 w-5" />
              Sobre os Dados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium mb-2">Escolas</h4>
                <p className="text-sm text-muted-foreground">
                  As 23 escolas listadas são <strong>reais</strong> da rede municipal de Goiana/PE. 
                  Os dados de alunos, turmas e frequência são <strong>fictícios</strong>, 
                  gerados para demonstração do sistema.
                </p>
              </div>
              <div>
                <h4 className="font-medium mb-2">Período</h4>
                <p className="text-sm text-muted-foreground">
                  Os dados cobrem o ano letivo de 2025 (fevereiro a novembro), com aproximadamente 
                  200 dias letivos por escola. Variações refletem calendários específicos.
                </p>
              </div>
              <div>
                <h4 className="font-medium mb-2">Padrões Simulados</h4>
                <p className="text-sm text-muted-foreground">
                  A simulação inclui padrões realistas: mais faltas em meses chuvosos (abril-junho), 
                  após feriados, e às segundas-feiras. Algumas escolas têm desempenho 
                  propositalmente pior para demonstrar os alertas.
                </p>
              </div>
              <div>
                <h4 className="font-medium mb-2">Privacidade</h4>
                <p className="text-sm text-muted-foreground">
                  Todos os nomes de alunos são gerados aleatoriamente e não correspondem a 
                  pessoas reais. Este é um ambiente de demonstração.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
