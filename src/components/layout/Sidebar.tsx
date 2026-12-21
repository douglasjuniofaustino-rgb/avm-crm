'use client'

import Link from 'next/link'
import { LayoutDashboard, Users, Kanban, CheckSquare, Wallet, Settings } from 'lucide-react'

interface SidebarProps {
  activePath?: string
  onNavigate?: (href: string) => void
}

const ITEMS = [
  { label: 'Meu Dia', href: '/', icon: LayoutDashboard },
  { label: 'Clientes', href: '/clientes', icon: Users },
  { label: 'Funil', href: '/funil', icon: Kanban },
  { label: 'Tarefas', href: '/tarefas', icon: CheckSquare },
  { label: 'Financeiro', href: '/financeiro', icon: Wallet },
  { label: 'Configurações', href: '/configuracoes', icon: Settings },
]

export function Sidebar({ activePath = '/', onNavigate }: SidebarProps) {
  return (
    <aside className="w-60 shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex flex-col">
      <div className="h-16 px-4 flex items-center gap-2.5 border-b border-[var(--border-subtle)]">
        <img src="/logo-avm.png" alt="AVM CRM" className="h-8 w-8 object-contain" />
        <span className="text-sm font-semibold tracking-tight">AVM CRM</span>
      </div>
      <nav className="p-2.5 space-y-1">
        {ITEMS.map((item) => {
          const Icon = item.icon
          const active = activePath === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => onNavigate?.(item.href)}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition ${
                active
                  ? 'bg-violet-600/15 text-violet-400 font-medium'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-zinc-500/10'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>
    </aside>
  )
}
