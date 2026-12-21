'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Sidebar } from '@/components/layout/Sidebar'
import { Plus, CheckCircle2, Trash2, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

interface TaskRow {
  id: string
  title: string
  completed?: boolean | null
  due_date?: string | null
  created_at?: string | null
}

export default function TarefasPage() {
  const router = useRouter()
  const supabase = createClient()

  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [tasks, setTasks] = useState<TaskRow[]>([])
  const [filter, setFilter] = useState<'all' | 'pending' | 'done'>('all')
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newDueDate, setNewDueDate] = useState('')
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  const loadTasks = useCallback(async () => {
    setLoading(true)
    setFeedback(null)

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      router.replace('/login')
      return
    }

    setUserEmail(user.email ?? null)
    setUserId(user.id)

    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      setFeedback(error.message)
    } else if (data) {
      setTasks(data as TaskRow[])
    }

    setLoading(false)
  }, [router, supabase])

  useEffect(() => {
    loadTasks()
  }, [loadTasks])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!newTitle.trim() || !userId) return

    setSaving(true)
    setFeedback(null)

    const dueDate = newDueDate || new Date().toISOString().slice(0, 10)
    const { data, error } = await supabase
      .from('tasks')
      .insert({
        owner_id: userId,
        title: newTitle.trim(),
        completed: false,
        due_date: dueDate,
      })
      .select('*')
      .single()

    setSaving(false)

    if (error) {
      setFeedback(error.message)
      return
    }

    if (data) {
      setTasks((prev) => [data as TaskRow, ...prev])
    }

    setNewTitle('')
    setNewDueDate('')
    setModalOpen(false)
  }

  async function handleToggle(task: TaskRow) {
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
      loadTasks()
    }
  }

  async function handleDelete(id: string) {
    const { error } = await supabase.from('tasks').delete().eq('id', id)
    if (error) {
      setFeedback(error.message)
      return
    }
    setTasks((prev) => prev.filter((t) => t.id !== id))
  }

  const filtered = tasks.filter((t) => {
    if (filter === 'pending') return !Boolean(t.completed)
    if (filter === 'done') return Boolean(t.completed)
    return true
  })

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Sidebar activePath="/tarefas" onNavigate={(href) => router.push(href)} />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-6 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex items-center justify-between gap-4">
          <div>
            <h1 className="text-base font-semibold">Tarefas</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              {userEmail ? `Sessão: ${userEmail}` : 'Carregando sessão...'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium px-3 py-2"
          >
            <Plus className="w-3.5 h-3.5" />
            Nova tarefa
          </button>
        </header>

        <main className="flex-1 p-6 max-w-6xl w-full mx-auto space-y-5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium border ${
                filter === 'all'
                  ? 'bg-violet-600 border-violet-600 text-white'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              Todas ({tasks.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('pending')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium border ${
                filter === 'pending'
                  ? 'bg-violet-600 border-violet-600 text-white'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              Pendentes ({tasks.filter((t) => !t.completed).length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('done')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium border ${
                filter === 'done'
                  ? 'bg-violet-600 border-violet-600 text-white'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              Concluídas ({tasks.filter((t) => Boolean(t.completed)).length})
            </button>
          </div>

          {feedback && <p className="text-xs text-red-400">{feedback}</p>}

          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
            {loading ? (
              <p className="text-xs text-[var(--text-secondary)] py-10 text-center">
                Carregando...
              </p>
            ) : filtered.length === 0 ? (
              <div className="py-14 flex flex-col items-center justify-center text-center px-4">
                <CheckCircle2 className="w-6 h-6 text-[var(--text-secondary)] mb-2" />
                <p className="text-sm">Nenhuma tarefa encontrada neste filtro</p>
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)]">
                {filtered.map((task) => (
                  <li
                    key={task.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-white/5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={Boolean(task.completed)}
                        onChange={() => handleToggle(task)}
                        className="h-4 w-4 accent-violet-600 rounded"
                      />
                      <div className="min-w-0">
                        <p
                          className={`text-sm truncate ${
                            task.completed
                              ? 'line-through text-[var(--text-secondary)]'
                              : ''
                          }`}
                        >
                          {task.title}
                        </p>
                        {task.due_date && (
                          <p className="text-xs text-[var(--text-secondary)]">
                            Prazo: {task.due_date.slice(0, 10)}
                          </p>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(task.id)}
                      className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10"
                      aria-label="Excluir tarefa"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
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
            onSubmit={handleCreate}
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
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Data de vencimento (opcional)
              </label>
              <input
                type="date"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-transparent px-3 py-2 text-sm"
              />
            </div>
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