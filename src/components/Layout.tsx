import { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  School, 
  GitCompare, 
  BookOpen, 
  Info,
  Settings,
  Menu,
  X,
  AlertTriangle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { useAppContext } from '@/contexts/AppContext';
import { useState } from 'react';

interface LayoutProps {
  children: ReactNode;
}

const navItems = [
  { path: '/', label: 'Visão Executiva', icon: LayoutDashboard },
  { path: '/escolas', label: 'Escolas', icon: School },
  { path: '/comparativos', label: 'Comparativos', icon: GitCompare },
  { path: '/componentes', label: 'Componentes', icon: BookOpen },
  { path: '/sobre', label: 'Sobre', icon: Info },
];

function NavLink({ path, label, icon: Icon, onClick }: { 
  path: string; 
  label: string; 
  icon: typeof LayoutDashboard;
  onClick?: () => void;
}) {
  const location = useLocation();
  const isActive = location.pathname === path || 
    (path !== '/' && location.pathname.startsWith(path));

  return (
    <Link
      to={path}
      onClick={onClick}
      className={cn(
        'flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors',
        isActive 
          ? 'bg-primary text-primary-foreground' 
          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
      )}
    >
      <Icon className="h-4 w-4" />
      {label}
    </Link>
  );
}

export function Layout({ children }: LayoutProps) {
  const { filters } = useAppContext();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              {/* Mobile menu button */}
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="lg:hidden">
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-72 p-0">
                  <div className="p-4 border-b border-border">
                    <h2 className="font-semibold text-lg">Menu</h2>
                  </div>
                  <nav className="p-4 space-y-1">
                    {navItems.map(item => (
                      <NavLink 
                        key={item.path} 
                        {...item} 
                        onClick={() => setMobileOpen(false)}
                      />
                    ))}
                  </nav>
                </SheetContent>
              </Sheet>

              <Link to="/" className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                  <School className="h-5 w-5 text-primary-foreground" />
                </div>
                <div className="hidden sm:block">
                  <h1 className="text-sm font-bold text-foreground leading-tight">
                    Frequência Escolar
                  </h1>
                  <p className="text-xs text-muted-foreground">
                    Goiana/PE • {filters.year}
                  </p>
                </div>
              </Link>
            </div>

            {/* Desktop nav */}
            <nav className="hidden lg:flex items-center gap-1">
              {navItems.map(item => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={cn(
                    'px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                    (item.path === '/' ? location.pathname === '/' : location.pathname.startsWith(item.path))
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <Link to="/sobre">
              <Button variant="ghost" size="icon">
                <Settings className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Demo banner */}
      <div className="bg-status-alert-bg border-b border-status-alert/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2">
          <div className="flex items-center gap-2 text-status-alert text-sm">
            <AlertTriangle className="h-4 w-4" />
            <span className="font-medium">
              Dados demonstrativos (fictícios) — escolas reais de Goiana/PE
            </span>
          </div>
        </div>
      </div>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-border mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <p className="text-xs text-muted-foreground text-center">
            Painel Público de Frequência Escolar — Município de Goiana/PE • Dados fictícios para demonstração
          </p>
        </div>
      </footer>
    </div>
  );
}
