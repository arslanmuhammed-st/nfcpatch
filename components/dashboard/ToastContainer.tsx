'use client'

import React from 'react'
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'

export type ToastType = 'success' | 'error' | 'info'

export interface ToastItem {
  id: string
  message: string
  type: ToastType
}

interface ToastContainerProps {
  toasts: ToastItem[]
  onDismiss: (id: string) => void
}

const ToastContainer = React.memo(function ToastContainer({
  toasts,
  onDismiss,
}: ToastContainerProps) {
  if (toasts.length === 0) return null

  return (
    <div
      aria-live="polite"
      className="fixed top-20 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      {toasts.map((toast) => {
        const icon =
          toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
          ) : toast.type === 'info' ? (
            <Info className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#10b981] shrink-0 mt-0.5" />
          )

        const borderClass =
          toast.type === 'error'
            ? 'border-rose-300/70 dark:border-rose-500/40'
            : toast.type === 'info'
              ? 'border-sky-300/70 dark:border-sky-500/40'
              : 'border-emerald-300/70 dark:border-emerald-500/35'

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto bg-white/95 dark:bg-[#18181b]/95 backdrop-blur-xl text-[#1d1d1f] dark:text-[#fafafa] border ${borderClass} px-3.5 py-2.5 rounded-xl shadow-xl flex items-start gap-2.5 text-xs font-medium transition-all duration-200`}
          >
            {icon}
            <span className="flex-1 leading-relaxed break-words">{toast.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Bildirimi kapat"
              className="text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] p-0.5 rounded cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )
      })}
    </div>
  )
})

export default ToastContainer
