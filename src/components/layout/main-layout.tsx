import { Header } from './header'

interface MainLayoutProps {
  children: React.ReactNode
}

export function MainLayout({ children }: MainLayoutProps) {
  return (
    <div className="relative flex min-h-screen flex-col bg-gradient-to-br from-slate-50 via-white to-blue-50 dark:from-slate-950 dark:via-slate-900 dark:to-blue-950">
      {/* Enhanced Background Pattern */}
      <div className="absolute inset-0 bg-grid-slate-200/40 dark:bg-grid-slate-700/40 bg-[size:50px_50px] [mask-image:radial-gradient(ellipse_at_center,transparent_20%,black)] pointer-events-none" />
      
      {/* Multiple Gradient Overlays */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-transparent to-purple-500/10 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-tl from-indigo-500/5 via-transparent to-cyan-500/5 pointer-events-none" />
      
      <Header />
      
      <main className="relative flex-1 container max-w-6xl px-4 py-8 md:px-8 lg:py-12">
        <div className="relative z-10">
          {children}
        </div>
      </main>
      
      <footer className="relative z-10 border-t bg-background/80 backdrop-blur-sm">
        <div className="container max-w-6xl px-4 py-8 md:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0">
            <div className="flex items-center space-x-4">
              <p className="text-sm text-muted-foreground">
                © 2024 <span className="font-semibold">声音克隆网站</span>
              </p>
              <div className="w-1 h-1 bg-border rounded-full" />
              <p className="text-sm text-muted-foreground">
                基于 Fish Audio API 开发
              </p>
            </div>
            
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <span>Powered by</span>
              <span className="font-semibold text-primary">AI Technology</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}