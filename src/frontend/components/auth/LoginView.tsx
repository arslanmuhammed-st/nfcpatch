'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ROUTES } from '@shared/constants'
import { createBrowserSupabaseClient } from '@frontend/config/supabase-browser'
import ThemeToggle from '@frontend/components/ui/ThemeToggle'
import { Lock, Mail, AlertCircle, Loader2, ArrowLeft } from 'lucide-react'

export default function LoginView() {
  const router = useRouter()
  const supabase = useMemo(() => createBrowserSupabaseClient(), [])

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErrorMsg(null)
    setLoading(true)

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (error) {
        if (
          error.message.toLowerCase().includes('invalid login credentials') ||
          error.message.toLowerCase().includes('invalid')
        ) {
          setErrorMsg(
            'E-posta adresi veya şifre hatalı. Lütfen bilgilerinizi kontrol edin.'
          )
        } else {
          setErrorMsg(`Giriş yapılamadı: ${error.message}`)
        }
        setLoading(false)
        return
      }

      router.push(ROUTES.DASHBOARD)
      router.refresh()
    } catch {
      setErrorMsg(
        'Beklenmeyen bir bağlantı hatası oluştu. Lütfen tekrar deneyin.'
      )
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f7f9] dark:bg-[#09090b] text-[#111114] dark:text-[#fafafa] flex flex-col items-center justify-center px-4 py-12 transition-colors duration-200">
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-between">
          <Link
            href={ROUTES.HOME}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5c5e66] dark:text-zinc-400 hover:text-[#111114] dark:hover:text-[#fafafa] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Ana Sayfa</span>
          </Link>
          <div className="flex items-center gap-2.5">
            <span className="text-xs text-[#5c5e66] dark:text-zinc-500 font-mono">
              nfcpatch.link
            </span>
            <ThemeToggle className="w-8 h-8" />
          </div>
        </div>

        <div className="bg-white dark:bg-[#111114] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="NFCPATCH"
              className="h-9 w-auto object-contain mx-auto block dark:hidden"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-dark.png"
              alt="NFCPATCH"
              className="h-9 w-auto object-contain mx-auto hidden dark:block"
            />
            <h1 className="text-lg font-semibold tracking-tight text-[#111114] dark:text-[#fafafa] pt-1">
              Yönetim Paneli Girişi
            </h1>
            <p className="text-xs text-[#5c5e66] dark:text-zinc-400 leading-relaxed">
              Kart envanteri ve işletme yönetimi için yönetici hesabınızla giriş
              yapın.
            </p>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2.5 bg-rose-500/10 border border-rose-500/25 text-rose-700 dark:text-rose-300 px-3.5 py-3 rounded-xl text-xs leading-relaxed">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block text-xs font-medium text-[#111114] dark:text-zinc-300"
              >
                E-posta Adresi
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#5c5e66] dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@nfcpatch.link"
                  className="w-full bg-black/[0.03] dark:bg-[#09090b] border border-black/[0.09] dark:border-white/[0.09] focus:border-[#10b981] focus:outline-none rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-[#111114] dark:text-[#fafafa] placeholder:text-[#5c5e66]/60 dark:placeholder:text-zinc-600 transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="block text-xs font-medium text-[#111114] dark:text-zinc-300"
              >
                Şifre
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#5c5e66] dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-black/[0.03] dark:bg-[#09090b] border border-black/[0.09] dark:border-white/[0.09] focus:border-[#10b981] focus:outline-none rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-[#111114] dark:text-[#fafafa] placeholder:text-[#5c5e66]/60 dark:placeholder:text-zinc-600 transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#10b981] hover:bg-[#059669] disabled:opacity-60 text-white dark:text-zinc-950 font-semibold py-2.5 px-4 rounded-xl text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Giriş Yapılıyor...</span>
                </>
              ) : (
                <span>Giriş Yap</span>
              )}
            </button>
          </form>
        </div>
      </div>
    </main>
  )
}
