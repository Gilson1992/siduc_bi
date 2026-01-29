import { ReactNode, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { SidebarProvider, SidebarTrigger, SidebarInset } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/AppSidebar';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useIsMobile } from '@/hooks/use-mobile';

export function ShellLayout() {
  const isMobile = useIsMobile();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (isMobile) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        {/* Mobile Header */}
        <header className="sticky top-0 z-50 bg-card border-b border-border">
          <div className="flex items-center h-14 px-4">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-0">
                <SidebarProvider defaultOpen>
                  <AppSidebar />
                </SidebarProvider>
              </SheetContent>
            </Sheet>
            <span className="ml-3 font-semibold text-foreground">SIDUC</span>
          </div>
        </header>
        
        {/* Mobile Content */}
        <main className="flex-1 p-4">
          <Outlet />
        </main>
        
        {/* Mobile Footer */}
        <footer className="border-t border-border py-3 px-4">
          <p className="text-xs text-muted-foreground text-center">
            Goiana/PE • dados simulados
          </p>
        </footer>
      </div>
    );
  }

  return (
    <SidebarProvider defaultOpen>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        
        <SidebarInset className="flex-1 flex flex-col">
          {/* Desktop Header */}
          <header className="sticky top-0 z-40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
            <div className="flex items-center h-14 px-4">
              <SidebarTrigger className="-ml-1" />
              <div className="ml-4 flex-1" />
            </div>
          </header>
          
          {/* Desktop Content */}
          <main className="flex-1 p-6">
            <div className="max-w-7xl mx-auto">
              <Outlet />
            </div>
          </main>
          
          {/* Desktop Footer */}
          <footer className="border-t border-border mt-auto">
            <div className="max-w-7xl mx-auto px-6 py-4">
              <p className="text-xs text-muted-foreground text-center">
                Painel Público de Frequência Escolar — Município de Goiana/PE
              </p>
            </div>
          </footer>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
