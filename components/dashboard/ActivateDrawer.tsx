'use client'

import React, { useState, useEffect, useCallback } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import {
  ALL_CARD_TYPES,
  Business,
  CardPayload,
  CardType,
  NfcType,
  Product,
  getProductBusiness,
} from '@/types/database'
import {
  CARD_TYPE_META,
  buildWhatsAppUrl,
  cleanIban,
  formatIbanDisplay,
  getSafeCardType,
  normalizeInstagramInput,
  normalizeSafeHttpUrl,
} from '@/utils/cards'
import { CardTypeIcon, normalizeUrl } from './shared'
import { ToastType } from './ToastContainer'
import {
  Zap,
  X,
  AlertCircle,
  Loader2,
  CheckCircle2,
  QrCode,
  Search,
  Copy,
  Check,
  Building2,
  Sparkles,
  Edit3,
  ExternalLink,
} from 'lucide-react'

const TURKISH_BANKS = [
  'Ziraat Bankası',
  'Garanti BBVA',
  'Türkiye İş Bankası',
  'Yapı Kredi',
  'Akbank',
  'QNB Finansbank',
  'VakıfBank',
  'Halkbank',
  'DenizBank',
  'TEB',
  'Enpara.com',
  'Kuveyt Türk',
  'ING Türkiye',
  'Albaraka Türk',
  'Papara',
]

interface ActivateDrawerProps {
  isOpen: boolean
  onClose: () => void
  supabase: SupabaseClient
  siteUrl: string
  businesses: Business[]
  preselectedProduct?: Product | null
  preselectedBusinessId?: string | null
  mode?: 'activate' | 'edit'
  onActivated: (product: Product, createdBusiness?: Business) => void
  onOpenTest: (product: Product) => void
  showToast: (message: string, type?: ToastType) => void
}

