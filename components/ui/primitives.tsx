'use client'

import React, { useEffect, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react'

/* -------------------------------------------------------------------------- */
/* Badge                                                                      */
/* -------------------------------------------------------------------------- */

export type BadgeTone =
  | 'neutral'
  | 'accent'
  | 'success'
  | 'warning'
  | 'error'
  | 'info'

const BADGE_TONE_CLASSES: Record<BadgeTone, string> = {
  neutral:
    'bg-black/[0.04] dark:bg-white/[0.06] text-[#5c5e66] dark:text-zinc-300 border-black/[0.08] dark:border-white/[0.09]',
  accent:
    'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25',
  success:
    'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25',
  warning:
    'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25',
  error:
    'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25',
  info: 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25',
}

export function Badge({
  children,
  tone = 'neutral',
  dot = false,
  pulse = false,
  className = '',
}: {
  children: React.ReactNode
  tone?: BadgeTone
  dot?: boolean
  pulse?: boolean
  className?: string
}) {
  const dotColor =
    tone === 'success' || tone === 'accent'
      ? 'bg-emerald-500'
      : tone === 'warning'
        ? 'bg-amber-500'
        : tone === 'error'
          ? 'bg-rose-500'
          : tone === 'info'
            ? 'bg-blue-500'
            : 'bg-zinc-400'

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap ${BADGE_TONE_CLASSES[tone]} ${className}`}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor} ${
            pulse ? 'animate-pulse' : ''
          }`}
        />
      )}
      {children}
    </span>
  )
}

/* -------------------------------------------------------------------------- */
/* StatCard                                                                   */
/* -------------------------------------------------------------------------- */

export interface StatCardProps {
  label: string
  value: string | number
  sublabel?: React.ReactNode
  icon: React.ReactNode
  tone?: 'neutral' | 'emerald' | 'amber' | 'rose' | 'blue'
  footer?: React.ReactNode
  onClick?: () => void
  active?: boolean
}

const STAT_TONE_MAP = {
  neutral: {
    iconWrap:
      'bg-black/[0.04] dark:bg-white/[0.05] border-black/[0.08] dark:border-white/[0.08] text-[#111114] dark:text-zinc-200',
    valueText: 'text-[#111114] dark:text-[#fafafa]',
    hoverBorder: 'hover:border-black/[0.18] dark:hover:border-white/[0.18]',
  },
  emerald: {
    iconWrap:
      'bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-400',
    valueText: 'text-emerald-600 dark:text-emerald-400',
    hoverBorder: 'hover:border-emerald-500/40',
  },
  amber: {
    iconWrap:
      'bg-amber-500/10 border-amber-500/25 text-amber-600 dark:text-amber-400',
    valueText: 'text-amber-600 dark:text-amber-400',
    hoverBorder: 'hover:border-amber-500/40',
  },
  rose: {
    iconWrap:
      'bg-rose-500/10 border-rose-500/25 text-rose-600 dark:text-rose-400',
    valueText: 'text-rose-600 dark:text-rose-400',
    hoverBorder: 'hover:border-rose-500/40',
  },
  blue: {
    iconWrap:
      'bg-blue-500/10 border-blue-500/25 text-blue-600 dark:text-blue-400',
    valueText: 'text-blue-600 dark:text-blue-400',
    hoverBorder: 'hover:border-blue-500/40',
  },
}

