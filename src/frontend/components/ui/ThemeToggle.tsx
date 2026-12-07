'use client'

import { Sun, Moon } from 'lucide-react'
import { useTheme } from './ThemeProvider'

interface ThemeToggleProps {
  className?: string
}

export default function ThemeToggle({ className = '' }: ThemeToggleProps) {
  const { toggleTheme } = useTheme()

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Temayı Değiştir"
      title="Açık / Koyu Tema"
      className={`w-9 h-9 inline-flex items-center justify-center rounded-full border border-black/[0.08] dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-[#f5f5f7] dark:hover:bg-zinc-800 text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] transition-colors cursor-pointer shrink-0 ${className}`}
    >
      <Sun className="w-4 h-4 hidden dark:block text-[#f59e0b]" />
      <Moon className="w-4 h-4 block dark:hidden" />
    </button>
  )
}