const ActivateDrawer = React.memo(function ActivateDrawer({
  isOpen,
  onClose,
  supabase,
  siteUrl,
  businesses,
  preselectedProduct,
  preselectedBusinessId,
  mode = 'activate',
  onActivated,
  onOpenTest,
  showToast,
}: ActivateDrawerProps) {
  const isEditMode = mode === 'edit' && Boolean(preselectedProduct)

  const [unassignedOptions, setUnassignedOptions] = useState<Product[]>([])
  const [loadingOptions, setLoadingOptions] = useState(false)
  const [cardSearch, setCardSearch] = useState('')
  const [selectedProductId, setSelectedProductId] = useState('')

  // Card Type & NFC Type
  const [cardType, setCardType] = useState<CardType>('google_review')
  const [nfcType, setNfcType] = useState<NfcType>('standard')

  // Business assignment
  const [businessMode, setBusinessMode] = useState<'new' | 'existing' | 'none'>('new')
  const [selectedBusinessId, setSelectedBusinessId] = useState('')
  const [newBusinessName, setNewBusinessName] = useState('')
  const [newCity, setNewCity] = useState('İzmir')
  const [newNotes, setNewNotes] = useState('')

  // Card-type specific fields
  const [googleUrl, setGoogleUrl] = useState('')
  const [instagramInput, setInstagramInput] = useState('')
  const [whatsappPhone, setWhatsappPhone] = useState('')
  const [whatsappMessage, setWhatsappMessage] = useState('')
  const [ibanHolder, setIbanHolder] = useState('')
  const [ibanBank, setIbanBank] = useState('')
  const [ibanValue, setIbanValue] = useState('')
  const [ibanNote, setIbanNote] = useState('')
  const [sahibindenUrl, setSahibindenUrl] = useState('')

  // Multi-link builder fields
  const [multiTitle, setMultiTitle] = useState('')
  const [multiSubtitle, setMultiSubtitle] = useState('')
  const [mlGoogleOn, setMlGoogleOn] = useState(true)
  const [mlGoogleUrl, setMlGoogleUrl] = useState('')
  const [mlInstaOn, setMlInstaOn] = useState(false)
  const [mlInstaInput, setMlInstaInput] = useState('')
  const [mlWaOn, setMlWaOn] = useState(false)
  const [mlWaPhone, setMlWaPhone] = useState('')
  const [mlWaMsg, setMlWaMsg] = useState('')
  const [mlSahibindenOn, setMlSahibindenOn] = useState(false)
  const [mlSahibindenUrl, setMlSahibindenUrl] = useState('')
  const [mlIbanOn, setMlIbanOn] = useState(false)
  const [mlIbanHolder, setMlIbanHolder] = useState('')
  const [mlIbanBank, setMlIbanBank] = useState('')
  const [mlIbanValue, setMlIbanValue] = useState('')
  const [mlIbanNote, setMlIbanNote] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successProduct, setSuccessProduct] = useState<Product | null>(null)
  const [copiedLink, setCopiedLink] = useState(false)

  const loadUnassignedCards = useCallback(
    async (query = '') => {
      setLoadingOptions(true)
      try {
        let req = supabase
          .from('products')
          .select(
            'id, product_code, display_code, card_type, target_url, card_payload, nfc_type, status, business_id, activated_at, created_at'
          )
          .eq('status', 'unassigned')
          .order('product_code', { ascending: true })
          .limit(60)

        const trimmed = query.trim()
        if (trimmed) {
          req = req.or(
            `product_code.ilike.%${trimmed}%,display_code.ilike.%${trimmed}%`
          )
        }

        const { data } = await req
        const rows = (data as Product[]) || []
        setUnassignedOptions(rows)

        setSelectedProductId((current) => {
          if (preselectedProduct) return preselectedProduct.id
          if (current && rows.some((r) => r.id === current)) return current
          return rows[0]?.id || ''
        })
      } finally {
        setLoadingOptions(false)
      }
    },
    [supabase, preselectedProduct]
  )

  const populateFromProduct = useCallback((prod: Product) => {
    const safeType = getSafeCardType(prod.card_type)
    const payload = (prod.card_payload || {}) as CardPayload
    const biz = getProductBusiness(prod)

    setCardType(safeType)
    setNfcType(prod.nfc_type || 'standard')

    // Populate fields cleanly
    setGoogleUrl(
      safeType === 'google_review'
        ? prod.target_url || biz?.google_review_url || ''
        : biz?.google_review_url || ''
    )
    setInstagramInput(
      payload.instagram_username
        ? `@${payload.instagram_username}`
        : safeType === 'instagram'
          ? prod.target_url || ''
          : ''
    )
    setWhatsappPhone(payload.whatsapp_phone || '')
    setWhatsappMessage(payload.whatsapp_message || '')
    setIbanHolder(payload.account_holder || '')
    setIbanBank(payload.bank_name || '')
    setIbanValue(formatIbanDisplay(payload.iban || ''))
    setIbanNote(payload.note || '')
    setSahibindenUrl(
      payload.sahibinden_url ||
        (safeType === 'sahibinden' ? prod.target_url || '' : '')
    )

    // Multi-link hydration
    const links = payload.links || {}
    setMultiTitle(payload.title || biz?.business_name || '')
    setMultiSubtitle(payload.subtitle || '')
    setMlGoogleOn(Boolean(links.google_review?.enabled))
    setMlGoogleUrl(links.google_review?.url || biz?.google_review_url || '')
    setMlInstaOn(Boolean(links.instagram?.enabled))
    setMlInstaInput(links.instagram?.input || links.instagram?.url || '')
    setMlWaOn(Boolean(links.whatsapp?.enabled))
    setMlWaPhone(links.whatsapp?.phone || '')
    setMlWaMsg(links.whatsapp?.message || '')
    setMlSahibindenOn(Boolean(links.sahibinden?.enabled))
    setMlSahibindenUrl(links.sahibinden?.url || '')
    setMlIbanOn(Boolean(links.iban?.enabled))
    setMlIbanHolder(links.iban?.account_holder || '')
    setMlIbanBank(links.iban?.bank_name || '')
    setMlIbanValue(formatIbanDisplay(links.iban?.iban || ''))
    setMlIbanNote(links.iban?.note || '')
  }, [])

  useEffect(() => {
    if (!isOpen) return

    setError(null)
    setSuccessProduct(null)
    setCopiedLink(false)
    setCardSearch('')
    setNewBusinessName('')
    setNewCity('İzmir')
    setNewNotes('')

    if (preselectedProduct) {
      setSelectedProductId(preselectedProduct.id)
      setUnassignedOptions([preselectedProduct])
      populateFromProduct(preselectedProduct)

      if (preselectedProduct.business_id) {
        setBusinessMode('existing')
        setSelectedBusinessId(preselectedProduct.business_id)
      } else if (preselectedBusinessId) {
        setBusinessMode('existing')
        setSelectedBusinessId(preselectedBusinessId)
      } else {
        setBusinessMode(businesses.length > 0 ? 'existing' : 'new')
        setSelectedBusinessId(businesses[0]?.id || '')
      }
    } else {
      // Fresh quick activation
      setCardType('google_review')
      setNfcType('standard')
      setGoogleUrl('')
      setInstagramInput('')
      setWhatsappPhone('')
      setWhatsappMessage('')
      setIbanHolder('')
      setIbanBank('')
      setIbanValue('')
      setIbanNote('')
      setSahibindenUrl('')
      setMultiTitle('')
      setMultiSubtitle('')
      setMlGoogleOn(true)
      setMlGoogleUrl('')
      setMlInstaOn(false)
      setMlInstaInput('')
      setMlWaOn(false)
      setMlWaPhone('')
      setMlWaMsg('')
      setMlSahibindenOn(false)
      setMlSahibindenUrl('')
      setMlIbanOn(false)
      setMlIbanHolder('')
      setMlIbanBank('')
      setMlIbanValue('')
      setMlIbanNote('')

      if (preselectedBusinessId) {
        setBusinessMode('existing')
        setSelectedBusinessId(preselectedBusinessId)
        const preBiz = businesses.find((b) => b.id === preselectedBusinessId)
        if (preBiz?.google_review_url) {
          setGoogleUrl(preBiz.google_review_url)
          setMlGoogleUrl(preBiz.google_review_url)
        }
        if (preBiz?.business_name) {
          setMultiTitle(preBiz.business_name)
        }
      } else {
        setBusinessMode(businesses.length > 0 ? 'new' : 'new')
        setSelectedBusinessId(businesses[0]?.id || '')
      }

      loadUnassignedCards('')
    }
  }, [
    isOpen,
    preselectedProduct,
    preselectedBusinessId,
    businesses,
    loadUnassignedCards,
    populateFromProduct,
  ])

  // When user picks a different unassigned product from dropdown, sync its default card_type & nfc_type
  function handleSelectUnassigned(prodId: string) {
    setSelectedProductId(prodId)
    const found = unassignedOptions.find((p) => p.id === prodId)
    if (found) {
      setCardType(getSafeCardType(found.card_type))
      setNfcType(found.nfc_type || 'standard')
    }
  }

  // When selecting an existing business, prefill Google Review URL if blank
  function handleSelectExistingBusiness(bizId: string) {
    setSelectedBusinessId(bizId)
    const found = businesses.find((b) => b.id === bizId)
    if (found) {
      if (found.google_review_url && !googleUrl.trim()) {
        setGoogleUrl(found.google_review_url)
      }
      if (found.google_review_url && !mlGoogleUrl.trim()) {
        setMlGoogleUrl(found.google_review_url)
      }
      if (found.business_name && !multiTitle.trim()) {
        setMultiTitle(found.business_name)
      }
    }
  }

  // Debounced server-side search for unassigned cards inside the drawer
  useEffect(() => {
    if (!isOpen || preselectedProduct) return
    const timer = setTimeout(() => {
      loadUnassignedCards(cardSearch)
    }, 250)
    return () => clearTimeout(timer)
  }, [cardSearch, isOpen, preselectedProduct, loadUnassignedCards])

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, submitting, onClose])

  if (!isOpen) return null

  // Live preview computed helpers
  const instagramPreview = normalizeInstagramInput(instagramInput)
  const whatsappPreview = buildWhatsAppUrl(whatsappPhone, whatsappMessage)
  const formattedIbanPreview = formatIbanDisplay(ibanValue)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)

    if (!selectedProductId) {
      setError('Lütfen aktive edilecek bir kart kodu seçin.')
      return
    }

    // 1. Validate & construct card_type specific target_url & card_payload
    let resolvedTargetUrl: string | null = null
    let resolvedPayload: CardPayload = {}

    if (cardType === 'google_review') {
      const selectedBiz =
        businessMode === 'existing'
          ? businesses.find((b) => b.id === selectedBusinessId)
          : null
      const effectiveUrl = googleUrl.trim() || selectedBiz?.google_review_url || ''
      const normalized = normalizeSafeHttpUrl(effectiveUrl)
      if (!normalized) {
        setError('Geçerli bir Google Yorum linki girin.')
        return
      }
      resolvedTargetUrl = normalized
      resolvedPayload = {}
    } else if (cardType === 'instagram') {
      const parsed = normalizeInstagramInput(instagramInput)
      if (!parsed) {
        setError('Geçerli bir Instagram kullanıcı adı (@kullanici) veya profil linki girin.')
        return
      }
      resolvedTargetUrl = parsed.url
      resolvedPayload = {
        instagram_username: parsed.username || undefined,
      }
    } else if (cardType === 'whatsapp') {
      const waUrl = buildWhatsAppUrl(whatsappPhone, whatsappMessage)
      if (!waUrl) {
        setError('Geçerli bir WhatsApp telefon numarası girin (örn: 05xx xxx xx xx).')
        return
      }
      resolvedTargetUrl = waUrl
      resolvedPayload = {
        whatsapp_phone: whatsappPhone.trim(),
        whatsapp_message: whatsappMessage.trim() || undefined,
      }
    } else if (cardType === 'iban') {
      const compact = cleanIban(ibanValue)
      if (!ibanHolder.trim()) {
        setError('IBAN kartı için Alıcı Ad Soyad / Ünvan zorunludur.')
        return
      }
      if (compact.length < 16) {
        setError('Geçerli bir TR IBAN numarası girin (26 karakter).')
        return
      }
      resolvedTargetUrl = null
      resolvedPayload = {
        account_holder: ibanHolder.trim(),
        bank_name: ibanBank.trim() || 'Banka Hesabı',
        iban: compact,
        note: ibanNote.trim() || undefined,
      }
    } else if (cardType === 'sahibinden') {
      const normalized = normalizeSafeHttpUrl(sahibindenUrl)
      if (!normalized) {
        setError('Geçerli bir Sahibinden mağaza veya ilan linki girin.')
        return
      }
      resolvedTargetUrl = normalized
      resolvedPayload = {
        sahibinden_url: normalized,
      }
    } else if (cardType === 'multi_link') {
      const links: NonNullable<CardPayload['links']> = {}
      let activeCount = 0

      if (mlGoogleOn && mlGoogleUrl.trim()) {
        const u = normalizeSafeHttpUrl(mlGoogleUrl)
        if (!u) {
          setError('Çoklu Link içindeki Google Yorum URL geçersiz.')
          return
        }
        links.google_review = { enabled: true, url: u, label: 'Google Yorum' }
        activeCount++
      }

      if (mlInstaOn && mlInstaInput.trim()) {
        const parsed = normalizeInstagramInput(mlInstaInput)
        if (!parsed) {
          setError('Çoklu Link içindeki Instagram hesabı geçersiz.')
          return
        }
        links.instagram = {
          enabled: true,
          input: parsed.username || mlInstaInput.trim(),
          url: parsed.url,
          label: 'Instagram',
        }
        activeCount++
      }

      if (mlWaOn && mlWaPhone.trim()) {
        const u = buildWhatsAppUrl(mlWaPhone, mlWaMsg)
        if (!u) {
          setError('Çoklu Link içindeki WhatsApp numarası geçersiz.')
          return
        }
        links.whatsapp = {
          enabled: true,
          phone: mlWaPhone.trim(),
          message: mlWaMsg.trim() || undefined,
          url: u,
          label: 'WhatsApp',
        }
        activeCount++
      }

      if (mlSahibindenOn && mlSahibindenUrl.trim()) {
        const u = normalizeSafeHttpUrl(mlSahibindenUrl)
        if (!u) {
          setError('Çoklu Link içindeki Sahibinden linki geçersiz.')
          return
        }
        links.sahibinden = { enabled: true, url: u, label: 'Sahibinden Mağaza' }
        activeCount++
      }

      if (mlIbanOn && mlIbanValue.trim()) {
        const compact = cleanIban(mlIbanValue)
        if (compact.length < 16) {
          setError('Çoklu Link içindeki IBAN numarası geçersiz.')
          return
        }
        links.iban = {
          enabled: true,
          account_holder: mlIbanHolder.trim() || multiTitle.trim() || 'Hesap Sahibi',
          bank_name: mlIbanBank.trim() || 'Banka Hesabı',
          iban: compact,
          note: mlIbanNote.trim() || undefined,
        }
        activeCount++
      }

      if (activeCount === 0) {
        setError('Çoklu Link kartı için en az bir aktif bağlantı veya IBAN etkinleştirin.')
        return
      }

      resolvedTargetUrl = null
      resolvedPayload = {
        title: multiTitle.trim() || newBusinessName.trim() || undefined,
        subtitle: multiSubtitle.trim() || undefined,
        links,
      }
    }

    // 2. Resolve Business assignment
    setSubmitting(true)
    try {
      let targetBusinessId: string | null = null
      let createdBizRecord: Business | undefined

      if (businessMode === 'new') {
        const cleanName = newBusinessName.trim()
        if (!cleanName) {
          setError('Yeni işletme eklemek için İşletme Adı girin.')
          setSubmitting(false)
          return
        }

        const bizGoogleUrl =
          cardType === 'google_review' && resolvedTargetUrl
            ? resolvedTargetUrl
            : cardType === 'multi_link' && mlGoogleOn && mlGoogleUrl.trim()
              ? normalizeUrl(mlGoogleUrl)
              : googleUrl.trim()
                ? normalizeUrl(googleUrl)
                : ''

        const { data: createdBiz, error: bizErr } = await supabase
          .from('businesses')
          .insert({
            business_name: cleanName,
            google_review_url: bizGoogleUrl,
            city: newCity.trim() || 'İzmir',
            notes: newNotes.trim() || null,
          })
          .select('*')
          .single()

        if (bizErr || !createdBiz) {
          setError(
            `İşletme kaydedilemedi: ${bizErr?.message || 'Bilinmeyen hata'}`
          )
          setSubmitting(false)
          return
        }

        targetBusinessId = createdBiz.id
        createdBizRecord = createdBiz as Business
      } else if (businessMode === 'existing') {
        if (!selectedBusinessId) {
          setError('Lütfen listeden bir işletme seçin.')
          setSubmitting(false)
          return
        }
        targetBusinessId = selectedBusinessId

        // If google_review card and business has no google_review_url yet, update business smoothly
        if (cardType === 'google_review' && resolvedTargetUrl) {
          const existingBiz = businesses.find((b) => b.id === selectedBusinessId)
          if (existingBiz && !existingBiz.google_review_url) {
            await supabase
              .from('businesses')
              .update({ google_review_url: resolvedTargetUrl })
              .eq('id', selectedBusinessId)
          }
        }
      } else {
        targetBusinessId = null
      }

      const nextStatus =
        isEditMode && preselectedProduct
          ? preselectedProduct.status === 'unassigned'
            ? 'active'
            : preselectedProduct.status
          : 'active'

      const { data: updatedProduct, error: prodErr } = await supabase
        .from('products')
        .update({
          status: nextStatus,
          card_type: cardType,
          nfc_type: nfcType,
          target_url: resolvedTargetUrl,
          card_payload: resolvedPayload,
          business_id: targetBusinessId,
          activated_at:
            preselectedProduct?.activated_at || new Date().toISOString(),
        })
        .eq('id', selectedProductId)
        .select(
          `
          id,
          product_code,
          display_code,
          card_type,
          target_url,
          card_payload,
          nfc_type,
          status,
          business_id,
          activated_at,
          created_at,
          businesses (
            id,
            business_name,
            google_review_url,
            city,
            notes,
            access_token,
            created_at
          )
        `
        )
        .single()

      if (prodErr || !updatedProduct) {
        setError(
          `Kart kaydedilemedi: ${prodErr?.message || 'Bilinmeyen hata'}`
        )
        setSubmitting(false)
        return
      }

      const typedProduct = updatedProduct as unknown as Product
      if (isEditMode) {
        showToast(`${typedProduct.display_code} başarıyla güncellendi!`, 'success')
        onActivated(typedProduct, createdBizRecord)
        onClose()
      } else {
        setSuccessProduct(typedProduct)
        showToast(`${typedProduct.display_code} başarıyla aktive edildi!`, 'success')
        onActivated(typedProduct, createdBizRecord)
      }
    } catch {
      setError('İşlem sırasında beklenmeyen bir hata oluştu.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleCopySuccessUrl() {
    if (!successProduct) return
    const url = `${siteUrl}/r/${successProduct.product_code}`
    try {
      await navigator.clipboard.writeText(url)
      setCopiedLink(true)
      showToast('Kart yönlendirme linki kopyalandı.', 'success')
      setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      showToast('Link kopyalanamadı.', 'error')
    }
  }

  function handleActivateAnother() {
    setSuccessProduct(null)
    setError(null)
    setSelectedProductId('')
    loadUnassignedCards('')
  }

  const targetBusinessPreview =
    businessMode === 'existing'
      ? businesses.find((b) => b.id === selectedBusinessId)
      : null

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 dark:bg-black/75 backdrop-blur-sm flex justify-end"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose()
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={isEditMode ? 'Kartı Düzenle' : 'Saha Hızlı Aktivasyon'}
        className="w-full max-w-xl bg-white dark:bg-[#18181b] border-l border-black/[0.08] dark:border-zinc-800 h-full flex flex-col shadow-2xl"
      >
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-black/[0.08] dark:border-zinc-800 flex items-center justify-between bg-[#f5f5f7]/70 dark:bg-zinc-900/60 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 text-[#10b981] flex items-center justify-center">
              {isEditMode ? <Edit3 className="w-5 h-5" /> : <Zap className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1d1d1f] dark:text-[#fafafa]">
                {isEditMode && preselectedProduct
                  ? `Kartı Düzenle — ${preselectedProduct.display_code}`
                  : 'Akıllı Kart Aktivasyonu'}
              </h2>
              <p className="text-[11px] text-[#6e6e73] dark:text-zinc-400">
                {isEditMode
                  ? 'Kart türünü, hedef verileri ve işletme bağlantısını anında güncelleyin'
                  : 'Kart türünü seçin, verileri girin ve anında yayına alın'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] p-1.5 rounded-lg hover:bg-black/[0.05] dark:hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {successProduct ? (
            <div className="py-8 space-y-6 text-center">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 text-[#10b981] flex items-center justify-center mx-auto shadow-sm">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-[#059669] dark:text-emerald-400 text-[11px] font-semibold">
                  <Sparkles className="w-3 h-3" />
                  {CARD_TYPE_META[getSafeCardType(successProduct.card_type)].label} Aktif
                </div>
                <h3 className="text-xl font-bold text-[#1d1d1f] dark:text-[#fafafa] font-mono">
                  {successProduct.display_code}
                </h3>
                <p className="text-xs text-[#6e6e73] dark:text-zinc-400 max-w-sm mx-auto">
                  Kart başarıyla yayına alındı. QR veya NFC okutulduğunda anında hedef deneyime yönlendirir.
                </p>
              </div>

              <div className="bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-xl p-3.5 flex items-center justify-between gap-2 text-left">
                <span className="text-xs font-mono text-[#10b981] break-all">
                  {siteUrl}/r/{successProduct.product_code}
                </span>
                <button
                  type="button"
                  onClick={handleCopySuccessUrl}
                  className="shrink-0 p-2 rounded-lg bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-zinc-200 hover:border-[#10b981] cursor-pointer"
                  title="Linki Kopyala"
                >
                  {copiedLink ? (
                    <Check className="w-4 h-4 text-[#10b981]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>

              <div className="flex flex-col gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const prod = successProduct
                    onClose()
                    onOpenTest(prod)
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold px-5 py-3 rounded-xl text-xs sm:text-sm transition-colors cursor-pointer"
                >
                  <QrCode className="w-4 h-4" />
                  <span>Canlı QR Testi Aç ({successProduct.display_code})</span>
                </button>

                {(successProduct.card_type === 'iban' ||
                  successProduct.card_type === 'multi_link') && (
                  <a
                    href={`/c/${successProduct.product_code}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 bg-violet-50 dark:bg-violet-500/10 hover:bg-violet-100 dark:hover:bg-violet-500/20 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-500/25 font-semibold px-5 py-2.5 rounded-xl text-xs transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Mobil Kart Ekranını Aç (/c/{successProduct.product_code})</span>
                  </a>
                )}

                {!preselectedProduct && (
                  <button
                    type="button"
                    onClick={handleActivateAnother}
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 font-medium px-5 py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5 text-[#10b981]" />
                    <span>Başka Bir Kart Aktive Et</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full px-5 py-2.5 rounded-xl text-xs font-medium text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] cursor-pointer"
                >
                  Kapat
                </button>
              </div>
            </div>
          ) : (
            <form id="activate-drawer-form" onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="flex items-start gap-2 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 p-3 rounded-xl text-xs">
                  <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Step 1: Card Selection */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#6e6e73] dark:text-zinc-400">
                    1. Kart &amp; Donanım
                  </label>
                  {!preselectedProduct && (
                    <span className="text-[11px] font-mono text-[#6e6e73] dark:text-zinc-500">
                      {unassignedOptions.length} boşta kart
                    </span>
                  )}
                </div>

                {preselectedProduct ? (
                  <div className="bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 rounded-xl p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-mono font-bold text-sm text-[#1d1d1f] dark:text-[#fafafa]">
                        {preselectedProduct.display_code}
                      </div>
                      <div className="text-[11px] font-mono text-[#6e6e73] dark:text-zinc-400">
                        /r/{preselectedProduct.product_code}
                      </div>
                    </div>
                    <select
                      value={nfcType}
                      onChange={(e) => setNfcType(e.target.value as NfcType)}
                      className="text-xs font-mono px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-zinc-200 focus:border-[#10b981] focus:outline-none"
                    >
                      <option value="standard">Standart NTAG213</option>
                      <option value="anti_metal">Anti-Metal</option>
                    </select>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[#6e6e73] dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={cardSearch}
                        onChange={(e) => setCardSearch(e.target.value)}
                        placeholder="Kart kodu ara (örn: 0042 veya QR-0042)..."
                        className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl pl-9 pr-3 py-2 text-xs text-[#1d1d1f] dark:text-[#fafafa] font-mono"
                      />
                    </div>

                    {loadingOptions ? (
                      <div className="flex items-center justify-center gap-2 py-4 text-xs text-[#6e6e73] dark:text-zinc-400 bg-[#f5f5f7] dark:bg-[#09090b] rounded-xl border border-black/[0.08] dark:border-zinc-800">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#10b981]" />
                        <span>Boşta kartlar yükleniyor...</span>
                      </div>
                    ) : unassignedOptions.length === 0 ? (
                      <div className="bg-amber-50 dark:bg-[#f59e0b]/10 border border-amber-200 dark:border-[#f59e0b]/25 text-amber-800 dark:text-amber-300 rounded-xl p-3 text-xs">
                        Eşleşen boşta kart bulunamadı. Önce yeni parti üretin veya aramayı temizleyin.
                      </div>
                    ) : (
                      <select
                        value={selectedProductId}
                        onChange={(e) => handleSelectUnassigned(e.target.value)}
                        className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa] font-mono"
                      >
                        {unassignedOptions.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.display_code} [{CARD_TYPE_META[getSafeCardType(p.card_type)].shortLabel}] — /r/{p.product_code}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}
              </div>

              {/* Step 2: Card Type Selector */}
              <div className="space-y-2.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6e6e73] dark:text-zinc-400">
                  2. Kart Türü
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {ALL_CARD_TYPES.map((ct) => {
                    const meta = CARD_TYPE_META[ct]
                    const isSelected = cardType === ct
                    return (
                      <button
                        key={ct}
                        type="button"
                        onClick={() => setCardType(ct)}
                        className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-50/80 dark:bg-emerald-500/15 border-[#10b981] ring-1 ring-[#10b981]/30 text-[#1d1d1f] dark:text-[#fafafa]'
                            : 'bg-[#f5f5f7] dark:bg-[#09090b] border-black/[0.08] dark:border-zinc-800 text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa]'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${meta.badgeClass}`}
                        >
                          <CardTypeIcon cardType={ct} className="w-3.5 h-3.5" />
                        </span>
                        <span className="text-xs font-semibold truncate">
                          {meta.shortLabel}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Step 3: Dynamic Smart Form by Card Type */}
              <div className="space-y-3 bg-[#f5f5f7]/80 dark:bg-[#09090b]/80 border border-black/[0.08] dark:border-zinc-800 rounded-2xl p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#1d1d1f] dark:text-zinc-200">
                    3. {CARD_TYPE_META[cardType].label} Ayarları
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 text-[#6e6e73] dark:text-zinc-400">
                    {CARD_TYPE_META[cardType].isInteractive ? '/c/ Mobil Ekran' : '307 Direkt Yönlendirme'}
                  </span>
                </div>

                {/* GOOGLE REVIEW */}
                {cardType === 'google_review' && (
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300">
                      Google Yorum / Değerlendirme URL *
                    </label>
                    <input
                      type="text"
                      value={googleUrl}
                      onChange={(e) => setGoogleUrl(e.target.value)}
                      placeholder="https://g.page/r/.../review"
                      className="w-full bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#1d1d1f] dark:text-[#fafafa] font-mono"
                    />
                    <p className="text-[11px] text-[#6e6e73] dark:text-zinc-500">
                      Mevcut işletme seçilirse işletmenin kayıtlı Google linki otomatik kullanılır; isterseniz karta özel link girebilirsiniz.
                    </p>
                  </div>
                )}

                {/* INSTAGRAM */}
                {cardType === 'instagram' && (
                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                        Instagram Kullanıcı Adı veya Profil Linki *
                      </label>
                      <input
                        type="text"
                        value={instagramInput}
                        onChange={(e) => setInstagramInput(e.target.value)}
                        placeholder="@nfcpatch veya https://instagram.com/nfcpatch"
                        className="w-full bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa] font-mono"
                      />
                    </div>
                    {instagramPreview && (
                      <div className="text-[11px] font-mono bg-white dark:bg-[#18181b] border border-pink-200/80 dark:border-pink-500/25 text-pink-700 dark:text-pink-300 px-3 py-2 rounded-lg break-all">
                        Hedef: {instagramPreview.url}
                      </div>
                    )}
                  </div>
                )}

                {/* WHATSAPP */}
                {cardType === 'whatsapp' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                        WhatsApp Telefon Numarası *
                      </label>
                      <input
                        type="text"
                        value={whatsappPhone}
                        onChange={(e) => setWhatsappPhone(e.target.value)}
                        placeholder="05xx xxx xx xx veya 905xx..."
                        className="w-full bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa] font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                        Hazır Mesaj (Opsiyonel)
                      </label>
                      <input
                        type="text"
                        value={whatsappMessage}
                        onChange={(e) => setWhatsappMessage(e.target.value)}
                        placeholder="Merhaba, bilgi ve fiyat almak istiyorum."
                        className="w-full bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                      />
                    </div>
                    {whatsappPreview && (
                      <div className="text-[11px] font-mono bg-white dark:bg-[#18181b] border border-emerald-200/80 dark:border-emerald-500/25 text-emerald-700 dark:text-emerald-300 px-3 py-2 rounded-lg break-all">
                        Hedef: {whatsappPreview}
                      </div>
                    )}
                  </div>
                )}

                {/* IBAN */}
                {cardType === 'iban' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                          Ad Soyad / Ünvan *
                        </label>
                        <input
                          type="text"
                          value={ibanHolder}
                          onChange={(e) => setIbanHolder(e.target.value)}
                          placeholder="Örn: Ahmet Yılmaz / Yılmaz Ltd."
                          className="w-full bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3 py-2 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                          Banka Adı *
                        </label>
                        <input
                          type="text"
                          list="turkish-banks-list"
                          value={ibanBank}
                          onChange={(e) => setIbanBank(e.target.value)}
                          placeholder="Örn: Garanti BBVA"
                          className="w-full bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3 py-2 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                        />
                        <datalist id="turkish-banks-list">
                          {TURKISH_BANKS.map((bank) => (
                            <option key={bank} value={bank} />
                          ))}
                        </datalist>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                        IBAN (TR...) *
                      </label>
                      <input
                        type="text"
                        value={ibanValue}
                        onChange={(e) => setIbanValue(formatIbanDisplay(e.target.value))}
                        placeholder="TR00 0000 0000 0000 0000 0000 00"
                        className="w-full bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm font-mono font-semibold tracking-wider text-[#1d1d1f] dark:text-[#fafafa]"
                      />
                      {formattedIbanPreview && (
                        <p className="text-[11px] font-mono text-teal-700 dark:text-teal-300 mt-1">
                          {cleanIban(ibanValue).length}/26 karakter · {formattedIbanPreview}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                        Ödeme Notu / Açıklama (Opsiyonel)
                      </label>
                      <input
                        type="text"
                        value={ibanNote}
                        onChange={(e) => setIbanNote(e.target.value)}
                        placeholder="Örn: Açıklamaya masa numaranızı yazınız"
                        className="w-full bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3 py-2 text-xs sm:text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                      />
                    </div>
                  </div>
                )}

                {/* SAHIBINDEN */}
                {cardType === 'sahibinden' && (
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300">
                      Sahibinden Mağaza veya İlan URL *
                    </label>
                    <input
                      type="text"
                      value={sahibindenUrl}
                      onChange={(e) => setSahibindenUrl(e.target.value)}
                      placeholder="https://magazaadi.sahibinden.com"
                      className="w-full bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa] font-mono"
                    />
                  </div>
                )}

                {/* MULTI-LINK BUILDER */}
                {cardType === 'multi_link' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-[#6e6e73] dark:text-zinc-400 mb-1">
                          Kart Başlığı
                        </label>
                        <input
                          type="text"
                          value={multiTitle}
                          onChange={(e) => setMultiTitle(e.target.value)}
                          placeholder="Örn: Alsancak Coffee Roasters"
                          className="w-full bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3 py-2 text-xs sm:text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#6e6e73] dark:text-zinc-400 mb-1">
                          Alt Başlık (Opsiyonel)
                        </label>
                        <input
                          type="text"
                          value={multiSubtitle}
                          onChange={(e) => setMultiSubtitle(e.target.value)}
                          placeholder="Tüm linklerimiz tek yerde"
                          className="w-full bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3 py-2 text-xs sm:text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                        />
                      </div>
                    </div>

                    {/* Toggleable Items */}
                    <div className="space-y-2">
                      {/* Google */}
                      <div className="rounded-xl bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 p-3 space-y-2">
                        <label className="flex items-center justify-between cursor-pointer">
                          <span className="text-xs font-semibold text-[#1d1d1f] dark:text-[#fafafa]">
                            Google Yorum
                          </span>
                          <input
                            type="checkbox"
                            checked={mlGoogleOn}
                            onChange={(e) => setMlGoogleOn(e.target.checked)}
                            className="w-4 h-4 accent-[#10b981] cursor-pointer"
                          />
                        </label>
                        {mlGoogleOn && (
                          <input
                            type="text"
                            value={mlGoogleUrl}
                            onChange={(e) => setMlGoogleUrl(e.target.value)}
                            placeholder="https://g.page/r/.../review"
                            className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-lg px-3 py-2 text-xs font-mono text-[#1d1d1f] dark:text-[#fafafa]"
                          />
                        )}
                      </div>

                      {/* Instagram */}
                      <div className="rounded-xl bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 p-3 space-y-2">
                        <label className="flex items-center justify-between cursor-pointer">
                          <span className="text-xs font-semibold text-[#1d1d1f] dark:text-[#fafafa]">
                            Instagram
                          </span>
                          <input
                            type="checkbox"
                            checked={mlInstaOn}
                            onChange={(e) => setMlInstaOn(e.target.checked)}
                            className="w-4 h-4 accent-[#10b981] cursor-pointer"
                          />
                        </label>
                        {mlInstaOn && (
                          <input
                            type="text"
                            value={mlInstaInput}
                            onChange={(e) => setMlInstaInput(e.target.value)}
                            placeholder="@kullaniciadi veya profil URL"
                            className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-lg px-3 py-2 text-xs font-mono text-[#1d1d1f] dark:text-[#fafafa]"
                          />
                        )}
                      </div>

                      {/* WhatsApp */}
                      <div className="rounded-xl bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 p-3 space-y-2">
                        <label className="flex items-center justify-between cursor-pointer">
                          <span className="text-xs font-semibold text-[#1d1d1f] dark:text-[#fafafa]">
                            WhatsApp
                          </span>
                          <input
                            type="checkbox"
                            checked={mlWaOn}
                            onChange={(e) => setMlWaOn(e.target.checked)}
                            className="w-4 h-4 accent-[#10b981] cursor-pointer"
                          />
                        </label>
                        {mlWaOn && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={mlWaPhone}
                              onChange={(e) => setMlWaPhone(e.target.value)}
                              placeholder="05xx xxx xx xx"
                              className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-lg px-3 py-2 text-xs font-mono text-[#1d1d1f] dark:text-[#fafafa]"
                            />
                            <input
                              type="text"
                              value={mlWaMsg}
                              onChange={(e) => setMlWaMsg(e.target.value)}
                              placeholder="Hazır mesaj (opsiyonel)"
                              className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-lg px-3 py-2 text-xs text-[#1d1d1f] dark:text-[#fafafa]"
                            />
                          </div>
                        )}
                      </div>

                      {/* Sahibinden */}
                      <div className="rounded-xl bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 p-3 space-y-2">
                        <label className="flex items-center justify-between cursor-pointer">
                          <span className="text-xs font-semibold text-[#1d1d1f] dark:text-[#fafafa]">
                            Sahibinden Mağaza
                          </span>
                          <input
                            type="checkbox"
                            checked={mlSahibindenOn}
                            onChange={(e) => setMlSahibindenOn(e.target.checked)}
                            className="w-4 h-4 accent-[#10b981] cursor-pointer"
                          />
                        </label>
                        {mlSahibindenOn && (
                          <input
                            type="text"
                            value={mlSahibindenUrl}
                            onChange={(e) => setMlSahibindenUrl(e.target.value)}
                            placeholder="https://magaza.sahibinden.com"
                            className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-lg px-3 py-2 text-xs font-mono text-[#1d1d1f] dark:text-[#fafafa]"
                          />
                        )}
                      </div>

                      {/* Inline IBAN */}
                      <div className="rounded-xl bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 p-3 space-y-2">
                        <label className="flex items-center justify-between cursor-pointer">
                          <span className="text-xs font-semibold text-[#1d1d1f] dark:text-[#fafafa]">
                            IBAN Kopyala Bloğu
                          </span>
                          <input
                            type="checkbox"
                            checked={mlIbanOn}
                            onChange={(e) => setMlIbanOn(e.target.checked)}
                            className="w-4 h-4 accent-[#10b981] cursor-pointer"
                          />
                        </label>
                        {mlIbanOn && (
                          <div className="space-y-2">
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="text"
                                value={mlIbanHolder}
                                onChange={(e) => setMlIbanHolder(e.target.value)}
                                placeholder="Alıcı Ad Soyad / Ünvan"
                                className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-lg px-2.5 py-2 text-xs text-[#1d1d1f] dark:text-[#fafafa]"
                              />
                              <input
                                type="text"
                                list="turkish-banks-list"
                                value={mlIbanBank}
                                onChange={(e) => setMlIbanBank(e.target.value)}
                                placeholder="Banka Adı"
                                className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-lg px-2.5 py-2 text-xs text-[#1d1d1f] dark:text-[#fafafa]"
                              />
                            </div>
                            <input
                              type="text"
                              value={mlIbanValue}
                              onChange={(e) =>
                                setMlIbanValue(formatIbanDisplay(e.target.value))
                              }
                              placeholder="TR00 0000 0000 0000 0000 0000 00"
                              className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-lg px-2.5 py-2 text-xs font-mono text-[#1d1d1f] dark:text-[#fafafa]"
                            />
                            <input
                              type="text"
                              value={mlIbanNote}
                              onChange={(e) => setMlIbanNote(e.target.value)}
                              placeholder="Ödeme açıklaması (opsiyonel)"
                              className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-lg px-2.5 py-2 text-xs text-[#1d1d1f] dark:text-[#fafafa]"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Step 4: Business CRM Link */}
              <div className="space-y-3">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6e6e73] dark:text-zinc-400">
                  4. İşletme &amp; Müşteri Paneli Bağlantısı
                </label>

                <div className="grid grid-cols-3 gap-1.5 bg-[#f5f5f7] dark:bg-[#09090b] p-1 rounded-xl border border-black/[0.08] dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setBusinessMode('new')}
                    className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      businessMode === 'new'
                        ? 'bg-white dark:bg-[#18181b] text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 shadow-xs dark:shadow-none'
                        : 'text-[#6e6e73] dark:text-zinc-400'
                    }`}
                  >
                    + Yeni İşletme
                  </button>
                  <button
                    type="button"
                    onClick={() => setBusinessMode('existing')}
                    className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      businessMode === 'existing'
                        ? 'bg-white dark:bg-[#18181b] text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 shadow-xs dark:shadow-none'
                        : 'text-[#6e6e73] dark:text-zinc-400'
                    }`}
                  >
                    Mevcut ({businesses.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setBusinessMode('none')}
                    className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      businessMode === 'none'
                        ? 'bg-white dark:bg-[#18181b] text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 shadow-xs dark:shadow-none'
                        : 'text-[#6e6e73] dark:text-zinc-400'
                    }`}
                  >
                    Bağımsız
                  </button>
                </div>

                {businessMode === 'new' ? (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                        İşletme / Kişi Adı *
                      </label>
                      <input
                        type="text"
                        value={newBusinessName}
                        onChange={(e) => setNewBusinessName(e.target.value)}
                        placeholder="Örn: Alsancak Kahve Dünyası"
                        className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                          Şehir
                        </label>
                        <input
                          type="text"
                          value={newCity}
                          onChange={(e) => setNewCity(e.target.value)}
                          placeholder="İzmir"
                          className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                          Notlar (Opsiyonel)
                        </label>
                        <input
                          type="text"
                          value={newNotes}
                          onChange={(e) => setNewNotes(e.target.value)}
                          placeholder="Kasa önü stand"
                          className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                        />
                      </div>
                    </div>
                  </div>
                ) : businessMode === 'existing' ? (
                  <div className="space-y-3">
                    {businesses.length === 0 ? (
                      <p className="text-xs text-[#6e6e73] dark:text-zinc-500 bg-[#f5f5f7] dark:bg-[#09090b] p-3 rounded-xl border border-black/[0.08] dark:border-zinc-800">
                        Henüz kayıtlı işletme yok. &ldquo;Yeni İşletme&rdquo; sekmesini kullanın.
                      </p>
                    ) : (
                      <>
                        <select
                          value={selectedBusinessId}
                          onChange={(e) => handleSelectExistingBusiness(e.target.value)}
                          className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                        >
                          {businesses.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.business_name} ({b.city || 'İzmir'})
                            </option>
                          ))}
                        </select>

                        {targetBusinessPreview && (
                          <div className="bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-xl p-3 space-y-1">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1d1d1f] dark:text-zinc-200">
                              <Building2 className="w-3.5 h-3.5 text-[#10b981]" />
                              <span>{targetBusinessPreview.business_name}</span>
                            </div>
                            {targetBusinessPreview.google_review_url && (
                              <p className="text-[11px] font-mono text-[#6e6e73] dark:text-zinc-400 break-all">
                                {targetBusinessPreview.google_review_url}
                              </p>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-[#6e6e73] dark:text-zinc-400 bg-[#f5f5f7] dark:bg-[#09090b] p-3 rounded-xl border border-black/[0.08] dark:border-zinc-800">
                    Kart herhangi bir işletmeye bağlanmadan bağımsız olarak aktive edilir. İstediğiniz zaman sonradan işletmeye atayabilirsiniz.
                  </p>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Drawer Footer */}
        {!successProduct && (
          <div className="px-6 py-4 border-t border-black/[0.08] dark:border-zinc-800 bg-[#f5f5f7]/60 dark:bg-zinc-900/50 flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-medium bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-zinc-300 hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 cursor-pointer disabled:opacity-40"
            >
              İptal
            </button>
            <button
              type="submit"
              form="activate-drawer-form"
              disabled={submitting || !selectedProductId}
              className="inline-flex items-center gap-2 bg-[#10b981] hover:bg-[#059669] disabled:opacity-50 text-white dark:text-zinc-950 font-semibold px-5 py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{isEditMode ? 'Kaydediliyor...' : 'Aktive Ediliyor...'}</span>
                </>
              ) : (
                <>
                  {isEditMode ? (
                    <Edit3 className="w-4 h-4" />
                  ) : (
                    <Zap className="w-4 h-4" />
                  )}
                  <span>{isEditMode ? 'Değişiklikleri Kaydet' : 'Kaydet ve Aktive Et'}</span>
                </>
              )}
            </button>
          </div>
        )}
      </aside>
    </div>
  )
})

export default ActivateDrawer
