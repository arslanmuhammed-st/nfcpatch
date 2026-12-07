import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { ThemeProvider } from '@frontend/components/ui/ThemeProvider'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin', 'latin-ext'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin', 'latin-ext'],
})

export const metadata: Metadata = {
  title: 'NFCPATCH — Akıllı NFC & Dinamik QR Yönetim Platformu',
  description:
    'Google Yorumlar, Instagram, WhatsApp, IBAN, Sahibinden ve Çoklu Link için 10×10 cm pleksi akıllı NFC + QR çözümleri ve işletme yönetim paneli.',
  icons: {
    icon: [
      { url: '/icon.png', sizes: '512x512', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    shortcut: '/icon.png',
    apple: '/apple-touch-icon.png',
  },
}

const themeInitScript = `
(function() {
  try {
    var t = localStorage.getItem('nfcpatch-theme');
    if (t === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {
    document.documentElement.classList.add('dark');
  }
})();
`

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="tr" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-[#f7f7f9] dark:bg-[#09090b] text-[#111114] dark:text-[#fafafa] min-h-screen transition-colors duration-200 selection:bg-emerald-500/25`}
      >
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  )
}
