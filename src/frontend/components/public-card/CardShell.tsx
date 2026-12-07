'use client'

import React, { useState } from 'react'
import { cleanIban, formatIbanDisplay } from '@shared/validators'
import ThemeToggle from '@frontend/components/ui/ThemeToggle'
import { copyTextSafe } from '@frontend/utils/clipboard'
import {
  Check,
  Copy,
  Landmark,
  ShieldCheck,
  Sparkles,
  FileText,
} from 'lucide-react'

export function IbanCopyBlock({
  bankName,
  accountHolder,
  iban,
  note,
  compact = false,
}: {
  bankName?: string
  accountHolder?: string
  iban?: string
  note?: string
  compact?: boolean
}) {
  const [copiedIban, setCopiedIban] = useState(false)
  const [copiedHolder, setCopiedHolder] = useState(false)
  const [copiedNote, setCopiedNote] = useState(false)

  const compactIban = cleanIban(iban || '')
  const formattedIban = formatIbanDisplay(compactIban)

  async function handleCopyIban() {
    if (!compactIban) return
    const ok = await copyTextSafe(compactIban)
    if (ok) {
      setCopiedIban(true)
      setTimeout(() => setCopiedIban(false), 2400)
    }
  }

  async function handleCopyHolder() {
    if (!accountHolder?.trim()) return
    const ok = await copyTextSafe(accountHolder.trim())
    if (ok) {
      setCopiedHolder(true)
      setTimeout(() => setCopiedHolder(false), 2000)
    }
  }

  async function handleCopyNote() {
    if (!note?.trim()) return
    const ok = await copyTextSafe(note.trim())
    if (ok) {
      setCopiedNote(true)
      setTimeout(() => setCopiedNote(false), 2000)
    }
  }

  return (
    <div
      className={
        compact
          ? 'rounded-2xl bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 p-4 space-y-3.5'
          : 'space-y-4'
      }
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 dark:bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-200/80 dark:border-teal-500/25">
          <Landmark className="w-3.5 h-3.5" />
          <span>{bankName?.trim() || 'Banka Hesabı'}</span>
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6e6e73] dark:text-zinc-400">
          <ShieldCheck className="w-3.5 h-3.5 text-[#10b981]" />
          <span>Hızlı IBAN Transferi</span>
        </span>
      </div>

      {accountHolder?.trim() && (
        <div className="rounded-2xl bg-white dark:bg-[#18181b] border border-black/[0.07] dark:border-zinc-800 px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#6e6e73] dark:text-zinc-500">
              Alıcı / Hesap Sahibi
            </p>
            <p className="text-sm sm:text-base font-semibold text-[#1d1d1f] dark:text-[#fafafa] mt-0.5 break-words">
              {accountHolder.trim()}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyHolder}
            title="Alıcı adını kopyala"
            className="shrink-0 p-2 rounded-xl bg-[#f5f5f7] dark:bg-zinc-900 border border-black/[0.06] dark:border-zinc-800 text-[#6e6e73] dark:text-zinc-400 hover:text-[#10b981] transition-colors cursor-pointer"
          >
            {copiedHolder ? (
              <Check className="w-4 h-4 text-[#10b981]" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>
        </div>
      )}

      <div className="rounded-2xl bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 px-4 py-4 space-y-1.5 shadow-xs dark:shadow-none">
        <div className="flex items-center justify-between text-[11px] uppercase tracking-wider font-medium text-[#6e6e73] dark:text-zinc-500">
          <span>IBAN Numarası</span>
          <span className="font-mono text-[10px] text-[#10b981]">TR / TL</span>
        </div>
        <p className="font-mono text-base sm:text-lg font-bold tracking-wider text-[#1d1d1f] dark:text-[#fafafa] break-all select-all leading-relaxed">
          {formattedIban || 'IBAN tanımlanmadı'}
        </p>
      </div>

      {note?.trim() && (
        <div className="rounded-2xl bg-white dark:bg-[#18181b] border border-black/[0.07] dark:border-zinc-800 px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#6e6e73] dark:text-zinc-500 inline-flex items-center gap-1">
              <FileText className="w-3 h-3" />
              <span>Ödeme Açıklaması</span>
            </p>
            <p className="text-xs sm:text-sm text-[#1d1d1f] dark:text-zinc-200 mt-0.5 break-words">
              {note.trim()}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyNote}
            title="Açıklamayı kopyala"
            className="shrink-0 p-2 rounded-xl bg-[#f5f5f7] dark:bg-zinc-900 border border-black/[0.06] dark:border-zinc-800 text-[#6e6e73] dark:text-zinc-400 hover:text-[#10b981] transition-colors cursor-pointer"
          >
            {copiedNote ? (
              <Check className="w-4 h-4 text-[#10b981]" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>
        </div>
      )}

      <button
        type="button"
        disabled={!compactIban}
        onClick={handleCopyIban}
        className={`w-full py-4 px-5 rounded-2xl font-semibold text-sm sm:text-base flex items-center justify-center gap-2.5 transition-all duration-200 active:scale-[0.98] cursor-pointer disabled:opacity-40 shadow-lg ${
          copiedIban
            ? 'bg-emerald-600 text-white shadow-emerald-600/25'
            : 'bg-[#10b981] hover:bg-[#059669] text-white shadow-emerald-500/25'
        }`}
      >
        {copiedIban ? (
          <>
            <Check className="w-5 h-5" />
            <span>IBAN Kopyalandı ✓</span>
          </>
        ) : (
          <>
            <Copy className="w-5 h-5" />
            <span>IBAN&apos;ı Kopyala</span>
          </>
        )}
      </button>
    </div>
  )
}

export function PublicCardShell({
  displayCode,
  headerTitle,
  headerSubtitle,
  icon,
  children,
}: {
  displayCode: string
  headerTitle: string
  headerSubtitle: string
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <main className="min-h-screen bg-[#f5f5f7] dark:bg-[#09090b] text-[#1d1d1f] dark:text-[#fafafa] flex flex-col items-center justify-between px-4 py-6 sm:py-10 transition-colors duration-200">
      <div className="w-full max-w-md flex items-center justify-between">
        <div className="flex items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="NFCPATCH"
            className="h-9 w-auto object-contain block dark:hidden"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-dark.png"
            alt="NFCPATCH"
            className="h-9 w-auto object-contain hidden dark:block"
          />
        </div>
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md my-6">
        <div className="rounded-[32px] bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 shadow-[0_24px_64px_-20px_rgba(0,0,0,0.12)] dark:shadow-[0_24px_64px_-20px_rgba(0,0,0,0.75)] overflow-hidden">
          <div className="px-6 pt-7 pb-5 text-center border-b border-black/[0.06] dark:border-zinc-800/80 bg-gradient-to-b from-[#f5f5f7]/80 to-white dark:from-zinc-900/70 dark:to-[#18181b]">
            <div className="w-14 h-14 rounded-2xl mx-auto mb-3.5 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-500/25 flex items-center justify-center text-[#10b981] shadow-xs">
              {icon}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1d1d1f] dark:text-[#fafafa]">
              {headerTitle}
            </h1>
            <p className="text-xs sm:text-sm text-[#6e6e73] dark:text-zinc-400 mt-1">
              {headerSubtitle}
            </p>
          </div>

          <div className="p-5 sm:p-6 space-y-5">{children}</div>
        </div>
      </div>

      <footer className="w-full max-w-md flex items-center justify-between text-[11px] text-[#6e6e73] dark:text-zinc-500 px-2">
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#10b981]" />
          <span>NFCPATCH Akıllı Kart</span>
        </span>
        <span className="font-mono">{displayCode}</span>
      </footer>
    </main>
  )
}
