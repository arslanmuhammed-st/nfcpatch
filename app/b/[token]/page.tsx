import Link from 'next/link'
import type { Metadata } from 'next'
import { createClient } from '@/utils/supabase/server'
import ThemeToggle from '@/components/ThemeToggle'
import { CardTypeBadge, StatusBadge } from '@/components/dashboard/shared'
import { Business, Product, ScanSource } from '@/types/database'
import { getCardDestinationPreview } from '@/utils/cards'
import {
  Building2,
  MapPin,
  BarChart3,
  CreditCard,
  QrCode,
  Wifi,
  Clock,
  Activity,
  MessageCircle,
  ShieldAlert,
  ArrowUpRight,
  Sparkles,
} from 'lucide-react'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'NFCPATCH — İşletme Performans Paneli',
  description: 'NFCPATCH akıllı NFC & QR kartlarınızın canlı okutma ve performans paneli',
}

interface RawScanRow {
  id: string
  product_id: string
  source: ScanSource
  created_at: string
}

function formatDateTimeTr(iso: string | null | undefined): string {
  if (!iso) return 'Henüz okutulmadı'
  try {
    return new Date(iso).toLocaleString('tr-TR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Europe/Istanbul',
    })
  } catch {
    return iso
  }
}

export default async function BusinessPortalPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  const cleanToken = (token || '').trim()

  if (!cleanToken) {
    return <InvalidTokenView />
  }

  const supabase = await createClient()

  const { data: bizData, error: bizErr } = await supabase
    .from('businesses')
    .select('id, business_name, google_review_url, city, notes, access_token, created_at')
    .eq('access_token', cleanToken)
    .maybeSingle()

  if (bizErr || !bizData) {
    return <InvalidTokenView />
  }

  const business = bizData as Business

  const { data: prodData } = await supabase
    .from('products')
    .select(
      'id, product_code, display_code, card_type, target_url, card_payload, nfc_type, status, business_id, activated_at, created_at'
    )
    .eq('business_id', business.id)
    .order('product_code', { ascending: true })

  const products: Product[] = ((prodData || []) as unknown as Product[]).map((p) => ({
    ...p,
    businesses: business,
  }))

  const productIds = products.map((p) => p.id)
  const productById = new Map<string, Product>(products.map((p) => [p.id, p]))

  let totalScans = 0
  let qrScans = 0
  let nfcScans = 0
  const perProductStats = new Map<
    string,
    { total: number; qr: number; nfc: number; lastScanAt: string | null }
  >()
  let recentScans: RawScanRow[] = []

  if (productIds.length > 0) {
    // Fetch recent 10 scans + per-product scan aggregation
    const [scansRes, recentRes] = await Promise.all([
      supabase
        .from('scan_events')
        .select('id, product_id, source, created_at')
        .in('product_id', productIds)
        .order('created_at', { ascending: false })
        .limit(5000),
      supabase
        .from('scan_events')
        .select('id, product_id, source, created_at')
        .in('product_id', productIds)
        .order('created_at', { ascending: false })
        .limit(10),
    ])

    const allScans = (scansRes.data || []) as RawScanRow[]
    recentScans = (recentRes.data || []) as RawScanRow[]

    for (const ev of allScans) {
      totalScans += 1
      if (ev.source === 'qr') qrScans += 1
      else if (ev.source === 'nfc') nfcScans += 1

      const current = perProductStats.get(ev.product_id) || {
        total: 0,
        qr: 0,
        nfc: 0,
        lastScanAt: null,
      }
      current.total += 1
      if (ev.source === 'qr') current.qr += 1
      else if (ev.source === 'nfc') current.nfc += 1
      if (!current.lastScanAt) {
        current.lastScanAt = ev.created_at
      }
      perProductStats.set(ev.product_id, current)
    }
  }

  const activeCardsCount = products.filter((p) => p.status === 'active').length
  const qrNfcKnown = qrScans + nfcScans
  const qrPct = qrNfcKnown > 0 ? Math.round((qrScans / qrNfcKnown) * 100) : 50
  const nfcPct = qrNfcKnown > 0 ? 100 - qrPct : 50

  const requestExtraCardUrl = `https://wa.me/905070982901?text=${encodeURIComponent(
    `Merhaba, "${business.business_name}" işletmemiz için ek NFCPATCH akıllı kart talep etmek istiyorum.`
  )}`

  return (
    <div className="min-h-screen bg-[#f5f5f7] dark:bg-[#09090b] text-[#1d1d1f] dark:text-[#fafafa] flex flex-col transition-colors duration-200">
      {/* Sticky Frosted Header */}
      <header className="sticky top-0 z-30 bg-white/85 dark:bg-[#09090b]/90 backdrop-blur-xl border-b border-black/[0.08] dark:border-zinc-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-light.png"
                alt="NFCPATCH"
                className="h-8 w-auto object-contain block dark:hidden"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.png"
                alt="NFCPATCH"
                className="h-8 w-auto object-contain hidden dark:block"
              />
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-[#059669] dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-500/25">
              <Sparkles className="w-3 h-3" />
              Müşteri Performans Paneli
            </span>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <a
              href={requestExtraCardUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#10b981] hover:bg-[#059669] text-white font-semibold px-4 py-2 text-xs shadow-sm shadow-emerald-500/20 transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Ek Kart Talep Et</span>
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 flex-1">
        {/* Business Hero Header */}
        <section className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-3xl p-6 sm:p-7 shadow-xs dark:shadow-none flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 text-[#10b981] flex items-center justify-center shrink-0">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1d1d1f] dark:text-[#fafafa]">
                  {business.business_name}
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-[#059669] dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10b981] animate-pulse" />
                  Canlı
                </span>
              </div>
              <div className="flex items-center gap-3 mt-1 text-xs text-[#6e6e73] dark:text-zinc-400 flex-wrap">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#10b981]" />
                  {business.city || 'İzmir'}
                </span>
                <span>•</span>
                <span>{products.length} Tanımlı Akıllı Kart</span>
              </div>
            </div>
          </div>

          <a
            href={requestExtraCardUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 px-4 py-2.5 text-xs font-semibold transition-colors shrink-0"
          >
            <MessageCircle className="w-4 h-4 text-[#10b981]" />
            <span>WhatsApp Destek &amp; Ek Kart</span>
            <ArrowUpRight className="w-3.5 h-3.5 opacity-70" />
          </a>
        </section>

        {/* KPI Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Total Scans */}
          <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl p-5 flex flex-col justify-between gap-3 shadow-xs dark:shadow-none">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-[#6e6e73] dark:text-zinc-400">
                  Toplam Okutma
                </p>
                <p className="text-3xl font-bold tracking-tight font-mono tabular-nums text-[#1d1d1f] dark:text-[#fafafa] mt-1">
                  {totalScans.toLocaleString('tr-TR')}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 text-[#10b981] flex items-center justify-center">
                <BarChart3 className="w-5 h-5" />
              </div>
            </div>
            <p className="text-[11px] text-[#6e6e73] dark:text-zinc-500">
              Tüm QR &amp; NFC kartlarınızın toplam etkileşimi
            </p>
          </div>

          {/* Active Cards */}
          <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl p-5 flex flex-col justify-between gap-3 shadow-xs dark:shadow-none">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-[#6e6e73] dark:text-zinc-400">
                  Aktif Kartlar
                </p>
                <p className="text-3xl font-bold tracking-tight font-mono tabular-nums text-[#10b981] mt-1">
                  {activeCardsCount}
                  <span className="text-base font-medium text-[#6e6e73] dark:text-zinc-500">
                    {' '}
                    / {products.length}
                  </span>
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#f5f5f7] dark:bg-zinc-800/80 border border-black/[0.08] dark:border-zinc-700/60 text-[#1d1d1f] dark:text-zinc-200 flex items-center justify-center">
                <CreditCard className="w-5 h-5" />
              </div>
            </div>
            <div className="h-1.5 w-full rounded-full bg-black/[0.06] dark:bg-zinc-800 overflow-hidden">
              <div
                className="h-full bg-[#10b981] rounded-full"
                style={{
                  width: `${
                    products.length > 0
                      ? Math.round((activeCardsCount / products.length) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>

          {/* QR vs NFC Ratio */}
          <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl p-5 flex flex-col justify-between gap-3 shadow-xs dark:shadow-none">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-[#6e6e73] dark:text-zinc-400">
                  QR / NFC Oranı
                </p>
                <div className="flex items-baseline gap-2.5 mt-1 font-mono tabular-nums">
                  <span className="text-xl font-bold text-[#10b981]">
                    %{qrNfcKnown > 0 ? qrPct : 0} QR
                  </span>
                  <span className="text-xs text-[#6e6e73] dark:text-zinc-500">/</span>
                  <span className="text-xl font-bold text-[#f59e0b]">
                    %{qrNfcKnown > 0 ? nfcPct : 0} NFC
                  </span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-[#f59e0b]/10 border border-amber-200 dark:border-[#f59e0b]/25 text-[#f59e0b] flex items-center justify-center">
                <Wifi className="w-5 h-5" />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono text-[#6e6e73] dark:text-zinc-400">
                <span className="inline-flex items-center gap-1 text-[#10b981]">
                  <QrCode className="w-3 h-3" />
                  QR: {qrScans.toLocaleString('tr-TR')}
                </span>
                <span className="inline-flex items-center gap-1 text-[#f59e0b]">
                  <Wifi className="w-3 h-3" />
                  NFC: {nfcScans.toLocaleString('tr-TR')}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-black/[0.06] dark:bg-zinc-800 overflow-hidden flex">
                {qrNfcKnown > 0 ? (
                  <>
                    <div
                      className="h-full bg-[#10b981]"
                      style={{ width: `${qrPct}%` }}
                    />
                    <div
                      className="h-full bg-[#f59e0b]"
                      style={{ width: `${nfcPct}%` }}
                    />
                  </>
                ) : (
                  <div className="h-full w-full bg-black/[0.06] dark:bg-zinc-800" />
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Assigned Cards List */}
        <section className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xs dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#1d1d1f] dark:text-[#fafafa]">
                Tanımlı Akıllı Kartlarınız
              </h2>
              <p className="text-xs text-[#6e6e73] dark:text-zinc-400 mt-0.5">
                Her kartın türü, hedef özeti ve bireysel okutma performansı
              </p>
            </div>
            <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-full bg-[#f5f5f7] dark:bg-zinc-900 border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-zinc-200">
              {products.length} Kart
            </span>
          </div>

          {products.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-black/[0.1] dark:border-zinc-800 rounded-2xl text-xs text-[#6e6e73] dark:text-zinc-400">
              Bu işletmeye henüz tanımlı kart bulunmuyor.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {products.map((prod) => {
                const stat = perProductStats.get(prod.id) || {
                  total: 0,
                  qr: 0,
                  nfc: 0,
                  lastScanAt: null,
                }
                const preview = getCardDestinationPreview(prod)
                return (
                  <div
                    key={prod.id}
                    className="rounded-2xl bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-sm text-[#1d1d1f] dark:text-[#fafafa]">
                            {prod.display_code}
                          </span>
                          <CardTypeBadge cardType={prod.card_type} />
                        </div>
                        <StatusBadge status={prod.status} />
                      </div>

                      <div className="bg-white dark:bg-[#18181b] border border-black/[0.06] dark:border-zinc-800 rounded-xl px-3 py-2">
                        <p className="text-[11px] text-[#6e6e73] dark:text-zinc-500">
                          Hedef
                        </p>
                        <p className="text-xs font-mono text-[#1d1d1f] dark:text-zinc-200 truncate mt-0.5">
                          {preview}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px] pt-1 border-t border-black/[0.06] dark:border-zinc-800">
                      <div className="flex items-center gap-2 font-mono">
                        <span className="font-bold text-[#1d1d1f] dark:text-[#fafafa]">
                          {stat.total.toLocaleString('tr-TR')} okutma
                        </span>
                        <span className="text-[#6e6e73] dark:text-zinc-500">
                          (QR {stat.qr} · NFC {stat.nfc})
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[#6e6e73] dark:text-zinc-500 shrink-0">
                        <Clock className="w-3 h-3" />
                        <span>{formatDateTimeTr(stat.lastScanAt)}</span>
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        {/* Recent 10 Live Scans Feed */}
        <section className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xs dark:shadow-none">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse" />
              <Activity className="w-4 h-4 text-[#10b981]" />
              <h2 className="text-base font-bold text-[#1d1d1f] dark:text-[#fafafa]">
                Son 10 Canlı Okutma
              </h2>
            </div>
            <span className="text-xs font-mono text-[#6e6e73] dark:text-zinc-400">
              {recentScans.length} kayıt
            </span>
          </div>

          {recentScans.length === 0 ? (
            <p className="text-xs text-[#6e6e73] dark:text-zinc-500 py-8 text-center">
              Kartlarınız henüz okutulmadı. İlk okutma yapıldığında burada canlı olarak görünecektir.
            </p>
          ) : (
            <div className="divide-y divide-black/[0.06] dark:divide-zinc-800">
              {recentScans.map((ev) => {
                const prod = productById.get(ev.product_id)
                return (
                  <div
                    key={ev.id}
                    className="py-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
                      <span className="font-mono font-bold text-[#1d1d1f] dark:text-[#fafafa]">
                        {prod?.display_code || 'QR-????'}
                      </span>
                      {prod && <CardTypeBadge cardType={prod.card_type} short />}
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${
                          ev.source === 'nfc'
                            ? 'bg-amber-50 dark:bg-[#f59e0b]/10 text-amber-700 dark:text-[#f59e0b] border-amber-200 dark:border-[#f59e0b]/25'
                            : ev.source === 'qr'
                              ? 'bg-emerald-50 dark:bg-emerald-500/10 text-[#059669] dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20'
                              : 'bg-[#f5f5f7] dark:bg-zinc-800 text-[#6e6e73] dark:text-zinc-400 border-black/[0.08] dark:border-zinc-700'
                        }`}
                      >
                        {ev.source === 'nfc' ? (
                          <Wifi className="w-2.5 h-2.5" />
                        ) : (
                          <QrCode className="w-2.5 h-2.5" />
                        )}
                        {ev.source.toUpperCase()}
                      </span>
                      <span className="font-mono text-[11px] text-[#6e6e73] dark:text-zinc-500">
                        {formatDateTimeTr(ev.created_at)}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        {/* Bottom CTA Banner */}
        <section className="rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg shadow-emerald-500/15">
          <div className="space-y-1">
            <h3 className="text-lg font-bold tracking-tight">
              Yeni masa veya şube için ek kart mı gerekiyor?
            </h3>
            <p className="text-xs sm:text-sm text-emerald-50">
              Google Yorum, Instagram, WhatsApp, IBAN veya Çoklu Link kartlarınızı aynı panelden takip edin.
            </p>
          </div>
          <a
            href={requestExtraCardUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-white text-[#059669] hover:bg-emerald-50 font-semibold px-5 py-3 text-xs sm:text-sm shadow-sm transition-colors shrink-0"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Ek Kart Talep Et</span>
          </a>
        </section>
      </main>

      <footer className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 text-center text-[11px] text-[#6e6e73] dark:text-zinc-500">
        © 2026 NFCPATCH · Akıllı NFC &amp; Dinamik QR Altyapısı
      </footer>
    </div>
  )
}

function InvalidTokenView() {
  return (
    <main className="min-h-screen bg-[#f5f5f7] dark:bg-[#09090b] text-[#1d1d1f] dark:text-[#fafafa] flex flex-col items-center justify-center px-4 py-12 transition-colors duration-200">
      <div className="w-full max-w-md space-y-4">
        <div className="flex justify-end">
          <ThemeToggle />
        </div>
        <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-3xl p-8 text-center space-y-5 shadow-xl">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 text-amber-500 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold tracking-tight">
              Panel Bağlantısı Geçersiz
            </h1>
            <p className="text-xs sm:text-sm text-[#6e6e73] dark:text-zinc-400 leading-relaxed">
              Bu müşteri paneli bağlantısı geçersiz veya yönetici tarafından yenilenmiş olabilir. Güncel erişim bağlantınız için NFCPATCH destek ekibimizle iletişime geçin.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 pt-2">
            <a
              href="https://wa.me/905070982901?text=Merhaba%2C%20NFCPATCH%20m%C3%BC%C5%9Fteri%20paneli%20ba%C4%9Flant%C4%B1m%20i%C3%A7in%20destek%20istiyorum."
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#10b981] hover:bg-[#059669] text-white font-semibold py-3 px-4 text-xs sm:text-sm transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp Destek</span>
            </a>
            <Link
              href="/"
              className="w-full inline-flex items-center justify-center rounded-2xl bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-zinc-200 font-medium py-2.5 px-4 text-xs transition-colors"
            >
              Ana Sayfaya Dön
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
