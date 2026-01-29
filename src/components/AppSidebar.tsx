import { useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  UserCheck, 
  BookOpen,
  MoreHorizontal,
  LayoutDashboard,
  School,
  GitCompare,
  Info,
  ChevronDown,
  ChevronRight,
  GraduationCap,
  Users,
  ArrowRightLeft
} from 'lucide-react';
import logoSiducWhite from '@/assets/siduc-white.png';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarFooter,
  useSidebar,
} from '@/components/ui/sidebar';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

// Presence sub-routes
const presencaRoutes = [
  { path: '/', label: 'Visão Executiva', icon: LayoutDashboard },
  { path: '/escolas', label: 'Escolas', icon: School },
  { path: '/comparativos', label: 'Comparativos', icon: GitCompare },
  { path: '/componentes', label: 'Componentes', icon: BookOpen },
  { path: '/sobre', label: 'Sobre', icon: Info },
];

// i-Diário routes
const idiarioRoutes = [
  { path: '/i-diario', label: 'Execução de Aulas', icon: LayoutDashboard },
];

// i-Educar routes (NEW)
const ieducarRoutes = [
  { path: '/i-educar/ocupacao', label: 'Enturmação & Ocupação', icon: Users },
  { path: '/i-educar/movimentacao', label: 'Movimentação de Matrícula', icon: ArrowRightLeft },
];

export function AppSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';
  
  // Determine which section is active
  const isPresencaActive = !location.pathname.startsWith('/i-diario') && !location.pathname.startsWith('/i-educar');
  const isIDiarioActive = location.pathname.startsWith('/i-diario');
  const isIEducarActive = location.pathname.startsWith('/i-educar');
  
  // Keep sections expanded based on active route
  const [presencaOpen, setPresencaOpen] = useState(isPresencaActive);
  const [idiarioOpen, setIDiarioOpen] = useState(isIDiarioActive);
  const [ieducarOpen, setIEducarOpen] = useState(isIEducarActive);
  
  // Navigate preserving query params
  const handleNavigate = (path: string) => {
    const params = searchParams.toString();
    navigate(params ? `${path}?${params}` : path);
  };
  
  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex items-center gap-3 px-2 py-3">
          <img 
            src={logoSiducWhite} 
            alt="SIDUC" 
            className="h-10 w-10 object-contain flex-shrink-0"
          />
          {!collapsed && (
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-sm text-sidebar-foreground truncate">
                SIDUC
              </span>
              <span className="text-xs text-sidebar-foreground/70 truncate">
                Goiana/PE • dados simulados
              </span>
            </div>
          )}
        </div>
      </SidebarHeader>
      
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/60">
            Dashboards
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {/* Presença Section */}
              <Collapsible 
                open={presencaOpen} 
                onOpenChange={setPresencaOpen}
                className="group/collapsible"
              >
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton
                      className={cn(
                        'w-full',
                        isPresencaActive && 'bg-sidebar-accent text-sidebar-accent-foreground'
                      )}
                    >
                      <UserCheck className="h-4 w-4" />
                      {!collapsed && (
                        <>
                          <span className="flex-1">Siduc Presença</span>
                          {presencaOpen ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </>
                      )}
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  
                  {!collapsed && (
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {presencaRoutes.map(route => (
                          <SidebarMenuSubItem key={route.path}>
                            <SidebarMenuSubButton
                              onClick={() => handleNavigate(route.path)}
                              isActive={isActive(route.path)}
                              className="cursor-pointer"
                            >
                              <route.icon className="h-4 w-4" />
                              <span>{route.label}</span>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  )}
                </SidebarMenuItem>
              </Collapsible>
              
              {/* i-Diário Section */}
              <Collapsible 
                open={idiarioOpen} 
                onOpenChange={setIDiarioOpen}
                className="group/collapsible"
              >
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton
                      className={cn(
                        'w-full',
                        isIDiarioActive && 'bg-sidebar-accent text-sidebar-accent-foreground'
                      )}
                    >
                      <BookOpen className="h-4 w-4" />
                      {!collapsed && (
                        <>
                          <span className="flex-1">Siduc Diário</span>
                          {idiarioOpen ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </>
                      )}
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  
                  {!collapsed && (
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {idiarioRoutes.map(route => (
                          <SidebarMenuSubItem key={route.path}>
                            <SidebarMenuSubButton
                              onClick={() => handleNavigate(route.path)}
                              isActive={isActive(route.path)}
                              className="cursor-pointer"
                            >
                              <route.icon className="h-4 w-4" />
                              <span>{route.label}</span>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  )}
                </SidebarMenuItem>
              </Collapsible>
              
              {/* i-Educar Section (NEW) */}
              <Collapsible 
                open={ieducarOpen} 
                onOpenChange={setIEducarOpen}
                className="group/collapsible"
              >
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton
                      className={cn(
                        'w-full',
                        isIEducarActive && 'bg-sidebar-accent text-sidebar-accent-foreground'
                      )}
                    >
                      <GraduationCap className="h-4 w-4" />
                      {!collapsed && (
                        <>
                          <span className="flex-1">Siduc Gestão</span>
                          {ieducarOpen ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </>
                      )}
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  
                  {!collapsed && (
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {ieducarRoutes.map(route => (
                          <SidebarMenuSubItem key={route.path}>
                            <SidebarMenuSubButton
                              onClick={() => handleNavigate(route.path)}
                              isActive={isActive(route.path)}
                              className="cursor-pointer"
                            >
                              <route.icon className="h-4 w-4" />
                              <span>{route.label}</span>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  )}
                </SidebarMenuItem>
              </Collapsible>
              
              {/* Outros (placeholder) */}
              <SidebarMenuItem>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <SidebarMenuButton
                      disabled
                      className="opacity-50 cursor-not-allowed"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                      {!collapsed && <span>Outros</span>}
                    </SidebarMenuButton>
                  </TooltipTrigger>
                  <TooltipContent side="right">
                    <p>Em breve</p>
                  </TooltipContent>
                </Tooltip>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      
      <SidebarFooter className="border-t border-sidebar-border">
        <div className="px-4 py-3">
          {!collapsed && (
            <p className="text-xs text-sidebar-foreground/50 text-center">
              Painel Público • 2025
            </p>
          )}
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
