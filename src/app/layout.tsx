import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { MainLayout } from '@/components/layout/main-layout'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: '声音克隆网站',
  description: '基于 Fish Audio API 的声音克隆和文本转语音应用',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh">
      <head>
        <style dangerouslySetInnerHTML={{
          __html: `
            body {
              background: linear-gradient(135deg, #f8fafc, #ffffff, #dbeafe) !important;
              min-height: 100vh !important;
            }
            
            .hero-title {
              background: linear-gradient(135deg, #1e293b, #1d4ed8, #3b82f6) !important;
              -webkit-background-clip: text !important;
              -webkit-text-fill-color: transparent !important;
              background-clip: text !important;
            }
            
            .modern-card {
              background: rgba(255, 255, 255, 0.8) !important;
              backdrop-filter: blur(20px) !important;
              border: 1px solid rgba(59, 130, 246, 0.2) !important;
              border-radius: 1rem !important;
              box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1) !important;
              transition: all 0.3s ease !important;
            }
            
            .modern-card:hover {
              transform: translateY(-4px) !important;
              box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15) !important;
              border-color: rgba(59, 130, 246, 0.4) !important;
            }
            
            .modern-button {
              background: linear-gradient(135deg, #3b82f6, #1d4ed8) !important;
              color: white !important;
              border: none !important;
              border-radius: 0.75rem !important;
              padding: 0.75rem 2rem !important;
              font-weight: 600 !important;
              box-shadow: 0 10px 20px rgba(59, 130, 246, 0.3) !important;
              transition: all 0.2s ease !important;
            }
            
            .modern-button:hover {
              background: linear-gradient(135deg, #1d4ed8, #1e3a8a) !important;
              box-shadow: 0 15px 30px rgba(59, 130, 246, 0.4) !important;
              transform: translateY(-1px) !important;
            }
            
            .icon-container {
              background: linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(59, 130, 246, 0.1)) !important;
              border: 1px solid rgba(59, 130, 246, 0.3) !important;
              border-radius: 1rem !important;
              padding: 0.75rem !important;
              box-shadow: 0 4px 12px rgba(59, 130, 246, 0.15) !important;
            }
            
            .glass-effect {
              background: linear-gradient(135deg, rgba(255, 255, 255, 0.95), rgba(248, 250, 252, 0.8)) !important;
              backdrop-filter: blur(30px) !important;
              border: 2px solid rgba(59, 130, 246, 0.1) !important;
              border-radius: 1.5rem !important;
              box-shadow: 0 30px 60px rgba(0, 0, 0, 0.1) !important;
            }
          `
        }} />
      </head>
      <body className={inter.className}>
        <MainLayout>{children}</MainLayout>
      </body>
    </html>
  )
}