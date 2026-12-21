'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Sidebar } from '@/components/layout/Sidebar'
import { formatBRLFromCents } from '@/lib/format'
import { Plus, Trash2, TrendingUp, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

type StageKey = 'contato' | 'proposta' | 'negociacao' | 'fechado'

interface DealRow {
  id: string
  title: string
  customer_name: string | null
  amount_cents: number
  stage: StageKey
  status: string
  created_at: string
}

const STAGES: { key: StageKey; label: string }[] = [
  { key: 'contato', label: 'Contato' },
  { key: 'proposta', label: 'Proposta' },
  { key: 'negociacao', label: 'Negociação' },
  { key: 'fechado', label: 'Fechado' },
]

export default function FunilPage() {
  const router = useRouter()
  const supabase = createClient()

  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [deals, setDeals] = useState<DealRow[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [amountReais, setAmountReais] = useState('')
  const [stage, setStage] = useState<StageKey>('contato')

  const loadDeals = useCallback(async () => {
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
      .from('deals')
      .select('id, title, customer_name, amount_cents, stage, status, created_at')
      .order('created_at', { ascending: false })

    if (error) {
      setFeedback(error.message)
    } else if (data) {
      setDeals(
        data.map((d) => ({
          ...(d as DealRow),
          amount_cents: Number(d.amount_cents || 0),
          stage: (d.stage as StageKey) || 'contato',
        }))
      )
    }

    setLoading(false)
  }, [router, supabase])

  useEffect(() => {
    loadDeals()
  }, [loadDeals])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !userId) return

    const normalized = amountReais.replace(/\./g, '').replace(',', '.')
    const parsed = Number(normalized)
    const amountCents = Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed * 100) : 0
    const status = stage === 'fechado' ? 'won' : 'open'

    setSaving(true)
    setFeedback(null)

    const { data, error } = await supabase
      .from('deals')
      .insert({
        owner_id: userId,
        title: title.trim(),
        customer_name: customerName.trim() || null,
        amount_cents: amountCents,
        stage,
        status,
      })
      .select('id, title, customer_name, amount_cents, stage, status, created_at')
      .single()

    setSaving(false)

    if (error) {
      setFeedback(error.message)
      return
    }

    if (data) {
      setDeals((prev) => [
        {
          ...(data as DealRow),
          amount_cents: Number(data.amount_cents || 0),
          stage: (data.stage as StageKey) || 'contato',
        },
        ...prev,
      ])
    }

    setTitle('')
    setCustomerName('')
    setAmountReais('')
    setStage('contato')
    setModalOpen(false)
  }

  async function handleStageChange(dealId: string, nextStage: StageKey) {
    const nextStatus = nextStage === 'fechado' ? 'won' : 'open'

    setDeals((prev) =>
      prev.map((d) =>
        d.id === dealId ? { ...d, stage: nextStage, status: nextStatus } : d
      )
    )

    const { error } = await supabase
      .from('deals')
      .update({ stage: nextStage, status: nextStatus })
      .eq('id', dealId)

    if (error) {
      setFeedback(error.message)
      loadDeals()
    }
  }

  async function handleDelete(id: string) {
    const { error } = await supabase.from('deals').delete().eq('id', id)
    if (error) {
      setFeedback(error.message)
      return
    }
    setDeals((prev) => prev.filter((d) => d.id !== id))
  }

  const openTotalCents = deals
    .filter((d) => d.status !== 'won' && d.status !== 'lost')
    .reduce((acc, d) => acc + Number(d.amount_cents || 0), 0)

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Sidebar activePath="/funil" onNavigate={(href) => router.push(href)} />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-6 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex items-center justify-between gap-4">
          <div>
            <h1 className="text-base font-semibold">Funil de Vendas</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              {userEmail ? `Sessão: ${userEmail}` : 'Carregando sessão...'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <TrendingUp className="w-4 h-4 text-violet-400" />
              Em negociação: <strong className="text-[var(--text-primary)]">{formatBRLFromCents(openTotalCents)}</strong>
            </span>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium px-3 py-2"
            >
              <Plus className="w-3.5 h-3.5" />
              Novo negócio
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto space-y-5">
          {feedback && <p className="text-xs text-red-400">{feedback}</p>}

          {loading ? (
            <p className="text-xs text-[var(--text-secondary)] py-10 text-center">
              Carregando...
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {STAGES.map((col) => {
                const colDeals = deals.filter((d) => d.stage === col.key)
                const colTotal = colDeals.reduce(
                  (acc, d) => acc + Number(d.amount_cents || 0),
                  0
                )

                return (
                  <section
                    key={col.key}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 flex flex-col gap-3 min-h-[320px]"
                  >
                    <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
                      <div>
                        <h2 className="text-xs font-semibold uppercase tracking-wide">
                          {col.label}
                        </h2>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          {formatBRLFromCents(colTotal)}
                        </p>
                      </div>
                      <span className="text-xs rounded-full bg-white/10 px-2 py-0.5">
                        {colDeals.length}
                      </span>
                    </div>

                    <div className="space-y-2.5 flex-1">
                      {colDeals.length === 0 ? (
                        <p className="text-xs text-[var(--text-secondary)] text-center py-8">
                          Sem negócios
                        </p>
                      ) : (
                        colDeals.map((deal) => (
                          <div
                            key={deal.id}
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-sm font-medium truncate">{deal.title}</p>
                                {deal.customer_name && (
                                  <p className="text-xs text-[var(--text-secondary)] truncate">
                                    {deal.customer_name}
                                  </p>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDelete(deal.id)}
                                className="p-1 text-red-400 hover:bg-red-500/10 rounded"
                                aria-label="Excluir negócio"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-1">
                              <span className="text-xs font-semibold text-violet-300">
                                {formatBRLFromCents(deal.amount_cents)}
                              </span>
                              <select
                                value={deal.stage}
                                onChange={(e) =>
                                  handleStageChange(deal.id, e.target.value as StageKey)
                                }
                                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 py-1 text-[11px]"
                              >
                                {STAGES.map((opt) => (
                                  <option key={opt.key} value={opt.key}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </section>
                )
              })}
            </div>
          )}
        </main>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Novo negócio</h3>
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
              placeholder="Ex.: Social Media Mensal *"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Cliente / Empresa"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={amountReais}
              onChange={(e) => setAmountReais(e.target.value)}
              placeholder="Valor em R$ (ex.: 1500,00)"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-transparent px-3 py-2 text-sm"
            />
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value as StageKey)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
            >
              {STAGES.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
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