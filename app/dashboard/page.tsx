'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import QRCode from 'qrcode'
import { createClient } from '@/utils/supabase/client'
import {
  Business,
  Product,
  NfcType,
  ProductStatus,
  ScanEvent,
  getProductBusiness,
} from '@/types/database'
import PrintExportModal from '@/components/PrintExportModal'
import ThemeToggle from '@/components/ThemeToggle'
import {
  LogOut,
  PlusCircle,
  Zap,
  Printer,
  Package,
  CheckCircle2,
  Clock,
  BarChart3,
  Search,
  ExternalLink,
  Edit3,
  Power,
  Loader2,
  X,
  Building2,
  AlertCircle,
  RefreshCw,
  QrCode,
  ShieldBan,
  Copy,
  Check,
  Wifi,
  ChevronDown,
  ChevronUp,
  Activity,
  Share2,
} from 'lucide-react'

export default function DashboardPage() {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])

  const [products, setProducts] = useState<Product[]>([])
  const [businesses, setBusinesses] = useState<Business[]>([])
  const [totalScans, setTotalScans] = useState<number>(0)
  const [qrScans, setQrScans] = useState<number>(0)
  const [nfcScans, setNfcScans] = useState<number>(0)
  const [recentScans, setRecentScans] = useState<ScanEvent[]>([])
  const [productScanCounts, setProductScanCounts] = useState<
    Record<string, { total: number; qr: number; nfc: number }>
  >({})
  const [showLiveFeed, setShowLiveFeed] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [refreshing, setRefreshing] = useState<boolean>(false)

  // View mode & filters
  const [viewMode, setViewMode] = useState<'products' | 'businesses'>('products')
  const [activeTab, setActiveTab] = useState<'all' | ProductStatus>('all')
  const [searchQuery, setSearchQuery] = useState<string>('')

  // Bulk selection & actions
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [printSelectedOnly, setPrintSelectedOnly] = useState<boolean>(false)
  const [isBulkAssignOpen, setIsBulkAssignOpen] = useState<boolean>(false)
  const [bulkAssignMode, setBulkAssignMode] = useState<'existing' | 'new'>('existing')
  const [bulkAssignBusinessId, setBulkAssignBusinessId] = useState<string>('')
  const [bulkAssignNewName, setBulkAssignNewName] = useState<string>('')
  const [bulkAssignNewUrl, setBulkAssignNewUrl] = useState<string>('')
  const [bulkAssignNewCity, setBulkAssignNewCity] = useState<string>('İzmir')
  const [bulkAssignSubmitting, setBulkAssignSubmitting] = useState<boolean>(false)
  const [bulkAssignError, setBulkAssignError] = useState<string | null>(null)
  const [bulkStatusSubmitting, setBulkStatusSubmitting] = useState<boolean>(false)

  // Businesses tab bulk URL editor modal
  const [editingBusiness, setEditingBusiness] = useState<Business | null>(null)
  const [bizEditName, setBizEditName] = useState<string>('')
  const [bizEditUrl, setBizEditUrl] = useState<string>('')
  const [bizEditCity, setBizEditCity] = useState<string>('İzmir')
  const [bizEditSubmitting, setBizEditSubmitting] = useState<boolean>(false)
  const [bizEditError, setBizEditError] = useState<string | null>(null)

  // Toast notification
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg)
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr))
    }, 2800)
  }, [])

  // Modals state
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false)
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false)
  const [isActivateModalOpen, setIsActivateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)

  // Batch Generator State
  const [batchStartNum, setBatchStartNum] = useState<number>(1)
  const [batchCount, setBatchCount] = useState<number>(100)
  const [batchNfcType, setBatchNfcType] = useState<NfcType>('standard')
  const [batchSubmitting, setBatchSubmitting] = useState(false)
  const [batchError, setBatchError] = useState<string | null>(null)

  // Quick Field Activation State
  const [selectedProductId, setSelectedProductId] = useState<string>('')
  const [businessMode, setBusinessMode] = useState<'new' | 'existing'>('new')
  const [selectedBusinessId, setSelectedBusinessId] = useState<string>('')
  const [newBusinessName, setNewBusinessName] = useState<string>('')
  const [newGoogleReviewUrl, setNewGoogleReviewUrl] = useState<string>('')
  const [newCity, setNewCity] = useState<string>('İzmir')
  const [newNotes, setNewNotes] = useState<string>('')
  const [activateSubmitting, setActivateSubmitting] = useState(false)
  const [activateError, setActivateError] = useState<string | null>(null)
  const [activatedSuccessProduct, setActivatedSuccessProduct] =
    useState<Product | null>(null)

  // Edit Product / Business Link Modal State
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [editBusinessName, setEditBusinessName] = useState<string>('')
  const [editGoogleUrl, setEditGoogleUrl] = useState<string>('')
  const [editCity, setEditCity] = useState<string>('İzmir')
  const [editNotes, setEditNotes] = useState<string>('')
  const [editNfcType, setEditNfcType] = useState<NfcType>('standard')
  const [editSubmitting, setEditSubmitting] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)

  // Action loading state per product row
  const [togglingId, setTogglingId] = useState<string | null>(null)

  // Live QR Test Modal State ("Canlı QR Testi")
  const [testingProduct, setTestingProduct] = useState<Product | null>(null)
  const [testUrlMode, setTestUrlMode] = useState<'production' | 'local'>(
    'production'
  )
  const [testQrDataUrl, setTestQrDataUrl] = useState<string>('')
  const [copiedTestUrl, setCopiedTestUrl] = useState<boolean>(false)

  const currentTestUrl = useMemo(() => {
    if (!testingProduct) return ''
    if (testUrlMode === 'local' && typeof window !== 'undefined') {
      return `${window.location.origin}/r/${testingProduct.product_code}`
    }
    return `https://nfcpatch.link/r/${testingProduct.product_code}`
  }, [testingProduct, testUrlMode])

  useEffect(() => {
    if (!currentTestUrl) {
      setTestQrDataUrl('')
      return
    }
    let cancelled = false
    QRCode.toDataURL(currentTestUrl, {
      errorCorrectionLevel: 'H',
      margin: 2,
      width: 360,
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!cancelled) setTestQrDataUrl(url)
      })
      .catch(() => {
        if (!cancelled) setTestQrDataUrl('')
      })
    return () => {
      cancelled = true
    }
  }, [currentTestUrl])

  function openTestModal(product: Product) {
    setTestingProduct(product)
    setTestUrlMode('production')
    setCopiedTestUrl(false)
  }

  async function handleCopyTestUrl() {
    if (!currentTestUrl) return
    try {
      await navigator.clipboard.writeText(currentTestUrl)
      setCopiedTestUrl(true)
      setTimeout(() => setCopiedTestUrl(false), 2000)
    } catch {
      // ignore clipboard error
    }
  }

  const fetchDashboardData = useCallback(
    async (showSpinner = false) => {
      if (showSpinner) setRefreshing(true)
      try {
        const [
          productsRes,
          businessesRes,
          scansCountRes,
          qrCountRes,
          nfcCountRes,
          allScansRes,
          recentScansRes,
        ] = await Promise.all([
          supabase
            .from('products')
            .select(
              `
              id,
              product_code,
              display_code,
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
                created_at
              )
            `
            )
            .order('product_code', { ascending: true }),
          supabase
            .from('businesses')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase
            .from('scan_events')
            .select('id', { count: 'exact', head: true }),
          supabase
            .from('scan_events')
            .select('id', { count: 'exact', head: true })
            .eq('source', 'qr'),
          supabase
            .from('scan_events')
            .select('id', { count: 'exact', head: true })
            .eq('source', 'nfc'),
          supabase
            .from('scan_events')
            .select('product_id, source')
            .limit(5000),
          supabase
            .from('scan_events')
            .select(
              `
              id,
              product_id,
              source,
              user_agent,
              created_at,
              products (
                id,
                product_code,
                display_code,
                business_id,
                businesses (
                  id,
                  business_name
                )
              )
            `
            )
            .order('created_at', { ascending: false })
            .limit(10),
        ])

        if (productsRes.data) {
          setProducts(productsRes.data as unknown as Product[])
        }
        if (businessesRes.data) {
          setBusinesses(businessesRes.data as Business[])
        }
        if (typeof scansCountRes.count === 'number') {
          setTotalScans(scansCountRes.count)
        }
        if (typeof qrCountRes.count === 'number') {
          setQrScans(qrCountRes.count)
        }
        if (typeof nfcCountRes.count === 'number') {
          setNfcScans(nfcCountRes.count)
        }
        if (allScansRes.data) {
          const counts: Record<string, { total: number; qr: number; nfc: number }> = {}
          for (const row of allScansRes.data as { product_id: string; source: string }[]) {
            if (!counts[row.product_id]) {
              counts[row.product_id] = { total: 0, qr: 0, nfc: 0 }
            }
            counts[row.product_id].total += 1
            if (row.source === 'qr') counts[row.product_id].qr += 1
            if (row.source === 'nfc') counts[row.product_id].nfc += 1
          }
          setProductScanCounts(counts)
        }
        if (recentScansRes.data) {
          setRecentScans(recentScansRes.data as unknown as ScanEvent[])
        }
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [supabase]
  )

  useEffect(() => {
    fetchDashboardData()
  }, [fetchDashboardData])

  // Auto-suggest next available product number
  const nextSuggestedNumber = useMemo(() => {
    if (products.length === 0) return 1
    let maxNum = 0
    for (const p of products) {
      const parsed = parseInt(p.product_code.replace(/\D/g, ''), 10)
      if (!isNaN(parsed) && parsed > maxNum) {
        maxNum = parsed
      }
    }
    return maxNum + 1
  }, [products])

  // KPI metrics
  const kpis = useMemo(() => {
    const total = products.length
    const active = products.filter((p) => p.status === 'active').length
    const unassigned = products.filter((p) => p.status === 'unassigned').length
    return {
      total,
      active,
      unassigned,
      scans: totalScans,
    }
  }, [products, totalScans])

  const unassignedProducts = useMemo(
    () => products.filter((p) => p.status === 'unassigned'),
    [products]
  )

  // Filtered products for table & mobile cards
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return products.filter((p) => {
      if (activeTab !== 'all' && p.status !== activeTab) {
        return false
      }
      if (!q) return true
      const biz = getProductBusiness(p)
      const codeMatch =
        p.product_code.toLowerCase().includes(q) ||
        p.display_code.toLowerCase().includes(q)
      const bizMatch =
        biz?.business_name?.toLowerCase().includes(q) ||
        biz?.city?.toLowerCase().includes(q) ||
        biz?.google_review_url?.toLowerCase().includes(q)
      return Boolean(codeMatch || bizMatch)
    })
  }, [products, activeTab, searchQuery])

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  // Open Batch Generator Modal with auto-suggested start number
  function openBatchModal() {
    setBatchStartNum(nextSuggestedNumber)
    setBatchCount(100)
    setBatchNfcType('standard')
    setBatchError(null)
    setIsBatchModalOpen(true)
  }

  async function handleGenerateBatch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBatchError(null)

    const start = Math.max(1, Math.floor(batchStartNum))
    const count = Math.min(1000, Math.max(1, Math.floor(batchCount)))

    setBatchSubmitting(true)
    try {
      const existingCodes = new Set(products.map((p) => p.product_code))
      const rowsToInsert: {
        product_code: string
        display_code: string
        nfc_type: NfcType
        status: ProductStatus
      }[] = []

      for (let i = 0; i < count; i++) {
        const num = start + i
        const padded = String(num).padStart(4, '0')
        if (!existingCodes.has(padded)) {
          rowsToInsert.push({
            product_code: padded,
            display_code: `QR-${padded}`,
            nfc_type: batchNfcType,
            status: 'unassigned',
          })
        }
      }

      if (rowsToInsert.length === 0) {
        setBatchError(
          'Belirtilen aralıktaki tüm ürün kodları zaten envanterde mevcut.'
        )
        setBatchSubmitting(false)
        return
      }

      const { error } = await supabase.from('products').insert(rowsToInsert)
      if (error) {
        setBatchError(`Parti üretimi başarısız: ${error.message}`)
        setBatchSubmitting(false)
        return
      }

      await fetchDashboardData()
      setIsBatchModalOpen(false)
    } catch {
      setBatchError('Parti üretilirken beklenmeyen bir hata oluştu.')
    } finally {
      setBatchSubmitting(false)
    }
  }

  // Open Quick Activation Modal
  function openActivateModal(product?: Product) {
    setActivateError(null)
    setActivatedSuccessProduct(null)

    if (product) {
      setSelectedProductId(product.id)
    } else if (unassignedProducts.length > 0) {
      setSelectedProductId(unassignedProducts[0].id)
    } else {
      setSelectedProductId('')
    }

    setBusinessMode('new')
    setSelectedBusinessId(businesses[0]?.id || '')
    setNewBusinessName('')
    setNewGoogleReviewUrl('')
    setNewCity('İzmir')
    setNewNotes('')
    setIsActivateModalOpen(true)
  }

  async function handleQuickActivate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setActivateError(null)

    if (!selectedProductId) {
      setActivateError('Lütfen aktive edilecek bir ürün kodu seçin.')
      return
    }

    setActivateSubmitting(true)
    try {
      let targetBusinessId = selectedBusinessId

      if (businessMode === 'new') {
        const cleanName = newBusinessName.trim()
        const cleanUrl = newGoogleReviewUrl.trim()
        if (!cleanName || !cleanUrl) {
          setActivateError('İşletme adı ve Google Yorum linki zorunludur.')
          setActivateSubmitting(false)
          return
        }

        const normalizedUrl = /^https?:\/\//i.test(cleanUrl)
          ? cleanUrl
          : `https://${cleanUrl}`

        const { data: createdBiz, error: bizErr } = await supabase
          .from('businesses')
          .insert({
            business_name: cleanName,
            google_review_url: normalizedUrl,
            city: newCity.trim() || 'İzmir',
            notes: newNotes.trim() || null,
          })
          .select('*')
          .single()

        if (bizErr || !createdBiz) {
          setActivateError(
            `İşletme kaydedilemedi: ${bizErr?.message || 'Bilinmeyen hata'}`
          )
          setActivateSubmitting(false)
          return
        }

        targetBusinessId = createdBiz.id
      } else {
        if (!targetBusinessId) {
          setActivateError('Lütfen listeden bir işletme seçin.')
          setActivateSubmitting(false)
          return
        }
      }

      const { data: updatedProduct, error: prodErr } = await supabase
        .from('products')
        .update({
          status: 'active',
          business_id: targetBusinessId,
          activated_at: new Date().toISOString(),
        })
        .eq('id', selectedProductId)
        .select(
          `
          id,
          product_code,
          display_code,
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
            created_at
          )
        `
        )
        .single()

      if (prodErr || !updatedProduct) {
        setActivateError(
          `Ürün aktive edilemedi: ${prodErr?.message || 'Bilinmeyen hata'}`
        )
        setActivateSubmitting(false)
        return
      }

      setActivatedSuccessProduct(updatedProduct as unknown as Product)
      await fetchDashboardData()
    } catch {
      setActivateError('Aktivasyon sırasında beklenmeyen bir hata oluştu.')
    } finally {
      setActivateSubmitting(false)
    }
  }

  // Open Edit Link Modal
  function openEditModal(product: Product) {
    const biz = getProductBusiness(product)
    setEditingProduct(product)
    setEditBusinessName(biz?.business_name || '')
    setEditGoogleUrl(biz?.google_review_url || '')
    setEditCity(biz?.city || 'İzmir')
    setEditNotes(biz?.notes || '')
    setEditNfcType(product.nfc_type)
    setEditError(null)
    setIsEditModalOpen(true)
  }

  async function handleSaveEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!editingProduct) return
    setEditError(null)

    const cleanName = editBusinessName.trim()
    const cleanUrl = editGoogleUrl.trim()

    if (!cleanName || !cleanUrl) {
      setEditError('İşletme adı ve Google Yorum linki boş bırakılamaz.')
      return
    }

    const normalizedUrl = /^https?:\/\//i.test(cleanUrl)
      ? cleanUrl
      : `https://${cleanUrl}`

    setEditSubmitting(true)
    try {
      let businessId = editingProduct.business_id

      if (businessId) {
        const { error: bizUpdateErr } = await supabase
          .from('businesses')
          .update({
            business_name: cleanName,
            google_review_url: normalizedUrl,
            city: editCity.trim() || 'İzmir',
            notes: editNotes.trim() || null,
          })
          .eq('id', businessId)

        if (bizUpdateErr) {
          setEditError(`İşletme güncellenemedi: ${bizUpdateErr.message}`)
          setEditSubmitting(false)
          return
        }
      } else {
        const { data: createdBiz, error: bizCreateErr } = await supabase
          .from('businesses')
          .insert({
            business_name: cleanName,
            google_review_url: normalizedUrl,
            city: editCity.trim() || 'İzmir',
            notes: editNotes.trim() || null,
          })
          .select('*')
          .single()

        if (bizCreateErr || !createdBiz) {
          setEditError(
            `İşletme oluşturulamadı: ${bizCreateErr?.message || 'Hata'}`
          )
          setEditSubmitting(false)
          return
        }
        businessId = createdBiz.id
      }

      const { error: prodUpdateErr } = await supabase
        .from('products')
        .update({
          business_id: businessId,
          nfc_type: editNfcType,
          status:
            editingProduct.status === 'unassigned'
              ? 'active'
              : editingProduct.status,
          activated_at:
            editingProduct.activated_at || new Date().toISOString(),
        })
        .eq('id', editingProduct.id)

      if (prodUpdateErr) {
        setEditError(`Ürün güncellenemedi: ${prodUpdateErr.message}`)
        setEditSubmitting(false)
        return
      }

      await fetchDashboardData()
      setIsEditModalOpen(false)
    } catch {
      setEditError('Güncelleme sırasında bir hata oluştu.')
    } finally {
      setEditSubmitting(false)
    }
  }

  // Toggle between 'active' and 'disabled'
  async function handleToggleStatus(product: Product) {
    if (product.status === 'unassigned') {
      openActivateModal(product)
      return
    }

    const nextStatus: ProductStatus =
      product.status === 'active' ? 'disabled' : 'active'

    setTogglingId(product.id)
    try {
      await supabase
        .from('products')
        .update({ status: nextStatus })
        .eq('id', product.id)
      await fetchDashboardData()
    } finally {
      setTogglingId(null)
    }
  }

  // 1-Click NFC Chip URL Copy
  async function handleCopyNfcUrl(product: Product) {
    const nfcUrl = `https://nfcpatch.link/r/${product.product_code}?s=nfc`
    try {
      await navigator.clipboard.writeText(nfcUrl)
      showToast(`NFC URL kopyalandı: ${nfcUrl}`)
    } catch {
      showToast('Kopyalama başarısız oldu.')
    }
  }

  // Bulk selection helpers
  function toggleSelectProduct(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const allVisibleSelected =
    filteredProducts.length > 0 &&
    filteredProducts.every((p) => selectedIds.has(p.id))

  function toggleSelectAllVisible() {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (allVisibleSelected) {
        for (const p of filteredProducts) next.delete(p.id)
      } else {
        for (const p of filteredProducts) next.add(p.id)
      }
      return next
    })
  }

  async function handleBulkToggleStatus(targetStatus: 'active' | 'disabled') {
    const ids = Array.from(selectedIds)
    if (ids.length === 0) return

    setBulkStatusSubmitting(true)
    try {
      if (targetStatus === 'active') {
        const eligibleIds = products
          .filter((p) => selectedIds.has(p.id) && Boolean(p.business_id))
          .map((p) => p.id)

        if (eligibleIds.length === 0) {
          showToast('Aktifleştirmek için önce işletme atanmış kart seçin.')
          setBulkStatusSubmitting(false)
          return
        }

        await supabase
          .from('products')
          .update({ status: 'active' })
          .in('id', eligibleIds)
        showToast(`${eligibleIds.length} kart aktifleştirildi.`)
      } else {
        await supabase
          .from('products')
          .update({ status: 'disabled' })
          .in('id', ids)
        showToast(`${ids.length} kart pasife alındı.`)
      }
      setSelectedIds(new Set())
      await fetchDashboardData()
    } finally {
      setBulkStatusSubmitting(false)
    }
  }

  function openBulkAssignModal() {
    setBulkAssignError(null)
    setBulkAssignMode(businesses.length > 0 ? 'existing' : 'new')
    setBulkAssignBusinessId(businesses[0]?.id || '')
    setBulkAssignNewName('')
    setBulkAssignNewUrl('')
    setBulkAssignNewCity('İzmir')
    setIsBulkAssignOpen(true)
  }

  async function handleBulkAssignSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBulkAssignError(null)
    const ids = Array.from(selectedIds)
    if (ids.length === 0) return

    setBulkAssignSubmitting(true)
    try {
      let targetBusinessId = bulkAssignBusinessId

      if (bulkAssignMode === 'new') {
        const cleanName = bulkAssignNewName.trim()
        const cleanUrl = bulkAssignNewUrl.trim()
        if (!cleanName || !cleanUrl) {
          setBulkAssignError('İşletme adı ve Google Yorum linki zorunludur.')
          setBulkAssignSubmitting(false)
          return
        }
        const normalizedUrl = /^https?:\/\//i.test(cleanUrl)
          ? cleanUrl
          : `https://${cleanUrl}`

        const { data: createdBiz, error: bizErr } = await supabase
          .from('businesses')
          .insert({
            business_name: cleanName,
            google_review_url: normalizedUrl,
            city: bulkAssignNewCity.trim() || 'İzmir',
          })
          .select('*')
          .single()

        if (bizErr || !createdBiz) {
          setBulkAssignError(
            `İşletme oluşturulamadı: ${bizErr?.message || 'Hata'}`
          )
          setBulkAssignSubmitting(false)
          return
        }
        targetBusinessId = createdBiz.id
      } else if (!targetBusinessId) {
        setBulkAssignError('Lütfen bir işletme seçin.')
        setBulkAssignSubmitting(false)
        return
      }

      const { error: updateErr } = await supabase
        .from('products')
        .update({
          business_id: targetBusinessId,
          status: 'active',
          activated_at: new Date().toISOString(),
        })
        .in('id', ids)

      if (updateErr) {
        setBulkAssignError(`Kartlar atanamadı: ${updateErr.message}`)
        setBulkAssignSubmitting(false)
        return
      }

      setIsBulkAssignOpen(false)
      setSelectedIds(new Set())
      showToast(`${ids.length} kart işletmeye atandı ve aktifleştirildi.`)
      await fetchDashboardData()
    } finally {
      setBulkAssignSubmitting(false)
    }
  }

  // Businesses View grouped summaries
  const businessSummaries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return businesses
      .map((biz) => {
        const bizProducts = products.filter((p) => p.business_id === biz.id)
        const activeCount = bizProducts.filter((p) => p.status === 'active').length
        let total = 0
        let qr = 0
        let nfc = 0
        for (const p of bizProducts) {
          const c = productScanCounts[p.id]
          if (c) {
            total += c.total
            qr += c.qr
            nfc += c.nfc
          }
        }
        return {
          business: biz,
          products: bizProducts,
          cardCount: bizProducts.length,
          activeCount,
          totalScans: total,
          qrScans: qr,
          nfcScans: nfc,
        }
      })
      .filter((item) => {
        if (!q) return true
        return (
          item.business.business_name.toLowerCase().includes(q) ||
          (item.business.city || '').toLowerCase().includes(q) ||
          item.business.google_review_url.toLowerCase().includes(q)
        )
      })
  }, [businesses, products, productScanCounts, searchQuery])

  function openBusinessEditModal(biz: Business) {
    setEditingBusiness(biz)
    setBizEditName(biz.business_name)
    setBizEditUrl(biz.google_review_url)
    setBizEditCity(biz.city || 'İzmir')
    setBizEditError(null)
  }

  async function handleSaveBusinessEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!editingBusiness) return
    setBizEditError(null)

    const cleanName = bizEditName.trim()
    const cleanUrl = bizEditUrl.trim()
    if (!cleanName || !cleanUrl) {
      setBizEditError('İşletme adı ve Google Yorum linki zorunludur.')
      return
    }
    const normalizedUrl = /^https?:\/\//i.test(cleanUrl)
      ? cleanUrl
      : `https://${cleanUrl}`

    setBizEditSubmitting(true)
    try {
      const { error } = await supabase
        .from('businesses')
        .update({
          business_name: cleanName,
          google_review_url: normalizedUrl,
          city: bizEditCity.trim() || 'İzmir',
        })
        .eq('id', editingBusiness.id)

      if (error) {
        setBizEditError(`Güncellenemedi: ${error.message}`)
        setBizEditSubmitting(false)
        return
      }

      setEditingBusiness(null)
      showToast('İşletmenin tüm kartlarının hedef linki güncellendi.')
      await fetchDashboardData()
    } finally {
      setBizEditSubmitting(false)
    }
  }

  async function handleCopyBusinessReport(summary: {
    business: Business
    cardCount: number
    activeCount: number
    totalScans: number
    qrScans: number
    nfcScans: number
  }) {
    const text = [
      `*NFCPATCH Performans Raporu — ${summary.business.business_name}*`,
      `📍 Şehir: ${summary.business.city || 'İzmir'}`,
      `💳 Kart Sayısı: ${summary.activeCount} Aktif / ${summary.cardCount} Toplam`,
      `📊 Toplam Okutma: ${summary.totalScans} (QR: ${summary.qrScans} | NFC: ${summary.nfcScans})`,
      `🔗 Hedef Link: ${summary.business.google_review_url}`,
    ].join('\n')

    try {
      await navigator.clipboard.writeText(text)
      showToast(`${summary.business.business_name} WhatsApp raporu kopyalandı.`)
    } catch {
      showToast('Rapor kopyalanamadı.')
    }
  }

  function renderStatusBadge(status: ProductStatus) {
    if (status === 'active') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-500/10 text-[#059669] dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
          <span className="w-1.5 h-1.5 rounded-full bg-[#10b981] dark:bg-emerald-400 animate-pulse" />
          Aktif
        </span>
      )
    }
    if (status === 'unassigned') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 dark:bg-[#f59e0b]/10 text-amber-700 dark:text-[#f59e0b] border border-amber-200 dark:border-[#f59e0b]/25">
          <span className="w-1.5 h-1.5 rounded-full bg-[#f59e0b]" />
          Boşta
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20">
        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 dark:bg-rose-400" />
        Pasif
      </span>
    )
  }

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || 'https://nfcpatch.link'
  ).replace(/\/$/, '')

  return (
    <div className="min-h-screen bg-[#f5f5f7] dark:bg-[#09090b] text-[#1d1d1f] dark:text-[#fafafa] flex flex-col transition-colors duration-200">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-[#09090b]/90 backdrop-blur-xl border-b border-black/[0.08] dark:border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-light.png"
              alt="NFCPATCH"
              className="h-9 w-auto object-contain block dark:hidden"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="NFCPATCH"
              className="h-9 w-auto object-contain hidden dark:block"
            />
            <div className="hidden sm:block border-l border-black/[0.08] dark:border-zinc-800 pl-3">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#f5f5f7] dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 text-[#6e6e73] dark:text-zinc-400">
                  Admin
                </span>
              </div>
              <p className="text-[11px] text-[#6e6e73] dark:text-zinc-500 mt-0.5">
                Dinamik QR &amp; NTAG213 Saha Aktivasyon Paneli
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => openActivateModal()}
              className="inline-flex items-center gap-1.5 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold px-3.5 py-2 rounded-xl text-xs sm:text-sm transition-colors cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              <span>Hızlı Aktivasyon</span>
            </button>

            <button
              type="button"
              onClick={openBatchModal}
              className="inline-flex items-center gap-1.5 bg-white dark:bg-[#18181b] hover:bg-[#f5f5f7] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 font-medium px-3.5 py-2 rounded-xl text-xs sm:text-sm transition-colors cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-[#10b981]" />
              <span>Yeni Parti Üret</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPrintSelectedOnly(false)
                setIsPrintModalOpen(true)
              }}
              className="inline-flex items-center gap-1.5 bg-white dark:bg-[#18181b] hover:bg-[#f5f5f7] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 font-medium px-3.5 py-2 rounded-xl text-xs sm:text-sm transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 text-[#10b981]" />
              <span className="hidden md:inline">Matbaa Baskı Çıktısı</span>
              <span className="md:hidden">Baskı</span>
            </button>

            <ThemeToggle className="rounded-xl" />

            <button
              type="button"
              onClick={() => fetchDashboardData(true)}
              title="Verileri Yenile"
              className="p-2 rounded-xl bg-white dark:bg-[#18181b] hover:bg-[#f5f5f7] dark:hover:bg-zinc-800 border border-black/[0.08] dark:border-zinc-800 text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${refreshing ? 'animate-spin text-[#10b981]' : ''}`}
              />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Çıkış Yap"
              className="inline-flex items-center gap-1.5 bg-white dark:bg-[#18181b] hover:bg-rose-50 dark:hover:bg-rose-500/10 hover:border-rose-200 dark:hover:border-rose-500/30 hover:text-rose-600 dark:hover:text-rose-300 text-[#6e6e73] dark:text-zinc-400 border border-black/[0.08] dark:border-zinc-800 px-3 py-2 rounded-xl text-xs sm:text-sm transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Çıkış</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6 flex-1">
        {/* 4-Column Responsive KPI Grid */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl p-4 sm:p-5 flex items-center justify-between shadow-xs dark:shadow-none transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md dark:hover:border-zinc-700">
            <div className="space-y-1">
              <p className="text-xs text-[#6e6e73] dark:text-zinc-400 font-medium">
                Toplam Stok
              </p>
              <p className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1d1d1f] dark:text-[#fafafa] font-mono tabular-nums">
                {kpis.total}
              </p>
            </div>
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#f5f5f7] dark:bg-zinc-800/80 border border-black/[0.08] dark:border-zinc-700/60 ring-1 ring-inset ring-white/70 dark:ring-white/5 flex items-center justify-center text-[#1d1d1f] dark:text-zinc-300 shadow-xs">
              <Package className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl p-4 sm:p-5 flex items-center justify-between shadow-xs dark:shadow-none transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md dark:hover:border-zinc-700">
            <div className="space-y-1">
              <p className="text-xs text-[#6e6e73] dark:text-zinc-400 font-medium">
                Aktif Kartlar
              </p>
              <p className="text-2xl sm:text-3xl font-bold tracking-tight text-[#10b981] font-mono tabular-nums">
                {kpis.active}
              </p>
            </div>
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 ring-1 ring-inset ring-white/60 dark:ring-emerald-400/10 flex items-center justify-center text-[#10b981] shadow-xs">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl p-4 sm:p-5 flex items-center justify-between shadow-xs dark:shadow-none transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md dark:hover:border-zinc-700">
            <div className="space-y-1">
              <p className="text-xs text-[#6e6e73] dark:text-zinc-400 font-medium">
                Boşta Stok
              </p>
              <p className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f59e0b] font-mono tabular-nums">
                {kpis.unassigned}
              </p>
            </div>
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-amber-50 dark:bg-[#f59e0b]/10 border border-amber-200 dark:border-[#f59e0b]/25 ring-1 ring-inset ring-white/60 dark:ring-amber-400/10 flex items-center justify-center text-[#f59e0b] shadow-xs">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-2.5 shadow-xs dark:shadow-none transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md dark:hover:border-zinc-700">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1 min-w-0">
                <p className="text-xs text-[#6e6e73] dark:text-zinc-400 font-medium">
                  Toplam Okutma
                </p>
                <p className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1d1d1f] dark:text-[#fafafa] font-mono tabular-nums">
                  {kpis.scans}
                </p>
              </div>
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 ring-1 ring-inset ring-white/60 dark:ring-emerald-400/10 flex items-center justify-center text-[#10b981] shrink-0 shadow-xs">
                <BarChart3 className="w-5 h-5" />
              </div>
            </div>

            {(() => {
              const totalSourceScans = qrScans + nfcScans
              const qrPct =
                totalSourceScans > 0
                  ? Math.round((qrScans / totalSourceScans) * 100)
                  : 50
              const nfcPct = totalSourceScans > 0 ? 100 - qrPct : 50
              return (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[#6e6e73] dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1 text-[#10b981]">
                      <QrCode className="w-3 h-3" />
                      QR: {qrScans}
                      {totalSourceScans > 0 && (
                        <span className="opacity-75">({qrPct}%)</span>
                      )}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#f59e0b]">
                      <Wifi className="w-3 h-3" />
                      NFC: {nfcScans}
                      {totalSourceScans > 0 && (
                        <span className="opacity-75">({nfcPct}%)</span>
                      )}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-black/[0.06] dark:bg-zinc-800 overflow-hidden flex">
                    {totalSourceScans > 0 ? (
                      <>
                        <div
                          className="h-full bg-[#10b981] transition-all duration-500"
                          style={{ width: `${qrPct}%` }}
                        />
                        <div
                          className="h-full bg-[#f59e0b] transition-all duration-500"
                          style={{ width: `${nfcPct}%` }}
                        />
                      </>
                    ) : (
                      <div className="h-full w-full bg-black/[0.06] dark:bg-zinc-800" />
                    )}
                  </div>
                </div>
              )
            })()}
          </div>
        </section>

        {/* Collapsible Live Scan Feed ("Son 10 Canlı Okutma") */}
        <section className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl overflow-hidden shadow-xs dark:shadow-none">
          <button
            type="button"
            onClick={() => setShowLiveFeed((v) => !v)}
            className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#f5f5f7]/60 dark:hover:bg-zinc-900/50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse" />
              <Activity className="w-4 h-4 text-[#10b981]" />
              <span className="text-xs sm:text-sm font-semibold text-[#1d1d1f] dark:text-[#fafafa]">
                Son 10 Canlı Okutma
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#f5f5f7] dark:bg-zinc-800 text-[#6e6e73] dark:text-zinc-400">
                {recentScans.length}
              </span>
            </div>
            {showLiveFeed ? (
              <ChevronUp className="w-4 h-4 text-[#6e6e73] dark:text-zinc-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#6e6e73] dark:text-zinc-400" />
            )}
          </button>

          {showLiveFeed && (
            <div className="border-t border-black/[0.08] dark:border-zinc-800 px-4 sm:px-5 py-3">
              {recentScans.length === 0 ? (
                <p className="text-xs text-[#6e6e73] dark:text-zinc-500 py-3 text-center">
                  Henüz okutma kaydı bulunmuyor.
                </p>
              ) : (
                <div className="divide-y divide-black/[0.06] dark:divide-zinc-800">
                  {recentScans.map((ev) => {
                    const evProd = ev.products
                    const evBiz = evProd?.businesses
                      ? Array.isArray(evProd.businesses)
                        ? evProd.businesses[0]
                        : evProd.businesses
                      : null
                    return (
                      <div
                        key={ev.id}
                        className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono font-semibold text-[#1d1d1f] dark:text-[#fafafa]">
                            {evProd?.display_code || 'QR-????'}
                          </span>
                          <span className="text-[#6e6e73] dark:text-zinc-400 truncate">
                            {evBiz?.business_name || 'Tanımsız İşletme'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono font-medium border ${
                              ev.source === 'nfc'
                                ? 'bg-amber-50 dark:bg-[#f59e0b]/10 text-amber-700 dark:text-[#f59e0b] border-amber-200 dark:border-[#f59e0b]/25'
                                : ev.source === 'qr'
                                  ? 'bg-emerald-50 dark:bg-emerald-500/10 text-[#059669] dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20'
                                  : 'bg-[#f5f5f7] dark:bg-zinc-800 text-[#6e6e73] dark:text-zinc-400 border-black/[0.08] dark:border-zinc-700'
                            }`}
                          >
                            {ev.source === 'nfc' ? (
                              <Wifi className="w-3 h-3" />
                            ) : (
                              <QrCode className="w-3 h-3" />
                            )}
                            {ev.source.toUpperCase()}
                          </span>
                          <span className="text-[11px] text-[#6e6e73] dark:text-zinc-500 font-mono">
                            {new Date(ev.created_at).toLocaleString('tr-TR', {
                              day: '2-digit',
                              month: '2-digit',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Filter Bar & Search */}
        <section className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl p-4 space-y-4 shadow-xs dark:shadow-none">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {/* View Switcher: Ürünler | İşletmeler */}
              <div className="inline-flex items-center bg-[#f5f5f7] dark:bg-[#09090b] p-1 rounded-xl border border-black/[0.08] dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setViewMode('products')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    viewMode === 'products'
                      ? 'bg-white dark:bg-[#18181b] text-[#1d1d1f] dark:text-[#fafafa] shadow-xs dark:shadow-none'
                      : 'text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa]'
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5 text-[#10b981]" />
                  <span>Ürünler ({products.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('businesses')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    viewMode === 'businesses'
                      ? 'bg-white dark:bg-[#18181b] text-[#1d1d1f] dark:text-[#fafafa] shadow-xs dark:shadow-none'
                      : 'text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa]'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5 text-[#10b981]" />
                  <span>İşletmeler ({businesses.length})</span>
                </button>
              </div>

              {/* Filter Tabs (Products View only) */}
              {viewMode === 'products' && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                  {(
                    [
                      { key: 'all', label: `Tümü (${products.length})` },
                      {
                        key: 'unassigned',
                        label: `Boşta (${kpis.unassigned})`,
                      },
                      { key: 'active', label: `Aktif (${kpis.active})` },
                      {
                        key: 'disabled',
                        label: `Pasif (${products.filter((p) => p.status === 'disabled').length})`,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveTab(tab.key)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        activeTab === tab.key
                          ? 'bg-[#10b981] text-white dark:text-zinc-950 font-semibold'
                          : 'bg-[#f5f5f7] dark:bg-[#09090b] text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Real-time Search */}
            <div className="relative w-full lg:w-80">
              <Search className="w-4 h-4 text-[#6e6e73] dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  viewMode === 'businesses'
                    ? 'İşletme adı, şehir veya link ara...'
                    : 'Kod (QR-0001) veya işletme ara...'
                }
                className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl pl-10 pr-8 py-2 text-xs sm:text-sm text-[#1d1d1f] dark:text-[#fafafa] placeholder:text-[#6e6e73] dark:placeholder:text-zinc-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6e6e73] dark:text-zinc-500 hover:text-[#1d1d1f] dark:hover:text-[#fafafa]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Loading / Content */}
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-[#6e6e73] dark:text-zinc-400">
              <Loader2 className="w-6 h-6 animate-spin text-[#10b981]" />
              <span className="text-xs">Veriler yükleniyor...</span>
            </div>
          ) : viewMode === 'businesses' ? (
            businessSummaries.length === 0 ? (
              <div className="py-14 text-center space-y-2 border border-dashed border-black/[0.12] dark:border-zinc-800 rounded-xl bg-[#f5f5f7]/60 dark:bg-[#09090b]/50">
                <Building2 className="w-8 h-8 text-[#6e6e73] dark:text-zinc-600 mx-auto" />
                <p className="text-sm font-medium text-[#1d1d1f] dark:text-zinc-300">
                  Kayıtlı işletme bulunamadı
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {businessSummaries.map((item) => (
                  <div
                    key={item.business.id}
                    className="bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all duration-200 hover:border-black/[0.15] dark:hover:border-zinc-700 hover:shadow-sm"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-[#10b981] shrink-0" />
                            <h3 className="text-base font-bold text-[#1d1d1f] dark:text-[#fafafa]">
                              {item.business.business_name}
                            </h3>
                          </div>
                          <p className="text-xs text-[#6e6e73] dark:text-zinc-400 mt-0.5">
                            {item.business.city || 'İzmir'}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 text-xs font-mono">
                          <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-[#059669] dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 font-semibold">
                            {item.activeCount}/{item.cardCount} Kart
                          </span>
                          <span className="px-2.5 py-1 rounded-full bg-white dark:bg-[#18181b] text-[#1d1d1f] dark:text-zinc-200 border border-black/[0.08] dark:border-zinc-800 font-semibold">
                            {item.totalScans} Okutma
                          </span>
                        </div>
                      </div>

                      <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-xl p-3 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] text-[#6e6e73] dark:text-zinc-400">
                          <span>Hedef Google Yorum Linki</span>
                          <span className="font-mono">
                            QR: {item.qrScans} • NFC: {item.nfcScans}
                          </span>
                        </div>
                        <a
                          href={item.business.google_review_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-mono text-[#10b981] hover:underline break-all block"
                        >
                          {item.business.google_review_url}
                        </a>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => openBusinessEditModal(item.business)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold py-2 px-3 rounded-xl text-xs transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Tüm Kartların Linkini Güncelle</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyBusinessReport(item)}
                        className="inline-flex items-center justify-center gap-1.5 bg-white dark:bg-[#18181b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 font-medium py-2 px-3 rounded-xl text-xs transition-colors cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5 text-[#10b981]" />
                        <span>WhatsApp Rapor Özeti Kopyala</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : filteredProducts.length === 0 ? (
            <div className="py-14 text-center space-y-3 border border-dashed border-black/[0.12] dark:border-zinc-800 rounded-xl bg-[#f5f5f7]/60 dark:bg-[#09090b]/50">
              <QrCode className="w-8 h-8 text-[#6e6e73] dark:text-zinc-600 mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-[#1d1d1f] dark:text-zinc-300">
                  Gösterilecek ürün bulunamadı
                </p>
                <p className="text-xs text-[#6e6e73] dark:text-zinc-500">
                  &ldquo;Yeni Parti Üret&rdquo; butonunu kullanarak ilk QR/NFC ürün partinizi oluşturabilirsiniz.
                </p>
              </div>
              <button
                type="button"
                onClick={openBatchModal}
                className="inline-flex items-center gap-1.5 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold px-4 py-2 rounded-xl text-xs transition-colors cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Yeni Parti Üret (0001 - 0100)</span>
              </button>
            </div>
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto border border-black/[0.08] dark:border-zinc-800 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#f5f5f7] dark:bg-[#09090b] border-b border-black/[0.08] dark:border-zinc-800 text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73] dark:text-zinc-400">
                      <th className="py-3 px-3 w-10">
                        <input
                          type="checkbox"
                          checked={allVisibleSelected}
                          onChange={toggleSelectAllVisible}
                          aria-label="Tümünü Seç"
                          className="w-4 h-4 rounded accent-[#10b981] cursor-pointer"
                        />
                      </th>
                      <th className="py-3 px-4">Kod</th>
                      <th className="py-3 px-4">NFC Tipi</th>
                      <th className="py-3 px-4">Durum</th>
                      <th className="py-3 px-4">Atanan İşletme &amp; Hedef Link</th>
                      <th className="py-3 px-4 text-right">İşlemler</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.06] dark:divide-zinc-800 text-sm">
                    {filteredProducts.map((product) => {
                      const biz = getProductBusiness(product)
                      const isSelected = selectedIds.has(product.id)
                      return (
                        <tr
                          key={product.id}
                          className={`transition-all duration-200 ${
                            isSelected
                              ? 'bg-emerald-50/70 dark:bg-emerald-500/5'
                              : 'hover:bg-[#f5f5f7]/80 dark:hover:bg-zinc-900/60'
                          }`}
                        >
                          <td className="py-3.5 px-3">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectProduct(product.id)}
                              aria-label={`${product.display_code} seç`}
                              className="w-4 h-4 rounded accent-[#10b981] cursor-pointer"
                            />
                          </td>
                          <td className="py-3.5 px-4 font-mono font-semibold text-[#1d1d1f] dark:text-[#fafafa]">
                            <div>{product.display_code}</div>
                            <div className="text-[11px] text-[#6e6e73] dark:text-zinc-500 font-normal">
                              /r/{product.product_code}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-mono bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-zinc-300">
                              {product.nfc_type === 'anti_metal'
                                ? 'Anti-Metal'
                                : 'Standart'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            {renderStatusBadge(product.status)}
                          </td>
                          <td className="py-3.5 px-4 max-w-xs">
                            {biz ? (
                              <div className="space-y-0.5">
                                <div className="font-medium text-[#1d1d1f] dark:text-zinc-100 flex items-center gap-1.5">
                                  <Building2 className="w-3.5 h-3.5 text-[#10b981] shrink-0" />
                                  <span className="truncate">
                                    {biz.business_name}
                                  </span>
                                  {biz.city && (
                                    <span className="text-[11px] text-[#6e6e73] dark:text-zinc-500">
                                      ({biz.city})
                                    </span>
                                  )}
                                </div>
                                <a
                                  href={biz.google_review_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-[#6e6e73] dark:text-zinc-400 hover:text-[#10b981] truncate block font-mono"
                                >
                                  {biz.google_review_url}
                                </a>
                              </div>
                            ) : (
                              <span className="text-xs text-[#6e6e73] dark:text-zinc-500 italic">
                                Henüz işletme atanmadı
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center justify-end gap-1.5">
                              {product.status === 'unassigned' ? (
                                <button
                                  type="button"
                                  onClick={() => openActivateModal(product)}
                                  className="inline-flex items-center gap-1 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
                                >
                                  <Zap className="w-3.5 h-3.5" />
                                  <span>Aktive Et</span>
                                </button>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(product)}
                                    className="inline-flex items-center gap-1 bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-200 border border-black/[0.08] dark:border-zinc-800 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
                                  >
                                    <Edit3 className="w-3.5 h-3.5 text-[#6e6e73] dark:text-zinc-400" />
                                    <span>Linki Düzenle</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={togglingId === product.id}
                                    onClick={() => handleToggleStatus(product)}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                                      product.status === 'active'
                                        ? 'bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/25'
                                        : 'bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/25'
                                    }`}
                                  >
                                    <Power className="w-3.5 h-3.5" />
                                    <span>
                                      {product.status === 'active'
                                        ? 'Durdur'
                                        : 'Aktifleştir'}
                                    </span>
                                  </button>
                                </>
                              )}

                              <button
                                type="button"
                                onClick={() => handleCopyNfcUrl(product)}
                                title={`NFC Chip URL Kopyala: https://nfcpatch.link/r/${product.product_code}?s=nfc`}
                                className="inline-flex items-center gap-1 bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-300 border border-black/[0.08] dark:border-zinc-800 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
                              >
                                <Wifi className="w-3.5 h-3.5 text-[#f59e0b]" />
                                <span>NFC</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => openTestModal(product)}
                                className="inline-flex items-center gap-1 bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-300 border border-black/[0.08] dark:border-zinc-800 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
                              >
                                <QrCode className="w-3.5 h-3.5 text-[#10b981]" />
                                <span>Test Et</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View */}
              <div className="md:hidden grid grid-cols-1 gap-3">
                {filteredProducts.map((product) => {
                  const biz = getProductBusiness(product)
                  const isSelected = selectedIds.has(product.id)
                  return (
                    <div
                      key={product.id}
                      className={`border rounded-xl p-4 space-y-3 transition-all duration-200 ${
                        isSelected
                          ? 'bg-emerald-50/60 dark:bg-emerald-500/5 border-[#10b981]'
                          : 'bg-[#f5f5f7] dark:bg-[#09090b] border-black/[0.08] dark:border-zinc-800 hover:border-black/[0.15] dark:hover:border-zinc-700 hover:shadow-sm'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectProduct(product.id)}
                            aria-label={`${product.display_code} seç`}
                            className="w-4 h-4 rounded accent-[#10b981] cursor-pointer"
                          />
                          <span className="font-mono font-bold text-base text-[#1d1d1f] dark:text-[#fafafa]">
                            {product.display_code}
                          </span>
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 text-[#6e6e73] dark:text-zinc-400">
                            {product.nfc_type === 'anti_metal'
                              ? 'Anti-Metal'
                              : 'Standart'}
                          </span>
                        </div>
                        {renderStatusBadge(product.status)}
                      </div>

                      {biz ? (
                        <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-lg p-2.5 space-y-1">
                          <div className="text-xs font-semibold text-[#1d1d1f] dark:text-[#fafafa] flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5 text-[#10b981] shrink-0" />
                            <span>{biz.business_name}</span>
                            {biz.city && (
                              <span className="text-[#6e6e73] dark:text-zinc-500 font-normal">
                                ({biz.city})
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#6e6e73] dark:text-zinc-400 font-mono truncate">
                            {biz.google_review_url}
                          </p>
                        </div>
                      ) : (
                        <p className="text-xs text-[#6e6e73] dark:text-zinc-500 italic">
                          Henüz bir işletmeye tanımlanmadı (`/r/{product.product_code}`)
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {product.status === 'unassigned' ? (
                          <button
                            type="button"
                            onClick={() => openActivateModal(product)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold py-2 px-3 rounded-lg text-xs transition-colors cursor-pointer"
                          >
                            <Zap className="w-3.5 h-3.5" />
                            <span>Hemen Aktive Et</span>
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditModal(product)}
                              className="flex-1 inline-flex items-center justify-center gap-1 bg-white dark:bg-[#18181b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-200 border border-black/[0.08] dark:border-zinc-800 py-2 px-3 rounded-lg text-xs transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-[#6e6e73] dark:text-zinc-400" />
                              <span>Linki Düzenle</span>
                            </button>
                            <button
                              type="button"
                              disabled={togglingId === product.id}
                              onClick={() => handleToggleStatus(product)}
                              className={`inline-flex items-center justify-center gap-1 py-2 px-3 rounded-lg text-xs border transition-colors cursor-pointer ${
                                product.status === 'active'
                                  ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/25'
                                  : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/25'
                              }`}
                            >
                              <Power className="w-3.5 h-3.5" />
                              <span>
                                {product.status === 'active'
                                  ? 'Durdur'
                                  : 'Aktifleştir'}
                              </span>
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => handleCopyNfcUrl(product)}
                          className="inline-flex items-center justify-center gap-1 bg-white dark:bg-[#18181b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-300 border border-black/[0.08] dark:border-zinc-800 py-2 px-3 rounded-lg text-xs transition-colors cursor-pointer"
                        >
                          <Wifi className="w-3.5 h-3.5 text-[#f59e0b]" />
                          <span>NFC</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openTestModal(product)}
                          className="inline-flex items-center justify-center gap-1 bg-white dark:bg-[#18181b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-300 border border-black/[0.08] dark:border-zinc-800 py-2 px-3 rounded-lg text-xs transition-colors cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5 text-[#10b981]" />
                          <span>Test Et</span>
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </section>
      </main>

      {/* MODAL 1: Batch Product & QR Generator ("Yeni Parti Üret") */}
      {isBatchModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 dark:bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-black/[0.08] dark:border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <PlusCircle className="w-5 h-5 text-[#10b981]" />
                <h2 className="text-base font-bold text-[#1d1d1f] dark:text-[#fafafa]">
                  Yeni Parti Üret (Toplu Stok)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsBatchModalOpen(false)}
                className="text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGenerateBatch} className="p-6 space-y-4">
              {batchError && (
                <div className="flex items-start gap-2 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 p-3 rounded-xl text-xs">
                  <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
                  <span>{batchError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                    Başlangıç Numarası
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={batchStartNum}
                    onChange={(e) =>
                      setBatchStartNum(parseInt(e.target.value, 10) || 1)
                    }
                    className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                    Üretilecek Adet
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    required
                    value={batchCount}
                    onChange={(e) =>
                      setBatchCount(parseInt(e.target.value, 10) || 1)
                    }
                    className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa] font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                  NFC Çip Tipi
                </label>
                <select
                  value={batchNfcType}
                  onChange={(e) => setBatchNfcType(e.target.value as NfcType)}
                  className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                >
                  <option value="standard">Standart NTAG213</option>
                  <option value="anti_metal">Anti-Metal NTAG213</option>
                </select>
              </div>

              <div className="bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-xl p-3.5 space-y-1 text-xs">
                <div className="flex justify-between text-[#6e6e73] dark:text-zinc-400">
                  <span>Üretilecek Kod Aralığı:</span>
                  <span className="font-mono font-semibold text-[#10b981]">
                    QR-{String(batchStartNum).padStart(4, '0')} → QR-
                    {String(
                      Math.max(batchStartNum, batchStartNum + batchCount - 1)
                    ).padStart(4, '0')}
                  </span>
                </div>
                <div className="flex justify-between text-[#6e6e73] dark:text-zinc-500 text-[11px]">
                  <span>Kalıcı Yönlendirme Formatı:</span>
                  <span className="font-mono">
                    {siteUrl}/r/{String(batchStartNum).padStart(4, '0')}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsBatchModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-medium bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-zinc-300 hover:bg-[#e8e8ed] dark:hover:text-[#fafafa] cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={batchSubmitting}
                  className="inline-flex items-center gap-2 bg-[#10b981] hover:bg-[#059669] disabled:opacity-50 text-white dark:text-zinc-950 font-semibold px-5 py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
                >
                  {batchSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Üretiliyor...</span>
                    </>
                  ) : (
                    <span>{batchCount} Adet Kart Üret</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Quick Field Activation ("Aktive Et") */}
      {isActivateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 dark:bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-black/[0.08] dark:border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Zap className="w-5 h-5 text-[#10b981]" />
                <h2 className="text-base font-bold text-[#1d1d1f] dark:text-[#fafafa]">
                  Saha Hızlı Aktivasyon
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsActivateModalOpen(false)}
                className="text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activatedSuccessProduct ? (
              <div className="p-6 space-y-5 text-center">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-[#10b981] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-lg font-bold text-[#1d1d1f] dark:text-[#fafafa]">
                    {activatedSuccessProduct.display_code} Başarıyla Aktive Edildi!
                  </h3>
                  <p className="text-xs text-[#6e6e73] dark:text-zinc-400">
                    Kart şu andan itibaren doğrudan işletmenin Google Değerlendirme sayfasına yönlendiriyor.
                  </p>
                </div>

                <div className="bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-xl p-3.5 text-xs font-mono text-[#10b981] break-all">
                  {siteUrl}/r/{activatedSuccessProduct.product_code}
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const prod = activatedSuccessProduct
                      setIsActivateModalOpen(false)
                      openTestModal(prod)
                    }}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold px-5 py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>Canlı Test Et ({activatedSuccessProduct.display_code})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsActivateModalOpen(false)}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-medium bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-zinc-300 hover:bg-[#e8e8ed] dark:hover:text-[#fafafa] cursor-pointer"
                  >
                    Kapat
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleQuickActivate} className="p-6 space-y-4">
                {activateError && (
                  <div className="flex items-start gap-2 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 p-3 rounded-xl text-xs">
                    <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
                    <span>{activateError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                    Aktive Edilecek Boşta Kart Kodu
                  </label>
                  {unassignedProducts.length === 0 ? (
                    <div className="bg-amber-50 dark:bg-[#f59e0b]/10 border border-amber-200 dark:border-[#f59e0b]/25 text-amber-800 dark:text-amber-300 rounded-xl p-3 text-xs">
                      Boşta (`unassigned`) ürün bulunmuyor. Önce yeni parti üretin.
                    </div>
                  ) : (
                    <select
                      value={selectedProductId}
                      onChange={(e) => setSelectedProductId(e.target.value)}
                      className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa] font-mono"
                    >
                      {unassignedProducts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.display_code} ({p.nfc_type === 'anti_metal' ? 'Anti-Metal' : 'Standart'}) — /r/{p.product_code}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Mode Switcher: New Business vs Existing Business */}
                <div className="grid grid-cols-2 gap-2 bg-[#f5f5f7] dark:bg-[#09090b] p-1 rounded-xl border border-black/[0.08] dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setBusinessMode('new')}
                    className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      businessMode === 'new'
                        ? 'bg-white dark:bg-[#18181b] text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 shadow-xs dark:shadow-none'
                        : 'text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa]'
                    }`}
                  >
                    + Yeni İşletme Ekle
                  </button>
                  <button
                    type="button"
                    onClick={() => setBusinessMode('existing')}
                    className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      businessMode === 'existing'
                        ? 'bg-white dark:bg-[#18181b] text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 shadow-xs dark:shadow-none'
                        : 'text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa]'
                    }`}
                  >
                    Mevcut İşletme Seç ({businesses.length})
                  </button>
                </div>

                {businessMode === 'new' ? (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                        İşletme Adı *
                      </label>
                      <input
                        type="text"
                        required
                        value={newBusinessName}
                        onChange={(e) => setNewBusinessName(e.target.value)}
                        placeholder="Örn: Alsancak Kahve Dünyası"
                        className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                        Google Yorum / Değerlendirme Linki *
                      </label>
                      <input
                        type="text"
                        required
                        value={newGoogleReviewUrl}
                        onChange={(e) => setNewGoogleReviewUrl(e.target.value)}
                        placeholder="https://g.page/r/.../review"
                        className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa] font-mono"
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
                          placeholder="Masa üstü stand"
                          className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                      Kayıtlı İşletme Seçin
                    </label>
                    {businesses.length === 0 ? (
                      <p className="text-xs text-[#6e6e73] dark:text-zinc-500">
                        Henüz kayıtlı işletme yok. &ldquo;Yeni İşletme Ekle&rdquo; sekmesini kullanın.
                      </p>
                    ) : (
                      <select
                        value={selectedBusinessId}
                        onChange={(e) => setSelectedBusinessId(e.target.value)}
                        className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                      >
                        {businesses.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.business_name} ({b.city || 'İzmir'})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-black/[0.08] dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setIsActivateModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-medium bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-zinc-300 hover:bg-[#e8e8ed] dark:hover:text-[#fafafa] cursor-pointer"
                  >
                    İptal
                  </button>
                  <button
                    type="submit"
                    disabled={
                      activateSubmitting || unassignedProducts.length === 0
                    }
                    className="inline-flex items-center gap-2 bg-[#10b981] hover:bg-[#059669] disabled:opacity-50 text-white dark:text-zinc-950 font-semibold px-5 py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    {activateSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Aktive Ediliyor...</span>
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4" />
                        <span>Kaydet ve Aktive Et</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL 3: Edit Product / Business Link ("Linki Düzenle") */}
      {isEditModalOpen && editingProduct && (
        <div className="fixed inset-0 z-50 bg-black/45 dark:bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-black/[0.08] dark:border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-[#10b981]" />
                <h2 className="text-base font-bold text-[#1d1d1f] dark:text-[#fafafa]">
                  Düzenle — {editingProduct.display_code}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
              {editError && (
                <div className="flex items-start gap-2 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 p-3 rounded-xl text-xs">
                  <ShieldBan className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
                  <span>{editError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                  İşletme Adı
                </label>
                <input
                  type="text"
                  required
                  value={editBusinessName}
                  onChange={(e) => setEditBusinessName(e.target.value)}
                  className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                  Hedef Google Yorum Linki
                </label>
                <input
                  type="text"
                  required
                  value={editGoogleUrl}
                  onChange={(e) => setEditGoogleUrl(e.target.value)}
                  className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa] font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                    Şehir
                  </label>
                  <input
                    type="text"
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                    NFC Tipi
                  </label>
                  <select
                    value={editNfcType}
                    onChange={(e) => setEditNfcType(e.target.value as NfcType)}
                    className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                  >
                    <option value="standard">Standart</option>
                    <option value="anti_metal">Anti-Metal</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                  Notlar
                </label>
                <input
                  type="text"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-medium bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-zinc-300 hover:bg-[#e8e8ed] dark:hover:text-[#fafafa] cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={editSubmitting}
                  className="inline-flex items-center gap-2 bg-[#10b981] hover:bg-[#059669] disabled:opacity-50 text-white dark:text-zinc-950 font-semibold px-5 py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
                >
                  {editSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Kaydediliyor...</span>
                    </>
                  ) : (
                    <span>Değişiklikleri Kaydet</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: Live QR Test ("Canlı QR Testi") */}
      {testingProduct && (
        <div className="fixed inset-0 z-50 bg-black/45 dark:bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-black/[0.08] dark:border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-[#10b981] flex items-center justify-center">
                  <QrCode className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#1d1d1f] dark:text-[#fafafa]">
                    Canlı QR Testi — {testingProduct.display_code}
                  </h2>
                  <p className="text-[11px] text-[#6e6e73] dark:text-zinc-400">
                    Telefon kamerasıyla okutun veya tarayıcıda test edin
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTestingProduct(null)}
                className="text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Toggle: Production vs Local Test */}
              <div className="grid grid-cols-2 gap-1.5 bg-[#f5f5f7] dark:bg-[#09090b] p-1 rounded-xl border border-black/[0.08] dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setTestUrlMode('production')}
                  className={`py-2 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    testUrlMode === 'production'
                      ? 'bg-[#10b981] text-white dark:text-zinc-950 font-semibold'
                      : 'text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa]'
                  }`}
                >
                  Production (`nfcpatch.link`)
                </button>
                <button
                  type="button"
                  onClick={() => setTestUrlMode('local')}
                  className={`py-2 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    testUrlMode === 'local'
                      ? 'bg-[#10b981] text-white dark:text-zinc-950 font-semibold'
                      : 'text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa]'
                  }`}
                >
                  Local Test (`localhost`)
                </button>
              </div>

              {/* Scannable QR Code Display */}
              <div className="flex flex-col items-center justify-center bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl p-5 space-y-3">
                {testQrDataUrl ? (
                  <div className="bg-white p-3 rounded-xl shadow-md border border-black/[0.05]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={testQrDataUrl}
                      alt={testingProduct.display_code}
                      className="w-52 h-52 object-contain"
                    />
                  </div>
                ) : (
                  <div className="w-52 h-52 flex items-center justify-center text-[#6e6e73] dark:text-zinc-500">
                    <Loader2 className="w-6 h-6 animate-spin text-[#10b981]" />
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-sm text-[#1d1d1f] dark:text-[#fafafa]">
                    {testingProduct.display_code}
                  </span>
                  {renderStatusBadge(testingProduct.status)}
                </div>
              </div>

              {/* Encoded URL Box */}
              <div className="bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-xl p-3 space-y-1">
                <div className="text-[11px] text-[#6e6e73] dark:text-zinc-400 flex items-center justify-between">
                  <span>QR İçindeki Yönlendirme Adresi:</span>
                  <span className="font-mono text-[#10b981] font-medium">
                    {testUrlMode === 'production' ? 'Canlı' : 'Yerel'}
                  </span>
                </div>
                <div className="font-mono text-xs text-[#1d1d1f] dark:text-zinc-200 break-all select-all">
                  {currentTestUrl}
                </div>
              </div>

              {/* Action Buttons: Linki Kopyala & Aç */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleCopyTestUrl}
                  className="inline-flex items-center justify-center gap-2 bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 font-medium py-2.5 px-4 rounded-xl text-xs transition-colors cursor-pointer"
                >
                  {copiedTestUrl ? (
                    <>
                      <Check className="w-4 h-4 text-[#10b981]" />
                      <span className="text-[#10b981]">Kopyalandı!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-[#6e6e73] dark:text-zinc-400" />
                      <span>Linki Kopyala</span>
                    </>
                  )}
                </button>

                <a
                  href={currentTestUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold py-2.5 px-4 rounded-xl text-xs transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Aç</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-3xl bg-white/95 dark:bg-[#18181b]/95 backdrop-blur-xl border border-black/[0.1] dark:border-zinc-700 rounded-2xl px-4 py-3 shadow-2xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="px-2.5 py-1 rounded-full bg-[#10b981] text-white dark:text-zinc-950 text-xs font-bold font-mono">
              {selectedIds.size}
            </span>
            <span className="text-xs sm:text-sm font-semibold text-[#1d1d1f] dark:text-[#fafafa]">
              Kart Seçili
            </span>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="text-xs text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] underline cursor-pointer"
            >
              Temizle
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openBulkAssignModal}
              className="inline-flex items-center gap-1.5 bg-[#10b981] hover:bg-[#059669] text-white dark:text-zinc-950 font-semibold px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Toplu İşletmeye Ata</span>
            </button>

            <button
              type="button"
              disabled={bulkStatusSubmitting}
              onClick={() => handleBulkToggleStatus('disabled')}
              className="inline-flex items-center gap-1.5 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/25 font-medium px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer"
            >
              <Power className="w-3.5 h-3.5" />
              <span>Toplu Pasife Al</span>
            </button>

            <button
              type="button"
              disabled={bulkStatusSubmitting}
              onClick={() => handleBulkToggleStatus('active')}
              className="inline-flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/25 font-medium px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Aktifleştir</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPrintSelectedOnly(true)
                setIsPrintModalOpen(true)
              }}
              className="inline-flex items-center gap-1.5 bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 font-medium px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#10b981]" />
              <span>Seçilenleri Matbaa PDF İndir</span>
            </button>
          </div>
        </div>
      )}

      {/* MODAL 6: Bulk Assign to Business ("Toplu İşletmeye Ata") */}
      {isBulkAssignOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 dark:bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-black/[0.08] dark:border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#10b981]" />
                <h2 className="text-base font-bold text-[#1d1d1f] dark:text-[#fafafa]">
                  Toplu İşletmeye Ata ({selectedIds.size} Kart)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsBulkAssignOpen(false)}
                className="text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleBulkAssignSubmit} className="p-6 space-y-4">
              {bulkAssignError && (
                <div className="flex items-start gap-2 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 p-3 rounded-xl text-xs">
                  <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
                  <span>{bulkAssignError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 bg-[#f5f5f7] dark:bg-[#09090b] p-1 rounded-xl border border-black/[0.08] dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setBulkAssignMode('existing')}
                  className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    bulkAssignMode === 'existing'
                      ? 'bg-white dark:bg-[#18181b] text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800'
                      : 'text-[#6e6e73] dark:text-zinc-400'
                  }`}
                >
                  Mevcut İşletme ({businesses.length})
                </button>
                <button
                  type="button"
                  onClick={() => setBulkAssignMode('new')}
                  className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    bulkAssignMode === 'new'
                      ? 'bg-white dark:bg-[#18181b] text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800'
                      : 'text-[#6e6e73] dark:text-zinc-400'
                  }`}
                >
                  + Yeni İşletme
                </button>
              </div>

              {bulkAssignMode === 'existing' ? (
                <div>
                  <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                    İşletme Seçin
                  </label>
                  <select
                    value={bulkAssignBusinessId}
                    onChange={(e) => setBulkAssignBusinessId(e.target.value)}
                    className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                  >
                    {businesses.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.business_name} ({b.city || 'İzmir'})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                      İşletme Adı *
                    </label>
                    <input
                      type="text"
                      required
                      value={bulkAssignNewName}
                      onChange={(e) => setBulkAssignNewName(e.target.value)}
                      placeholder="Örn: Bostanlı Kahve"
                      className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                      Google Yorum Linki *
                    </label>
                    <input
                      type="text"
                      required
                      value={bulkAssignNewUrl}
                      onChange={(e) => setBulkAssignNewUrl(e.target.value)}
                      placeholder="https://g.page/r/.../review"
                      className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                      Şehir
                    </label>
                    <input
                      type="text"
                      value={bulkAssignNewCity}
                      onChange={(e) => setBulkAssignNewCity(e.target.value)}
                      className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsBulkAssignOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-medium bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-zinc-300 cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={bulkAssignSubmitting}
                  className="inline-flex items-center gap-2 bg-[#10b981] hover:bg-[#059669] disabled:opacity-50 text-white dark:text-zinc-950 font-semibold px-5 py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
                >
                  {bulkAssignSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Atanıyor...</span>
                    </>
                  ) : (
                    <span>{selectedIds.size} Kartı Ata &amp; Aktifleştir</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 7: Business Bulk Link Update ("Tüm Kartların Linkini Güncelle") */}
      {editingBusiness && (
        <div className="fixed inset-0 z-50 bg-black/45 dark:bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-black/[0.08] dark:border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#10b981]" />
                <h2 className="text-base font-bold text-[#1d1d1f] dark:text-[#fafafa]">
                  Tüm Kartların Linkini Güncelle
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingBusiness(null)}
                className="text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBusinessEdit} className="p-6 space-y-4">
              {bizEditError && (
                <div className="flex items-start gap-2 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 p-3 rounded-xl text-xs">
                  <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
                  <span>{bizEditError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                  İşletme Adı
                </label>
                <input
                  type="text"
                  required
                  value={bizEditName}
                  onChange={(e) => setBizEditName(e.target.value)}
                  className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                  Yeni Hedef Google Yorum Linki
                </label>
                <input
                  type="text"
                  required
                  value={bizEditUrl}
                  onChange={(e) => setBizEditUrl(e.target.value)}
                  className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#1d1d1f] dark:text-[#fafafa] font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1d1d1f] dark:text-zinc-300 mb-1">
                  Şehir
                </label>
                <input
                  type="text"
                  value={bizEditCity}
                  onChange={(e) => setBizEditCity(e.target.value)}
                  className="w-full bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 focus:border-[#10b981] focus:outline-none rounded-xl px-3.5 py-2 text-sm text-[#1d1d1f] dark:text-[#fafafa]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingBusiness(null)}
                  className="px-4 py-2.5 rounded-xl text-xs font-medium bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-zinc-300 cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={bizEditSubmitting}
                  className="inline-flex items-center gap-2 bg-[#10b981] hover:bg-[#059669] disabled:opacity-50 text-white dark:text-zinc-950 font-semibold px-5 py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
                >
                  {bizEditSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Güncelleniyor...</span>
                    </>
                  ) : (
                    <span>Tüm Kartları Güncelle</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-4 z-50 bg-[#1d1d1f] dark:bg-zinc-900 text-white border border-black/10 dark:border-zinc-700 px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 text-xs font-medium">
          <CheckCircle2 className="w-4 h-4 text-[#10b981] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* MODAL 5: Print-Ready PDF & CSV Exporter ("Matbaa Baskı Çıktısı") */}
      <PrintExportModal
        isOpen={isPrintModalOpen}
        onClose={() => {
          setIsPrintModalOpen(false)
          setPrintSelectedOnly(false)
        }}
        products={products}
        selectedProductIds={printSelectedOnly ? Array.from(selectedIds) : []}
      />
    </div>
  )
}
