'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Sidebar } from '@/components/layout/Sidebar'
import { Plus, Search, Trash2, Users, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

interface CustomerRow {
  id: string
  name: string
  email: string | null
  phone: string | null
  company: string | null
  status: string
  created_at: string
}

export default function ClientesPage() {
  const router = useRouter()
  const supabase = createClient()

  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [customers, setCustomers] = useState<CustomerRow[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [company, setCompany] = useState('')

  const loadCustomers = useCallback(async () => {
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
      .from('customers')
      .select('id, name, email, phone, company, status, created_at')
      .order('created_at', { ascending: false })

    if (error) {
      setFeedback(error.message)
    } else if (data) {
      setCustomers(data as CustomerRow[])
    }

    setLoading(false)
  }, [router, supabase])

  useEffect(() => {
    loadCustomers()
  }, [loadCustomers])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !userId) return

    setSaving(true)
    setFeedback(null)

    const { data, error } = await supabase
      .from('customers')
      .insert({
        owner_id: userId,
        name: name.trim(),
        email: email.trim() || null,
        phone: phone.trim() || null,
        company: company.trim() || null,
        status: 'ativo',
      })
      .select('id, name, email, phone, company, status, created_at')
      .single()

    setSaving(false)

    if (error) {
      setFeedback(error.message)
      return
    }

    if (data) {
      setCustomers((prev) => [data as CustomerRow, ...prev])
    }

    setName('')
    setEmail('')
    setPhone('')
    setCompany('')
    setModalOpen(false)
  }

  async function handleDelete(id: string) {
    const { error } = await supabase.from('customers').delete().eq('id', id)
    if (error) {
      setFeedback(error.message)
      return
    }
    setCustomers((prev) => prev.filter((c) => c.id !== id))
  }

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase()
    return (
      c.name.toLowerCase().includes(q) ||
      (c.company ?? '').toLowerCase().includes(q) ||
      (c.email ?? '').toLowerCase().includes(q)
    )
  })

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Sidebar activePath="/clientes" onNavigate={(href) => router.push(href)} />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-6 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex items-center justify-between gap-4">
          <div>
            <h1 className="text-base font-semibold">Clientes</h1>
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
            Novo cliente
          </button>
        </header>

        <main className="flex-1 p-6 max-w-6xl w-full mx-auto space-y-5">
          <div className="relative max-w-sm">
            <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cliente por nome, empresa ou e-mail..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] pl-9 pr-3 py-2 text-sm outline-none focus:border-violet-500"
            />
          </div>

          {feedback && <p className="text-xs text-red-400">{feedback}</p>}

          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
            {loading ? (
              <p className="text-xs text-[var(--text-secondary)] py-10 text-center">
                Carregando...
              </p>
            ) : filtered.length === 0 ? (
              <div className="py-14 flex flex-col items-center justify-center text-center px-4">
                <Users className="w-6 h-6 text-[var(--text-secondary)] mb-2" />
                <p className="text-sm">Nenhum cliente cadastrado ainda</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b border-[var(--border-subtle)] text-left text-xs text-[var(--text-secondary)]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Nome</th>
                      <th className="px-4 py-3 font-medium">Empresa</th>
                      <th className="px-4 py-3 font-medium">E-mail</th>
                      <th className="px-4 py-3 font-medium">Telefone</th>
                      <th className="px-4 py-3 font-medium text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {filtered.map((customer) => (
                      <tr key={customer.id} className="hover:bg-white/5">
                        <td className="px-4 py-3 font-medium">{customer.name}</td>
                        <td className="px-4 py-3 text-[var(--text-secondary)]">
                          {customer.company || '—'}
                        </td>
                        <td className="px-4 py-3 text-[var(--text-secondary)]">
                          {customer.email || '—'}
                        </td>
                        <td className="px-4 py-3 text-[var(--text-secondary)]">
                          {customer.phone || '—'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDelete(customer.id)}
                            className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10"
                            aria-label="Excluir cliente"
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
              <h3 className="text-sm font-semibold">Novo cliente</h3>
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
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nome completo *"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Empresa"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="E-mail"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="WhatsApp / Telefone"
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