import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata: Metadata = {
  title: 'AVM CRM — Gestão Pessoal e Comercial',
  description: 'Sistema inteligente de organização pessoal, produtividade, clientes, funil de vendas, finanças e metas.',
  manifest: '/manifest.webmanifest',
}

export const viewport: Viewport = {
  themeColor: '#09090B',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${inter.variable} dark`} suppressHydrationWarning>
      <body className="font-sans antialiased selection:bg-violet-500/25 selection:text-violet-200">
        {children}
      </body>
    </html>
  )
}
