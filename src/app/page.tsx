'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Sidebar } from '@/components/layout/Sidebar'
import { formatBRLFromCents } from '@/lib/format'
import {
  Sun,
  Moon,
  Plus,
  CheckCircle2,
  Clock,
  TrendingUp,
  Users,
  Wallet,
  LogOut,
  X,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

interface TaskRow {
  id: string
  title: string
  completed?: boolean | null
  due_date?: string | null
  created_at?: string | null
}

export default function HomePage() {
  const router = useRouter()
  const supabase = createClient()

  const [dark, setDark] = useState(true)
  const [activePath, setActivePath] = useState('/')
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)

  const [tasks, setTasks] = useState<TaskRow[]>([])
  const [customerCount, setCustomerCount] = useState(0)
  const [dealsCents, setDealsCents] = useState(0)
  const [balanceCents, setBalanceCents] = useState(0)
  const [todayStr, setTodayStr] = useState('')

  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setFeedback(null)
    setTodayStr(new Date().toISOString().slice(0, 10))

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      router.replace('/login')
      return
    }

    setUserEmail(user.email ?? null)
    setUserId(user.id)

    const [tasksRes, customersRes, dealsRes, txRes] = await Promise.all([
      supabase.from('tasks').select('*').order('created_at', { ascending: false }),
      supabase.from('customers').select('id', { count: 'exact', head: true }),
      supabase.from('deals').select('amount_cents, status'),
      supabase.from('transactions').select('amount_cents, type'),
    ])

    if (tasksRes.error) {
      setFeedback(tasksRes.error.message)
    } else if (tasksRes.data) {
      setTasks(tasksRes.data as TaskRow[])
    }

    setCustomerCount(customersRes.count ?? 0)

    if (dealsRes.data) {
      const openTotal = dealsRes.data
        .filter((d) => d.status !== 'won' && d.status !== 'lost')
        .reduce((acc, d) => acc + Number(d.amount_cents || 0), 0)
      setDealsCents(openTotal)
    }

    if (txRes.data) {
      const balance = txRes.data.reduce((acc, t) => {
        const val = Number(t.amount_cents || 0)
        return t.type === 'expense' ? acc - val : acc + val
      }, 0)
      setBalanceCents(balance)
    }

    setLoading(false)
  }, [router, supabase])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  function toggleTheme() {
    const next = !dark
    setDark(next)
    document.documentElement.classList.toggle('dark', next)
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.replace('/login')
    router.refresh()
  }

  async function handleCreateTask(e: React.FormEvent) {
    e.preventDefault()
    if (!newTitle.trim()) return

    if (!userId) {
      router.replace('/login')
      return
    }

    setSaving(true)
    setFeedback(null)

    const today = new Date().toISOString().slice(0, 10)
    const { data, error } = await supabase
      .from('tasks')
      .insert({
        title: newTitle.trim(),
        completed: false,
        due_date: today,
        owner_id: userId,
      })
      .select('*')
      .single()

    setSaving(false)

    if (error) {
      setFeedback(error.message)
      return
    }

    if (data) setTasks((prev) => [data as TaskRow, ...prev])
    setNewTitle('')
    setModalOpen(false)
  }

  async function handleToggleTask(task: TaskRow) {
    const nextCompleted = !Boolean(task.completed)
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, completed: nextCompleted } : t))
    )

    const { error } = await supabase
      .from('tasks')
      .update({ completed: nextCompleted })
      .eq('id', task.id)

    if (error) {
      setFeedback(error.message)
      loadDashboard()
    }
  }

  const todayTasksCount = tasks.filter(
    (t) =>
      !Boolean(t.completed) &&
      (!t.due_date || !todayStr || t.due_date.slice(0, 10) <= todayStr)
  ).length

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Sidebar activePath={activePath} onNavigate={(href) => setActivePath(href)} />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-6 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex items-center justify-between gap-4">
          <div>
            <h1 className="text-base font-semibold">Meu Dia</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              {userEmail ? `Sessão: ${userEmail}` : 'Carregando sessão...'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-[var(--border-subtle)]"
              aria-label="Alternar tema"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => router.push('/login')}
              className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs"
            >
              {userEmail ? 'Trocar conta' : 'Entrar'}
            </button>
            {userEmail && (
              <button
                type="button"
                onClick={handleSignOut}
                className="p-2 rounded-lg border border-[var(--border-subtle)] text-red-400"
                aria-label="Sair"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-6 max-w-6xl w-full mx-auto space-y-6">
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
              <div className="flex items-center justify-between text-[var(--text-secondary)] mb-2">
                <span className="text-xs">Tarefas de hoje</span>
                <Clock className="w-4 h-4" />
              </div>
              <p className="text-2xl font-semibold">{todayTasksCount}</p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
              <div className="flex items-center justify-between text-[var(--text-secondary)] mb-2">
                <span className="text-xs">Clientes ativos</span>
                <Users className="w-4 h-4" />
              </div>
              <p className="text-2xl font-semibold">{customerCount}</p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
              <div className="flex items-center justify-between text-[var(--text-secondary)] mb-2">
                <span className="text-xs">Em negociação</span>
                <TrendingUp className="w-4 h-4" />
              </div>
              <p className="text-2xl font-semibold">{formatBRLFromCents(dealsCents)}</p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
              <div className="flex items-center justify-between text-[var(--text-secondary)] mb-2">
                <span className="text-xs">Saldo previsto</span>
                <Wallet className="w-4 h-4" />
              </div>
              <p className="text-2xl font-semibold">{formatBRLFromCents(balanceCents)}</p>
            </div>
          </section>

          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold">Prioridades do dia</h2>
              <button
                type="button"
                onClick={() => {
                  if (!userId) {
                    router.replace('/login')
                    return
                  }
                  setModalOpen(true)
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium px-3 py-2"
              >
                <Plus className="w-3.5 h-3.5" />
                Nova tarefa
              </button>
            </div>

            {feedback && <p className="text-xs text-red-400 mb-3">{feedback}</p>}

            {loading ? (
              <p className="text-xs text-[var(--text-secondary)] py-6 text-center">
                Carregando...
              </p>
            ) : tasks.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--border-subtle)] py-10 flex flex-col items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-[var(--text-secondary)] mb-2" />
                <p className="text-sm">Nenhuma tarefa cadastrada ainda</p>
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)]">
                {tasks.map((task) => (
                  <li key={task.id} className="py-3 flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={Boolean(task.completed)}
                      onChange={() => handleToggleTask(task)}
                      className="h-4 w-4 accent-violet-600 rounded"
                    />
                    <span
                      className={`text-sm ${
                        task.completed
                          ? 'line-through text-[var(--text-secondary)]'
                          : ''
                      }`}
                    >
                      {task.title}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </main>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleCreateTask}
            className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Nova tarefa</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[var(--text-secondary)]"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              required
              autoFocus
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Ex.: Enviar proposta para cliente"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-transparent px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-violet-600 text-white text-xs font-medium px-4 py-2"
              >
                {saving ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}