'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Sidebar } from '@/components/layout/Sidebar'
import { LogOut, ShieldCheck, User } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export default function ConfiguracoesPage() {
  const router = useRouter()
  const supabase = createClient()

  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  useEffect(() => {
    async function loadUser() {
      setLoading(true)
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.replace('/login')
        return
      }

      setUserEmail(user.email ?? null)
      setUserId(user.id)
      setLoading(false)
    }

    loadUser()
  }, [router, supabase])

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault()
    setFeedback(null)

    if (newPassword.length < 6) {
      setFeedback({ type: 'err', text: 'A nova senha deve ter pelo menos 6 caracteres.' })
      return
    }

    if (newPassword !== confirmPassword) {
      setFeedback({ type: 'err', text: 'As senhas não coincidem.' })
      return
    }

    setSavingPassword(true)
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    setSavingPassword(false)

    if (error) {
      setFeedback({ type: 'err', text: error.message })
      return
    }

    setNewPassword('')
    setConfirmPassword('')
    setFeedback({ type: 'ok', text: 'Senha atualizada com sucesso.' })
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.replace('/login')
  }

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Sidebar activePath="/configuracoes" onNavigate={(href) => router.push(href)} />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-6 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex items-center justify-between gap-4">
          <div>
            <h1 className="text-base font-semibold">Configurações</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              {userEmail ? `Sessão: ${userEmail}` : 'Carregando sessão...'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 hover:bg-red-500/20 text-red-300 text-xs font-medium px-3 py-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sair da conta
          </button>
        </header>

        <main className="flex-1 p-6 max-w-3xl w-full mx-auto space-y-5">
          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-violet-400" />
              <h2 className="text-sm font-semibold">Dados da Conta</h2>
            </div>

            {loading ? (
              <p className="text-xs text-[var(--text-secondary)]">Carregando...</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 text-sm">
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <p className="text-xs text-[var(--text-secondary)]">E-mail</p>
                  <p className="font-medium mt-0.5 truncate">{userEmail ?? '—'}</p>
                </div>
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <p className="text-xs text-[var(--text-secondary)]">ID do utilizador</p>
                  <p className="font-mono text-xs mt-1 truncate">{userId ?? '—'}</p>
                </div>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-violet-400" />
              <h2 className="text-sm font-semibold">Segurança e Senha</h2>
            </div>

            <form onSubmit={handleUpdatePassword} className="space-y-3 max-w-md">
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">
                  Nova senha
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-transparent px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">
                  Confirmar nova senha
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repita a nova senha"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-transparent px-3 py-2 text-sm"
                />
              </div>

              {feedback && (
                <p
                  className={`text-xs ${
                    feedback.type === 'ok' ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {feedback.text}
                </p>
              )}

              <button
                type="submit"
                disabled={savingPassword}
                className="rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium px-4 py-2"
              >
                {savingPassword ? 'Salvando...' : 'Atualizar senha'}
              </button>
            </form>
          </section>
        </main>
      </div>
    </div>
  )
}