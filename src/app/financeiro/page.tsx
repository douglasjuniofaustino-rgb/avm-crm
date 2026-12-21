'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Sidebar } from '@/components/layout/Sidebar'
import { formatBRLFromCents } from '@/lib/format'
import { Plus, Trash2, Wallet, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

type TxType = 'income' | 'expense'
type TxStatus = 'pending' | 'paid'

interface TransactionRow {
  id: string
  title: string
  type: TxType
  amount_cents: number
  status: TxStatus
  due_date: string | null
  created_at: string
}

export default function FinanceiroPage() {
  const router = useRouter()
  const supabase = createClient()

  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [rows, setRows] = useState<TransactionRow[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [type, setType] = useState<TxType>('income')
  const [amountReais, setAmountReais] = useState('')
  const [status, setStatus] = useState<TxStatus>('pending')
  const [dueDate, setDueDate] = useState('')

  const loadTransactions = useCallback(async () => {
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
      .from('transactions')
      .select('id, title, type, amount_cents, status, due_date, created_at')
      .order('created_at', { ascending: false })

    if (error) {
      setFeedback(error.message)
    } else if (data) {
      setRows(
        data.map((r) => ({
          ...(r as TransactionRow),
          type: r.type === 'expense' ? 'expense' : 'income',
          amount_cents: Number(r.amount_cents || 0),
          status: r.status === 'paid' ? 'paid' : 'pending',
        }))
      )
    }

    setLoading(false)
  }, [router, supabase])

  useEffect(() => {
    loadTransactions()
  }, [loadTransactions])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !userId) return

    const normalized = amountReais.replace(/\./g, '').replace(',', '.')
    const parsed = Number(normalized)
    const amountCents =
      Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed * 100) : 0

    setSaving(true)
    setFeedback(null)

    const { data, error } = await supabase
      .from('transactions')
      .insert({
        owner_id: userId,
        title: title.trim(),
        type,
        amount_cents: amountCents,
        status,
        due_date: dueDate || null,
      })
      .select('id, title, type, amount_cents, status, due_date, created_at')
      .single()

    setSaving(false)

    if (error) {
      setFeedback(error.message)
      return
    }

    if (data) {
      setRows((prev) => [
        {
          ...(data as TransactionRow),
          type: data.type === 'expense' ? 'expense' : 'income',
          amount_cents: Number(data.amount_cents || 0),
          status: data.status === 'paid' ? 'paid' : 'pending',
        },
        ...prev,
      ])
    }

    setTitle('')
    setType('income')
    setAmountReais('')
    setStatus('pending')
    setDueDate('')
    setModalOpen(false)
  }

  async function handleToggleStatus(row: TransactionRow) {
    const nextStatus: TxStatus = row.status === 'paid' ? 'pending' : 'paid'
    setRows((prev) =>
      prev.map((r) => (r.id === row.id ? { ...r, status: nextStatus } : r))
    )

    const { error } = await supabase
      .from('transactions')
      .update({ status: nextStatus })
      .eq('id', row.id)

    if (error) {
      setFeedback(error.message)
      loadTransactions()
    }
  }

  async function handleDelete(id: string) {
    const { error } = await supabase.from('transactions').delete().eq('id', id)
    if (error) {
      setFeedback(error.message)
      return
    }
    setRows((prev) => prev.filter((r) => r.id !== id))
  }

  const incomeCents = rows
    .filter((r) => r.type === 'income')
    .reduce((acc, r) => acc + Number(r.amount_cents || 0), 0)

  const expenseCents = rows
    .filter((r) => r.type === 'expense')
    .reduce((acc, r) => acc + Number(r.amount_cents || 0), 0)

  const balanceCents = incomeCents - expenseCents

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Sidebar activePath="/financeiro" onNavigate={(href) => router.push(href)} />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-6 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex items-center justify-between gap-4">
          <div>
            <h1 className="text-base font-semibold">Financeiro</h1>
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
            Novo lançamento
          </button>
        </header>

        <main className="flex-1 p-6 max-w-6xl w-full mx-auto space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
              <p className="text-xs text-[var(--text-secondary)]">Entradas</p>
              <p className="text-lg font-semibold text-emerald-400 mt-1">
                {formatBRLFromCents(incomeCents)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
              <p className="text-xs text-[var(--text-secondary)]">Saídas</p>
              <p className="text-lg font-semibold text-rose-400 mt-1">
                {formatBRLFromCents(expenseCents)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
              <p className="text-xs text-[var(--text-secondary)]">Saldo previsto</p>
              <p className="text-lg font-semibold mt-1">
                {formatBRLFromCents(balanceCents)}
              </p>
            </div>
          </div>

          {feedback && <p className="text-xs text-red-400">{feedback}</p>}

          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
            {loading ? (
              <p className="text-xs text-[var(--text-secondary)] py-10 text-center">
                Carregando...
              </p>
            ) : rows.length === 0 ? (
              <div className="py-14 flex flex-col items-center justify-center text-center px-4">
                <Wallet className="w-6 h-6 text-[var(--text-secondary)] mb-2" />
                <p className="text-sm">Nenhum lançamento cadastrado ainda</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-left text-xs text-[var(--text-secondary)]">
                      <th className="py-3 px-5 font-medium">Descrição</th>
                      <th className="py-3 px-4 font-medium">Tipo</th>
                      <th className="py-3 px-4 font-medium">Vencimento</th>
                      <th className="py-3 px-4 font-medium">Valor</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="py-3 px-5 font-medium text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {rows.map((row) => (
                      <tr key={row.id} className="hover:bg-white/5">
                        <td className="py-3 px-5 font-medium">{row.title}</td>
                        <td className="py-3 px-4 text-xs">
                          <span
                            className={
                              row.type === 'income'
                                ? 'text-emerald-400'
                                : 'text-rose-400'
                            }
                          >
                            {row.type === 'income' ? 'Entrada' : 'Saída'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-[var(--text-secondary)]">
                          {row.due_date ? row.due_date.slice(0, 10) : '—'}
                        </td>
                        <td className="py-3 px-4 font-medium">
                          {row.type === 'expense' ? '- ' : ''}
                          {formatBRLFromCents(row.amount_cents)}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(row)}
                            className={`rounded-full px-2.5 py-0.5 text-xs border ${
                              row.status === 'paid'
                                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                                : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                            }`}
                          >
                            {row.status === 'paid' ? 'Pago' : 'Pendente'}
                          </button>
                        </td>
                        <td className="py-3 px-5 text-right">
                          <button
                            type="button"
                            onClick={() => handleDelete(row.id)}
                            className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10"
                            aria-label="Excluir lançamento"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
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
              <h3 className="text-sm font-semibold">Novo lançamento</h3>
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
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Mensalidade Social Media *"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-transparent px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={type}
                onChange={(e) => setType(e.target.value as TxType)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
              >
                <option value="income">Entrada</option>
                <option value="expense">Saída</option>
              </select>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TxStatus)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
              >
                <option value="pending">Pendente</option>
                <option value="paid">Pago</option>
              </select>
            </div>
            <input
              type="text"
              required
              value={amountReais}
              onChange={(e) => setAmountReais(e.target.value)}
              placeholder="Valor em R$ (ex.: 1500,00)"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-transparent px-3 py-2 text-sm"
            />
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Vencimento (opcional)
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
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