export function StatCard({
  label,
  value,
  sublabel,
  icon,
  tone = 'neutral',
  footer,
  onClick,
  active = false,
}: StatCardProps) {
  const styles = STAT_TONE_MAP[tone]
  const baseClass = `w-full h-full text-left rounded-2xl bg-white dark:bg-[#111114] border p-4 sm:p-5 flex flex-col justify-between gap-3 transition-colors duration-150 ${
    active
      ? 'border-emerald-500/60 ring-1 ring-emerald-500/20'
      : `border-black/[0.08] dark:border-white/[0.08] ${onClick ? styles.hoverBorder : ''}`
  } ${onClick ? 'cursor-pointer' : ''}`

  const inner = (
    <>
      <div className="flex items-start justify-between gap-3 w-full">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#5c5e66] dark:text-zinc-400">
            {label}
          </p>
          <p
            className={`mt-1.5 text-2xl sm:text-[28px] font-semibold tracking-tight font-mono tabular-nums leading-none ${styles.valueText}`}
          >
            {typeof value === 'number' ? value.toLocaleString('tr-TR') : value}
          </p>
        </div>
        <div
          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${styles.iconWrap}`}
        >
          {icon}
        </div>
      </div>

      {(sublabel || footer) && (
        <div className="space-y-1.5 w-full">
          {sublabel && (
            <div className="text-xs text-[#5c5e66] dark:text-zinc-400">
              {sublabel}
            </div>
          )}
          {footer}
        </div>
      )}
    </>
  )

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={baseClass}>
        {inner}
      </button>
    )
  }

  return <div className={baseClass}>{inner}</div>
}

/* -------------------------------------------------------------------------- */
/* Drawer (Right-Side Slide-Over, Full-Width on Mobile)                       */
/* -------------------------------------------------------------------------- */

export function Drawer({
  isOpen,
  onClose,
  title,
  subtitle,
  headerActions,
  children,
  widthClass = 'max-w-md',
}: {
  isOpen: boolean
  onClose: () => void
  title: React.ReactNode
  subtitle?: React.ReactNode
  headerActions?: React.ReactNode
  children: React.ReactNode
  widthClass?: string
}) {
  useEffect(() => {
    if (!isOpen) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px] transition-opacity"
      />
      <aside
        role="dialog"
        aria-modal="true"
        className={`relative z-10 w-full ${widthClass} bg-white dark:bg-[#111114] border-l border-black/[0.08] dark:border-white/[0.08] h-full flex flex-col shadow-2xl`}
      >
        <div className="px-5 py-4 border-b border-black/[0.08] dark:border-white/[0.08] flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="text-base font-semibold tracking-tight text-[#111114] dark:text-[#fafafa]">
              {title}
            </div>
            {subtitle && (
              <div className="text-xs text-[#5c5e66] dark:text-zinc-400 mt-0.5">
                {subtitle}
              </div>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {headerActions}
            <button
              type="button"
              onClick={onClose}
              aria-label="Paneli kapat"
              className="p-1.5 rounded-lg text-[#5c5e66] dark:text-zinc-400 hover:text-[#111114] dark:hover:text-[#fafafa] hover:bg-black/[0.05] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </aside>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* EmptyState                                                                 */
/* -------------------------------------------------------------------------- */

export function EmptyState({
  icon,
  title,
  description,
  action,
  compact = false,
}: {
  icon: React.ReactNode
  title: string
  description?: string
  action?: React.ReactNode
  compact?: boolean
}) {
  return (
    <div
      className={`text-center border border-dashed border-black/[0.12] dark:border-white/[0.1] rounded-2xl bg-black/[0.02] dark:bg-white/[0.02] flex flex-col items-center justify-center gap-2.5 ${
        compact ? 'py-8 px-4' : 'py-14 px-6'
      }`}
    >
      <div className="w-10 h-10 rounded-xl bg-black/[0.04] dark:bg-white/[0.05] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-center text-[#5c5e66] dark:text-zinc-400">
        {icon}
      </div>
      <div className="space-y-1 max-w-sm">
        <p className="text-sm font-medium text-[#111114] dark:text-zinc-200">
          {title}
        </p>
        {description && (
          <p className="text-xs text-[#5c5e66] dark:text-zinc-400 leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Skeleton                                                                   */
/* -------------------------------------------------------------------------- */

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-lg bg-black/[0.07] dark:bg-white/[0.06] ${className}`}
    />
  )
}

/* -------------------------------------------------------------------------- */
/* Pagination                                                                 */
/* -------------------------------------------------------------------------- */

export function Pagination({
  page,
  totalPages,
  startItem,
  endItem,
  totalCount,
  disabled = false,
  onPageChange,
  itemLabel = 'kayıt',
}: {
  page: number
  totalPages: number
  startItem: number
  endItem: number
  totalCount: number
  disabled?: boolean
  onPageChange: (nextPage: number) => void
  itemLabel?: string
}) {
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-black/[0.06] dark:border-white/[0.07]">
      <p className="text-xs text-[#5c5e66] dark:text-zinc-400 font-mono tabular-nums">
        {startItem.toLocaleString('tr-TR')}–{endItem.toLocaleString('tr-TR')} /{' '}
        {totalCount.toLocaleString('tr-TR')} {itemLabel} (Sayfa {page}/
        {totalPages})
      </p>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1 || disabled}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-[#18181b] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-[#111114] dark:text-zinc-200 border border-black/[0.09] dark:border-white/[0.09] disabled:opacity-40 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Önceki</span>
        </button>

        <span className="px-3 py-1.5 rounded-lg text-xs font-mono font-semibold bg-black/[0.03] dark:bg-[#09090b] border border-black/[0.08] dark:border-white/[0.08] text-[#111114] dark:text-[#fafafa] tabular-nums">
          {page} / {totalPages}
        </span>

        <button
          type="button"
          disabled={page >= totalPages || disabled}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-[#18181b] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-[#111114] dark:text-zinc-200 border border-black/[0.09] dark:border-white/[0.09] disabled:opacity-40 transition-colors cursor-pointer"
        >
          <span>Sonraki</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Accordion                                                                  */
/* -------------------------------------------------------------------------- */

export interface AccordionItemData {
  id: string
  question: string
  answer: string
}

export function Accordion({
  items,
  defaultOpenId,
}: {
  items: AccordionItemData[]
  defaultOpenId?: string
}) {
  const [openId, setOpenId] = useState<string | null>(defaultOpenId ?? null)

  return (
    <div className="divide-y divide-black/[0.08] dark:divide-white/[0.08] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl bg-white dark:bg-[#111114] overflow-hidden">
      {items.map((item) => {
        const isOpen = openId === item.id
        return (
          <div key={item.id}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenId(isOpen ? null : item.id)}
              className="w-full px-5 sm:px-6 py-4 sm:py-5 text-left flex items-center justify-between gap-4 hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors cursor-pointer"
            >
              <span className="text-sm sm:text-[15px] font-medium text-[#111114] dark:text-[#fafafa] leading-snug">
                {item.question}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[#5c5e66] dark:text-zinc-400 shrink-0 transition-transform duration-200 ${
                  isOpen ? 'rotate-180 text-emerald-500' : ''
                }`}
              />
            </button>
            {isOpen && (
              <div className="px-5 sm:px-6 pb-5 pt-0.5 text-sm text-[#5c5e66] dark:text-zinc-400 leading-relaxed">
                {item.answer}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Avatar (Initial-based neutral avatar for businesses — zero fake logos)     */
/* -------------------------------------------------------------------------- */

export function InitialAvatar({
  name,
  size = 'md',
}: {
  name: string
  size?: 'sm' | 'md'
}) {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  const initials =
    words.length >= 2
      ? `${words[0][0]}${words[1][0]}`.toLocaleUpperCase('tr-TR')
      : (name.trim().slice(0, 2) || 'İŞ').toLocaleUpperCase('tr-TR')

  const dim =
    size === 'sm' ? 'w-8 h-8 text-[11px] rounded-lg' : 'w-10 h-10 text-xs rounded-xl'

  return (
    <div
      aria-hidden="true"
      className={`${dim} bg-black/[0.05] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.09] text-[#111114] dark:text-zinc-200 font-semibold font-mono flex items-center justify-center shrink-0`}
    >
      {initials}
    </div>
  )
}
