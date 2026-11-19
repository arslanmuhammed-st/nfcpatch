'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/utils/supabase/client'
import { Lock, Mail, AlertCircle, Loader2, ArrowLeft } from 'lucide-react'
import ThemeToggle from '@/components/ThemeToggle'

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()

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
          setErrorMsg('E-posta adresi veya şifre hatalı. Lütfen bilgilerinizi kontrol edin.')
        } else {
          setErrorMsg(`Giriş yapılamadı: ${error.message}`)
        }
        setLoading(false)
        return
      }

      router.push('/dashboard')
      router.refresh()
    } catch {
      setErrorMsg('Beklenmeyen bir bağlantı hatası oluştu. Lütfen tekrar deneyin.')
      setLoading(false)
    }
  }

  return (
    <main className="relative overflow-hidden min-h-screen bg-[#f5f5f7] dark:bg-[#09090b] text-[#1d1d1f] dark:text-[#fafafa] flex flex-col items-center justify-center px-4 py-12 transition-colors duration-200">
      {/* Subtle Radial Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full bg-emerald-500/[0.12] dark:bg-emerald-500/[0.14] blur-[110px]"
      />

      <div className="relative z-10 w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Ana Sayfa</span>
          </Link>
          <div className="flex items-center gap-2.5">
            <span className="text-xs text-[#6e6e73] dark:text-zinc-500 font-mono">
              nfcpatch.link
            </span>
            <ThemeToggle />
          </div>
        </div>

        <div className="bg-white/75 dark:bg-[#18181b]/75 backdrop-blur-2xl border border-black/[0.08] dark:border-white/10 ring-1 ring-inset ring-white/70 dark:ring-white/5 rounded-2xl p-6 sm:p-8 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.12)] dark:shadow-[0_24px_60px_-15px_rgba(0,0,0,0.7)] space-y-6 transition-all duration-300">
          <div className="space-y-2 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-light.png"
              alt="NFCPATCH"
              className="h-9 w-auto object-contain mx-auto block dark:hidden"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="NFCPATCH"
              className="h-9 w-auto object-contain mx-auto hidden dark:block"
            />
            <h1 className="text-xl font-bold tracking-tight text-[#1d1d1f] dark:text-[#fafafa] pt-1">
              NFCPATCH Admin Panel
            </h1>
            <p className="text-xs text-[#6e6e73] dark:text-zinc-400">
              Ürün envanteri ve saha aktivasyonu için yönetici hesabınızla giriş yapın.
            </p>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2.5 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 px-3.5 py-3 rounded-xl text-xs leading-relaxed">
              <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300"
              >
                E-posta Adresi
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#6e6e73] dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@nfcpatch.link"
                  className="w-full bg-[#f5f5f7]/80 dark:bg-[#09090b]/80 border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:ring-4 focus:ring-emerald-500/15 focus:outline-none rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa] placeholder:text-[#6e6e73]/60 dark:placeholder:text-zinc-600 transition-all duration-200"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300"
              >
                Şifre
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#6e6e73] dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#f5f5f7]/80 dark:bg-[#09090b]/80 border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:ring-4 focus:ring-emerald-500/15 focus:outline-none rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa] placeholder:text-[#6e6e73]/60 dark:placeholder:text-zinc-600 transition-all duration-200"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#10b981] hover:bg-[#059669] disabled:opacity-60 text-white dark:text-zinc-950 font-semibold py-2.5 px-4 rounded-xl text-sm shadow-md shadow-emerald-500/20 hover:shadow-emerald-500/30 transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer"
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
