'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import { PDFDocument, PDFImage, rgb, StandardFonts } from 'pdf-lib'
import QRCode from 'qrcode'
import { ALL_CARD_TYPES, CardType, Product } from '@/types/database'
import {
  CARD_TYPE_META,
  getSafeCardType,
  getTemplateForCardType,
} from '@/utils/cards'
import { CardTypeBadge } from './shared'
import {
  X,
  Printer,
  FileDown,
  FileSpreadsheet,
  Sliders,
  RotateCcw,
  Loader2,
  CheckCircle2,
  AlertCircle,
  LayoutGrid,
  Square,
  StopCircle,
} from 'lucide-react'

interface PrintExportModalProps {
  isOpen: boolean
  onClose: () => void
  products: Product[]
  selectedProductIds?: string[]
  standalone?: boolean
  loadingProducts?: boolean
}

const MM_TO_PT = 72 / 25.4
const TRIM_MM = 96
const BLEED_MM = 2
const SINGLE_PAGE_MM = TRIM_MM + BLEED_MM * 2 // 100mm x 100mm
const A3_WIDTH_MM = 297
const A3_HEIGHT_MM = 420
const CANVAS_PX = 640
const MICRO_BATCH_SIZE = 10

// Pre-calibrated defaults matching all 5 templates in public/template/ (relative to 96x96mm trim)
const DEFAULT_CALIBRATION = {
  xOffsetMm: 36.6,
  yOffsetMm: 38.0,
  qrBoxSizeMm: 22.8,
}

type LayoutMode = 'single' | 'a3'
type ScopeMode = 'all' | 'selected' | 'range'

function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => {
    if (
      typeof window !== 'undefined' &&
      typeof window.requestAnimationFrame === 'function'
    ) {
      window.requestAnimationFrame(() => setTimeout(resolve, 0))
    } else {
      setTimeout(resolve, 0)
    }
  })
}

async function renderQrPngBytes(
  canvas: HTMLCanvasElement,
  url: string,
  sizePx = 1200
): Promise<Uint8Array> {
  await QRCode.toCanvas(canvas, url, {
    errorCorrectionLevel: 'H',
    margin: 1,
    width: sizePx,
    color: {
      dark: '#000000',
      light: '#ffffff',
    },
  })

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png')
  )

  if (blob) {
    const buffer = await blob.arrayBuffer()
    return new Uint8Array(buffer)
  }

  const dataUrl = canvas.toDataURL('image/png')
  const base64 = dataUrl.split(',')[1]
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
}

async function convertBlobToPngBytes(blob: Blob): Promise<Uint8Array> {
  const objectUrl = URL.createObjectURL(blob)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.crossOrigin = 'anonymous'
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Görsel dönüştürülemedi.'))
      el.src = objectUrl
    })

    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth || 1200
    canvas.height = img.naturalHeight || 1200
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D bağlamı oluşturulamadı.')
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png')
    )
    canvas.width = 0
    canvas.height = 0

    if (pngBlob) {
      return new Uint8Array(await pngBlob.arrayBuffer())
    }
    throw new Error('PNG dönüşümü başarısız oldu.')
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

async function embedTemplateForCardType(
  pdfDoc: PDFDocument,
  cardType: CardType,
  cache: Map<string, PDFImage>
): Promise<PDFImage> {
  const { primary, fallback } = getTemplateForCardType(cardType)
  if (cache.has(primary)) {
    return cache.get(primary)!
  }

  let res = await fetch(primary)
  let usedPath = primary
  if (!res.ok) {
    res = await fetch(fallback)
    usedPath = fallback
    if (!res.ok) {
      throw new Error(`Kart şablonu (${primary}) yüklenemedi.`)
    }
  }

  if (cache.has(usedPath)) {
    const cached = cache.get(usedPath)!
    cache.set(primary, cached)
    return cached
  }

  const blob = await res.blob()
  const bytes = await blob.arrayBuffer()
  const header = new Uint8Array(bytes.slice(0, 4))

  const isPng =
    header[0] === 0x89 &&
    header[1] === 0x50 &&
    header[2] === 0x4e &&
    header[3] === 0x47
  const isJpg = header[0] === 0xff && header[1] === 0xd8

  let embedded: PDFImage
  if (isPng) {
    embedded = await pdfDoc.embedPng(bytes)
  } else if (isJpg) {
    embedded = await pdfDoc.embedJpg(bytes)
  } else {
    // Convert WebP or other browser-supported formats cleanly to PNG for pdf-lib
    const pngBytes = await convertBlobToPngBytes(blob)
    embedded = await pdfDoc.embedPng(pngBytes)
  }

  cache.set(usedPath, embedded)
  cache.set(primary, embedded)
  return embedded
}

function drawCropMarks(
  page: ReturnType<PDFDocument['addPage']>,
  trimLeftPt: number,
  trimBottomPt: number,
  trimWidthPt: number,
  trimHeightPt: number,
  markLenPt: number,
  offsetPt: number
) {
  const trimRightPt = trimLeftPt + trimWidthPt
  const trimTopPt = trimBottomPt + trimHeightPt
  const color = rgb(0.1, 0.1, 0.1)
  const thickness = 0.25

  // Bottom-left
  page.drawLine({
    start: { x: trimLeftPt - offsetPt - markLenPt, y: trimBottomPt },
    end: { x: trimLeftPt - offsetPt, y: trimBottomPt },
    thickness,
    color,
  })
  page.drawLine({
    start: { x: trimLeftPt, y: trimBottomPt - offsetPt - markLenPt },
    end: { x: trimLeftPt, y: trimBottomPt - offsetPt },
    thickness,
    color,
  })

  // Bottom-right
  page.drawLine({
    start: { x: trimRightPt + offsetPt, y: trimBottomPt },
    end: { x: trimRightPt + offsetPt + markLenPt, y: trimBottomPt },
    thickness,
    color,
  })
  page.drawLine({
    start: { x: trimRightPt, y: trimBottomPt - offsetPt - markLenPt },
    end: { x: trimRightPt, y: trimBottomPt - offsetPt },
    thickness,
    color,
  })

  // Top-left
  page.drawLine({
    start: { x: trimLeftPt - offsetPt - markLenPt, y: trimTopPt },
    end: { x: trimLeftPt - offsetPt, y: trimTopPt },
    thickness,
    color,
  })
  page.drawLine({
    start: { x: trimLeftPt, y: trimTopPt + offsetPt },
    end: { x: trimLeftPt, y: trimTopPt + offsetPt + markLenPt },
    thickness,
    color,
  })

  // Top-right
  page.drawLine({
    start: { x: trimRightPt + offsetPt, y: trimTopPt },
    end: { x: trimRightPt + offsetPt + markLenPt, y: trimTopPt },
    thickness,
    color,
  })
  page.drawLine({
    start: { x: trimRightPt, y: trimTopPt + offsetPt },
    end: { x: trimRightPt, y: trimTopPt + offsetPt + markLenPt },
    thickness,
    color,
  })
}

export default function PrintExportModal({
  isOpen,
  onClose,
  products,
  selectedProductIds = [],
  standalone = false,
  loadingProducts = false,
}: PrintExportModalProps) {
  const sortedProducts = useMemo(() => {
    return [...products].sort((a, b) =>
      a.product_code.localeCompare(b.product_code, undefined, { numeric: true })
    )
  }, [products])

  const selectedSet = useMemo(
    () => new Set(selectedProductIds),
    [selectedProductIds]
  )

  const [layoutMode, setLayoutMode] = useState<LayoutMode>('single')
  const [scopeMode, setScopeMode] = useState<ScopeMode>(
    selectedProductIds.length > 0 ? 'selected' : 'range'
  )
  const [startCode, setStartCode] = useState<string>('0001')
  const [endCode, setEndCode] = useState<string>('0100')
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'unassigned' | 'active' | 'disabled'
  >('all')
  const [cardTypeFilter, setCardTypeFilter] = useState<'all' | CardType>('all')
  const [nfcTypeFilter, setNfcTypeFilter] = useState<
    'all' | 'standard' | 'anti_metal'
  >('all')

  const [xOffsetMm, setXOffsetMm] = useState<number>(
    DEFAULT_CALIBRATION.xOffsetMm
  )
  const [yOffsetMm, setYOffsetMm] = useState<number>(
    DEFAULT_CALIBRATION.yOffsetMm
  )
  const [qrBoxSizeMm, setQrBoxSizeMm] = useState<number>(
    DEFAULT_CALIBRATION.qrBoxSizeMm
  )
  const [previewIndex, setPreviewIndex] = useState<number>(0)

  const [generatingPdf, setGeneratingPdf] = useState(false)
  const [pdfProgress, setPdfProgress] = useState<string | null>(null)
  const [pdfProgressPct, setPdfProgressPct] = useState<number>(0)
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const templateCacheRef = useRef<Map<string, HTMLImageElement>>(new Map())
  const cancelExportRef = useRef<boolean>(false)
  const [previewTemplateImg, setPreviewTemplateImg] =
    useState<HTMLImageElement | null>(null)

  useEffect(() => {
    if (isOpen) {
      setFeedback(null)
      setPdfProgress(null)
      setPdfProgressPct(0)
      cancelExportRef.current = false
      if (selectedProductIds.length > 0) {
        setScopeMode('selected')
      } else if (scopeMode === 'selected') {
        setScopeMode('range')
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, selectedProductIds.length])

  useEffect(() => {
    if (sortedProducts.length > 0) {
      setStartCode(sortedProducts[0].product_code)
      setEndCode(sortedProducts[sortedProducts.length - 1].product_code)
    }
  }, [sortedProducts])

  const filteredProducts = useMemo(() => {
    if (scopeMode === 'selected') {
      return sortedProducts.filter((p) => selectedSet.has(p.id))
    }

    const startNum = parseInt(startCode.replace(/\D/g, ''), 10)
    const endNum = parseInt(endCode.replace(/\D/g, ''), 10)

    return sortedProducts.filter((p) => {
      if (scopeMode === 'range') {
        const codeNum = parseInt(p.product_code.replace(/\D/g, ''), 10)
        if (!isNaN(startNum) && !isNaN(codeNum) && codeNum < startNum) {
          return false
        }
        if (!isNaN(endNum) && !isNaN(codeNum) && codeNum > endNum) {
          return false
        }
      }
      if (statusFilter !== 'all' && p.status !== statusFilter) {
        return false
      }
      if (cardTypeFilter !== 'all' && getSafeCardType(p.card_type) !== cardTypeFilter) {
        return false
      }
      if (nfcTypeFilter !== 'all' && p.nfc_type !== nfcTypeFilter) {
        return false
      }
      return true
    })
  }, [
    sortedProducts,
    scopeMode,
    selectedSet,
    startCode,
    endCode,
    statusFilter,
    cardTypeFilter,
    nfcTypeFilter,
  ])

  useEffect(() => {
    setPreviewIndex(0)
  }, [filteredProducts.length])

  const previewProduct = filteredProducts[previewIndex] || {
    product_code: startCode || '0001',
    display_code: `QR-${startCode || '0001'}`,
    card_type: (cardTypeFilter === 'all' ? 'google_review' : cardTypeFilter) as CardType,
  }

  const previewCardType = getSafeCardType(previewProduct.card_type)

  // Load matching template artwork for live preview
  useEffect(() => {
    if (!isOpen && !standalone) return

    let cancelled = false
    const { primary, fallback } = getTemplateForCardType(previewCardType)

    const cached = templateCacheRef.current.get(primary)
    if (cached) {
      setPreviewTemplateImg(cached)
      return
    }

    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      templateCacheRef.current.set(primary, img)
      if (!cancelled) setPreviewTemplateImg(img)
    }
    img.onerror = () => {
      if (primary === fallback) return
      const fbImg = new Image()
      fbImg.crossOrigin = 'anonymous'
      fbImg.onload = () => {
        templateCacheRef.current.set(primary, fbImg)
        if (!cancelled) setPreviewTemplateImg(fbImg)
      }
      fbImg.src = fallback
    }
    img.src = primary

    return () => {
      cancelled = true
    }
  }, [isOpen, standalone, previewCardType])

  // Draw live preview on HTML5 Canvas showing 100x100mm bleed + 96x96mm trim + safe zone
  useEffect(() => {
    if ((!isOpen && !standalone) || !previewTemplateImg) return
    const canvas = canvasRef.current
    if (!canvas) return

    let cancelled = false

    async function renderPreview() {
      const ctx = canvas!.getContext('2d')
      if (!ctx) return

      const pxPerMm = CANVAS_PX / SINGLE_PAGE_MM
      ctx.clearRect(0, 0, CANVAS_PX, CANVAS_PX)

      // 1. Draw matched card template edge-to-edge across 100x100mm bleed box
      ctx.drawImage(previewTemplateImg!, 0, 0, CANVAS_PX, CANVAS_PX)

      // 2. White cover rectangle over placeholder QR area (inside 96x96mm trim)
      const boxX = (BLEED_MM + xOffsetMm) * pxPerMm
      const boxY = (BLEED_MM + yOffsetMm) * pxPerMm
      const boxSize = qrBoxSizeMm * pxPerMm

      ctx.fillStyle = '#ffffff'
      ctx.fillRect(boxX, boxY, boxSize, boxSize)

      // 3. High-res QR code centered inside white box
      const redirectUrl = `https://nfcpatch.link/r/${previewProduct.product_code}?s=qr`

      try {
        const qrDataUrl = await QRCode.toDataURL(redirectUrl, {
          errorCorrectionLevel: 'H',
          margin: 1,
          width: 600,
          color: {
            dark: '#000000',
            light: '#ffffff',
          },
        })

        if (cancelled) return

        const qrImg = new Image()
        qrImg.onload = () => {
          if (cancelled) return
          ctx.drawImage(qrImg, boxX, boxY, boxSize, boxSize)

          // QR alignment guide
          ctx.strokeStyle = 'rgba(16, 185, 129, 0.65)'
          ctx.lineWidth = 1.5
          ctx.setLineDash([4, 4])
          ctx.strokeRect(boxX, boxY, boxSize, boxSize)
          ctx.setLineDash([])

          // 96x96mm trim line guide (2mm inset from 100x100mm page)
          const trimInsetPx = BLEED_MM * pxPerMm
          const trimSizePx = TRIM_MM * pxPerMm
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)'
          ctx.lineWidth = 1
          ctx.setLineDash([6, 4])
          ctx.strokeRect(trimInsetPx, trimInsetPx, trimSizePx, trimSizePx)
          ctx.setLineDash([])

          // 4. Safe-zone serial number (>= 4mm inside trim)
          const serialX = (BLEED_MM + TRIM_MM - 15) * pxPerMm
          const serialY = (BLEED_MM + TRIM_MM - 5.5) * pxPerMm
          const fontSizePx = Math.max(
            10,
            Math.round(
              6 * MM_TO_PT * (CANVAS_PX / (SINGLE_PAGE_MM * MM_TO_PT))
            )
          )

          ctx.font = `${fontSizePx}px Helvetica, Arial, sans-serif`
          ctx.fillStyle = '#27272a'
          ctx.fillText(previewProduct.display_code, serialX, serialY)
        }
        qrImg.src = qrDataUrl
      } catch {
        // ignore preview QR error
      }
    }

    renderPreview()

    return () => {
      cancelled = true
    }
  }, [
    isOpen,
    standalone,
    previewTemplateImg,
    xOffsetMm,
    yOffsetMm,
    qrBoxSizeMm,
    previewProduct.product_code,
    previewProduct.display_code,
  ])

  function handleResetCalibration() {
    setXOffsetMm(DEFAULT_CALIBRATION.xOffsetMm)
    setYOffsetMm(DEFAULT_CALIBRATION.yOffsetMm)
    setQrBoxSizeMm(DEFAULT_CALIBRATION.qrBoxSizeMm)
  }

  function handlePreset32mm() {
    setXOffsetMm(32.0)
    setYOffsetMm(34.0)
    setQrBoxSizeMm(32.0)
  }

  function getFileRangeSuffix(): string {
    if (filteredProducts.length > 0) {
      const first = filteredProducts[0].product_code
      const last = filteredProducts[filteredProducts.length - 1].product_code
      return `${first}-${last}`
    }
    return `${startCode || '0001'}-${endCode || '0100'}`
  }

  function handleCancelExport() {
    cancelExportRef.current = true
    setPdfProgress('İşlem iptal ediliyor...')
  }

  async function handleExportPdf() {
    if (filteredProducts.length === 0) {
      setFeedback({
        type: 'error',
        message: 'Seçilen aralıkta dışa aktarılacak ürün bulunamadı.',
      })
      return
    }

    cancelExportRef.current = false
    setGeneratingPdf(true)
    setFeedback(null)
    setPdfProgressPct(0)
    setPdfProgress('Kart şablonları hazırlanıyor...')

    const offscreenCanvas = document.createElement('canvas')

    try {
      const pdfDoc = await PDFDocument.create()
      const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica)

      // Pre-embed only the distinct templates needed for this batch
      const uniqueTypes = Array.from(
        new Set(filteredProducts.map((p) => getSafeCardType(p.card_type)))
      )
      const embeddedTemplates = new Map<string, PDFImage>()
      for (const ct of uniqueTypes) {
        setPdfProgress(`${CARD_TYPE_META[ct].label} şablonu yükleniyor...`)
        await embedTemplateForCardType(pdfDoc, ct, embeddedTemplates)
      }

      const siteUrl = (
        process.env.NEXT_PUBLIC_SITE_URL || 'https://nfcpatch.link'
      ).replace(/\/$/, '')
      const trimSizePt = TRIM_MM * MM_TO_PT
      const bleedPt = BLEED_MM * MM_TO_PT
      const boxWidthPt = qrBoxSizeMm * MM_TO_PT
      const boxHeightPt = qrBoxSizeMm * MM_TO_PT
      const totalCards = filteredProducts.length

      const qrPixelSize = totalCards > 250 ? 900 : 1200
      let processedCards = 0

      if (layoutMode === 'single') {
        const pageSizePt = SINGLE_PAGE_MM * MM_TO_PT
        const boxXPt = (BLEED_MM + xOffsetMm) * MM_TO_PT
        const boxYPt =
          pageSizePt - (BLEED_MM + yOffsetMm + qrBoxSizeMm) * MM_TO_PT

        for (
          let batchStart = 0;
          batchStart < totalCards;
          batchStart += MICRO_BATCH_SIZE
        ) {
          if (cancelExportRef.current) {
            throw new Error('PDF oluşturma kullanıcı tarafından iptal edildi.')
          }

          const batchEnd = Math.min(batchStart + MICRO_BATCH_SIZE, totalCards)

          for (let i = batchStart; i < batchEnd; i++) {
            if (cancelExportRef.current) {
              throw new Error('PDF oluşturma kullanıcı tarafından iptal edildi.')
            }

            const prod = filteredProducts[i]
            const prodCardType = getSafeCardType(prod.card_type)
            const tplImage = await embedTemplateForCardType(
              pdfDoc,
              prodCardType,
              embeddedTemplates
            )

            const page = pdfDoc.addPage([pageSizePt, pageSizePt])

            page.drawImage(tplImage, {
              x: 0,
              y: 0,
              width: pageSizePt,
              height: pageSizePt,
            })

            page.drawRectangle({
              x: boxXPt,
              y: boxYPt,
              width: boxWidthPt,
              height: boxHeightPt,
              color: rgb(1, 1, 1),
            })

            const targetUrl = `${siteUrl}/r/${prod.product_code}?s=qr`
            const qrBytes = await renderQrPngBytes(
              offscreenCanvas,
              targetUrl,
              qrPixelSize
            )
            const embeddedQr = await pdfDoc.embedPng(qrBytes)

            page.drawImage(embeddedQr, {
              x: boxXPt,
              y: boxYPt,
              width: boxWidthPt,
              height: boxHeightPt,
            })

            page.drawText(prod.display_code, {
              x: (BLEED_MM + TRIM_MM - 15) * MM_TO_PT,
              y: (BLEED_MM + 5) * MM_TO_PT,
              size: 6,
              font: helveticaFont,
              color: rgb(0.15, 0.15, 0.16),
            })

            drawCropMarks(
              page,
              bleedPt,
              bleedPt,
              trimSizePt,
              trimSizePt,
              1.6 * MM_TO_PT,
              0.3 * MM_TO_PT
            )

            processedCards += 1
          }

          const pct = Math.min(
            95,
            Math.round((processedCards / totalCards) * 95)
          )
          setPdfProgressPct(pct)
          setPdfProgress(
            `Tekli PDF hazırlanıyor: ${processedCards} / ${totalCards} kart (%${pct})`
          )
          await yieldToMainThread()
        }
      } else {
        // A3 Imposition Sheet: 297mm x 420mm, 3 columns x 4 rows = 12 cards/page
        const pageW = A3_WIDTH_MM * MM_TO_PT
        const pageH = A3_HEIGHT_MM * MM_TO_PT
        const cols = 3
        const rows = 4
        const perPage = cols * rows
        const gapXMm = 2
        const gapYMm = 4
        const marginXMm =
          (A3_WIDTH_MM - (cols * TRIM_MM + (cols - 1) * gapXMm)) / 2
        const marginYMm =
          (A3_HEIGHT_MM - (rows * TRIM_MM + (rows - 1) * gapYMm)) / 2
        const cellBleedMm = 1
        const cellBleedPt = cellBleedMm * MM_TO_PT

        const totalPages = Math.ceil(totalCards / perPage)

        for (let pIdx = 0; pIdx < totalPages; pIdx++) {
          if (cancelExportRef.current) {
            throw new Error('PDF oluşturma kullanıcı tarafından iptal edildi.')
          }

          const page = pdfDoc.addPage([pageW, pageH])
          const chunk = filteredProducts.slice(
            pIdx * perPage,
            (pIdx + 1) * perPage
          )

          page.drawText(
            `NFCPATCH v2 A3 Matbaa Montaj (297x420mm • 96x96mm Kartlar) — Sayfa ${pIdx + 1}/${totalPages}`,
            {
              x: marginXMm * MM_TO_PT,
              y: pageH - 7 * MM_TO_PT,
              size: 7,
              font: helveticaFont,
              color: rgb(0.35, 0.35, 0.38),
            }
          )

          for (let slot = 0; slot < chunk.length; slot++) {
            if (cancelExportRef.current) {
              throw new Error('PDF oluşturma kullanıcı tarafından iptal edildi.')
            }

            const prod = chunk[slot]
            const prodCardType = getSafeCardType(prod.card_type)
            const tplImage = await embedTemplateForCardType(
              pdfDoc,
              prodCardType,
              embeddedTemplates
            )

            const col = slot % cols
            const row = Math.floor(slot / cols)

            const trimLeftMm = marginXMm + col * (TRIM_MM + gapXMm)
            const trimTopFromTopMm = marginYMm + row * (TRIM_MM + gapYMm)
            const trimBottomMm = A3_HEIGHT_MM - trimTopFromTopMm - TRIM_MM

            const trimLeftPt = trimLeftMm * MM_TO_PT
            const trimBottomPt = trimBottomMm * MM_TO_PT

            page.drawImage(tplImage, {
              x: trimLeftPt - cellBleedPt,
              y: trimBottomPt - cellBleedPt,
              width: trimSizePt + cellBleedPt * 2,
              height: trimSizePt + cellBleedPt * 2,
            })

            const boxXPt = (trimLeftMm + xOffsetMm) * MM_TO_PT
            const boxYPt =
              pageH - (trimTopFromTopMm + yOffsetMm + qrBoxSizeMm) * MM_TO_PT

            page.drawRectangle({
              x: boxXPt,
              y: boxYPt,
              width: boxWidthPt,
              height: boxHeightPt,
              color: rgb(1, 1, 1),
            })

            const targetUrl = `${siteUrl}/r/${prod.product_code}?s=qr`
            const qrBytes = await renderQrPngBytes(
              offscreenCanvas,
              targetUrl,
              qrPixelSize
            )
            const embeddedQr = await pdfDoc.embedPng(qrBytes)

            page.drawImage(embeddedQr, {
              x: boxXPt,
              y: boxYPt,
              width: boxWidthPt,
              height: boxHeightPt,
            })

            page.drawText(prod.display_code, {
              x: (trimLeftMm + TRIM_MM - 15) * MM_TO_PT,
              y: (trimBottomMm + 5) * MM_TO_PT,
              size: 6,
              font: helveticaFont,
              color: rgb(0.15, 0.15, 0.16),
            })

            drawCropMarks(
              page,
              trimLeftPt,
              trimBottomPt,
              trimSizePt,
              trimSizePt,
              1.4 * MM_TO_PT,
              0.2 * MM_TO_PT
            )

            processedCards += 1

            if (
              processedCards % MICRO_BATCH_SIZE === 0 ||
              processedCards === totalCards
            ) {
              const pct = Math.min(
                95,
                Math.round((processedCards / totalCards) * 95)
              )
              setPdfProgressPct(pct)
              setPdfProgress(
                `A3 Montaj hazırlanıyor: ${processedCards} / ${totalCards} kart (%${pct})`
              )
              await yieldToMainThread()
            }
          }
        }
      }

      if (cancelExportRef.current) {
        throw new Error('PDF oluşturma kullanıcı tarafından iptal edildi.')
      }

      setPdfProgressPct(97)
      setPdfProgress('PDF dosyası sıkıştırılıp kaydediliyor (%97)...')
      await yieldToMainThread()

      const pdfBytes = await pdfDoc.save()
      setPdfProgressPct(100)
      setPdfProgress('İndirme başlatılıyor (%100)...')

      const blob = new Blob([pdfBytes.buffer as ArrayBuffer], {
        type: 'application/pdf',
      })
      const url = URL.createObjectURL(blob)

      const suffix = getFileRangeSuffix()
      const modeTag = layoutMode === 'a3' ? 'a3-montaj' : 'tekli-96mm'
      const filename = `nfcpatch-${modeTag}-${suffix}.pdf`

      const link = document.createElement('a')
      link.href = url
      link.download = filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      setTimeout(() => URL.revokeObjectURL(url), 1500)

      setFeedback({
        type: 'success',
        message: `${filteredProducts.length} kartlık çoklu şablon ${
          layoutMode === 'a3' ? 'A3 Matbaa Montaj' : 'Tekli Kesim Çizgili'
        } PDF (${filename}) başarıyla indirildi.`,
      })
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'PDF oluşturulurken hata oluştu.'
      setFeedback({
        type: 'error',
        message: msg,
      })
    } finally {
      offscreenCanvas.width = 0
      offscreenCanvas.height = 0
      setGeneratingPdf(false)
      setPdfProgress(null)
    }
  }

  function handleExportCsv() {
    if (filteredProducts.length === 0) {
      setFeedback({
        type: 'error',
        message: 'Seçilen aralıkta dışa aktarılacak ürün bulunamadı.',
      })
      return
    }

    const siteUrl = (
      process.env.NEXT_PUBLIC_SITE_URL || 'https://nfcpatch.link'
    ).replace(/\/$/, '')

    const header =
      'product_code,display_code,card_type,redirect_url,nfc_url,nfc_type,status'
    const rows = filteredProducts.map((p) => {
      const redirectUrl = `${siteUrl}/r/${p.product_code}?s=qr`
      const nfcUrl = `${siteUrl}/r/${p.product_code}?s=nfc`
      return `${p.product_code},${p.display_code},${getSafeCardType(p.card_type)},${redirectUrl},${nfcUrl},${p.nfc_type},${p.status}`
    })

    const csvContent = [header, ...rows].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)

    const suffix = getFileRangeSuffix()
    const filename = `nfcpatch-inventory-${suffix}.csv`

    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    setTimeout(() => URL.revokeObjectURL(url), 1000)

    setFeedback({
      type: 'success',
      message: `${filteredProducts.length} kayıtlık CSV envanter dosyası (${filename}) indirildi.`,
    })
  }

  if (!isOpen && !standalone) return null

  const content = (
    <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl w-full max-w-5xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
      {/* Header */}
      <div className="px-6 py-4 border-b border-black/[0.08] dark:border-zinc-800 flex items-center justify-between bg-[#f5f5f7]/80 dark:bg-zinc-900/50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-[#10b981] flex items-center justify-center">
            <Printer className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#1d1d1f] dark:text-[#fafafa]">
              Çoklu Şablon Matbaa Baskı Motoru (PDF &amp; CSV)
            </h2>
            <p className="text-xs text-[#6e6e73] dark:text-zinc-400">
              Kart türüne göre otomatik şablon eşleştirme • 96×96 mm trim + 2 mm bleed • 10&apos;lu akış
            </p>
          </div>
        </div>
        {!standalone && (
          <button
            type="button"
            disabled={generatingPdf}
            onClick={onClose}
            className="text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] p-1.5 rounded-lg hover:bg-black/[0.05] dark:hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {loadingProducts ? (
        <div className="p-16 flex flex-col items-center justify-center gap-3 text-[#6e6e73] dark:text-zinc-400">
          <Loader2 className="w-7 h-7 animate-spin text-[#10b981]" />
          <p className="text-xs font-medium">
            Baskı envanter listesi hazırlanıyor...
          </p>
        </div>
      ) : (
        <div className="p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Layout Mode, Range Selector & Calibration */}
          <div className="lg:col-span-6 space-y-4">
            {/* 1. PDF Layout Mode */}
            <div className="bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-xl p-4 space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1d1d1f] dark:text-zinc-300">
                1. Baskı Düzeni (Layout)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={generatingPdf}
                  onClick={() => setLayoutMode('single')}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    layoutMode === 'single'
                      ? 'bg-white dark:bg-[#18181b] border-[#10b981] ring-1 ring-[#10b981]/30'
                      : 'bg-white/60 dark:bg-[#18181b]/50 border-black/[0.08] dark:border-zinc-800 hover:border-black/20 dark:hover:border-zinc-700'
                  }`}
                >
                  <Square className="w-4 h-4 text-[#10b981] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-semibold text-[#1d1d1f] dark:text-[#fafafa]">
                      Tekli Kart PDF
                    </div>
                    <div className="text-[11px] text-[#6e6e73] dark:text-zinc-400">
                      96×96 mm + 2mm Taşma &amp; Kesim Çizgili (100×100 mm)
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={generatingPdf}
                  onClick={() => setLayoutMode('a3')}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    layoutMode === 'a3'
                      ? 'bg-white dark:bg-[#18181b] border-[#10b981] ring-1 ring-[#10b981]/30'
                      : 'bg-white/60 dark:bg-[#18181b]/50 border-black/[0.08] dark:border-zinc-800 hover:border-black/20 dark:hover:border-zinc-700'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4 text-[#10b981] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-semibold text-[#1d1d1f] dark:text-[#fafafa]">
                      A3 Matbaa Montaj PDF
                    </div>
                    <div className="text-[11px] text-[#6e6e73] dark:text-zinc-400">
                      297×420 mm • Sayfada 12 Kart (3×4 Dizilim)
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* 2. Product Range Selector */}
            <div className="bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-xl p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1d1d1f] dark:text-zinc-300">
                  2. Ürün Kapsamı ve Filtre
                </h3>
                <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-[#10b981] border border-emerald-200 dark:border-emerald-500/20">
                  {filteredProducts.length} Kart Seçili
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 bg-white dark:bg-[#18181b] p-1 rounded-xl border border-black/[0.08] dark:border-zinc-800">
                <button
                  type="button"
                  disabled={generatingPdf}
                  onClick={() => setScopeMode('all')}
                  className={`py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    scopeMode === 'all'
                      ? 'bg-[#10b981] text-white dark:text-zinc-950 font-semibold'
                      : 'text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa]'
                  }`}
                >
                  Tümü ({products.length})
                </button>
                <button
                  type="button"
                  disabled={generatingPdf || selectedProductIds.length === 0}
                  onClick={() => setScopeMode('selected')}
                  className={`py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 ${
                    scopeMode === 'selected'
                      ? 'bg-[#10b981] text-white dark:text-zinc-950 font-semibold'
                      : 'text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa]'
                  }`}
                >
                  Seçilenler ({selectedProductIds.length})
                </button>
                <button
                  type="button"
                  disabled={generatingPdf}
                  onClick={() => setScopeMode('range')}
                  className={`py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    scopeMode === 'range'
                      ? 'bg-[#10b981] text-white dark:text-zinc-950 font-semibold'
                      : 'text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa]'
                  }`}
                >
                  Kod Aralığı
                </button>
              </div>

              {scopeMode === 'range' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#6e6e73] dark:text-zinc-400 mb-1">
                      Başlangıç Kodu
                    </label>
                    <input
                      type="text"
                      disabled={generatingPdf}
                      value={startCode}
                      onChange={(e) => setStartCode(e.target.value)}
                      placeholder="0001"
                      className="w-full bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-lg px-3 py-2 text-sm text-[#1d1d1f] dark:text-[#fafafa] font-mono focus:border-[#10b981] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#6e6e73] dark:text-zinc-400 mb-1">
                      Bitiş Kodu
                    </label>
                    <input
                      type="text"
                      disabled={generatingPdf}
                      value={endCode}
                      onChange={(e) => setEndCode(e.target.value)}
                      placeholder="0100"
                      className="w-full bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-lg px-3 py-2 text-sm text-[#1d1d1f] dark:text-[#fafafa] font-mono focus:border-[#10b981] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {scopeMode !== 'selected' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-xs text-[#6e6e73] dark:text-zinc-400 mb-1">
                      Kart Türü
                    </label>
                    <select
                      disabled={generatingPdf}
                      value={cardTypeFilter}
                      onChange={(e) =>
                        setCardTypeFilter(e.target.value as 'all' | CardType)
                      }
                      className="w-full bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-lg px-2.5 py-2 text-xs text-[#1d1d1f] dark:text-[#fafafa] focus:border-[#10b981] focus:outline-none"
                    >
                      <option value="all">Tüm Türler</option>
                      {ALL_CARD_TYPES.map((ct) => (
                        <option key={ct} value={ct}>
                          {CARD_TYPE_META[ct].shortLabel}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#6e6e73] dark:text-zinc-400 mb-1">
                      Durum
                    </label>
                    <select
                      disabled={generatingPdf}
                      value={statusFilter}
                      onChange={(e) =>
                        setStatusFilter(
                          e.target.value as
                            | 'all'
                            | 'unassigned'
                            | 'active'
                            | 'disabled'
                        )
                      }
                      className="w-full bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-lg px-2.5 py-2 text-xs text-[#1d1d1f] dark:text-[#fafafa] focus:border-[#10b981] focus:outline-none"
                    >
                      <option value="all">Tümü</option>
                      <option value="unassigned">Boşta</option>
                      <option value="active">Aktif</option>
                      <option value="disabled">Pasif</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#6e6e73] dark:text-zinc-400 mb-1">
                      NFC Çip
                    </label>
                    <select
                      disabled={generatingPdf}
                      value={nfcTypeFilter}
                      onChange={(e) =>
                        setNfcTypeFilter(
                          e.target.value as 'all' | 'standard' | 'anti_metal'
                        )
                      }
                      className="w-full bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-lg px-2.5 py-2 text-xs text-[#1d1d1f] dark:text-[#fafafa] focus:border-[#10b981] focus:outline-none"
                    >
                      <option value="all">Tümü</option>
                      <option value="standard">Standart</option>
                      <option value="anti_metal">Anti-Metal</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* 3. Alignment Calibration Controls */}
            <div className="bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-xl p-4 space-y-3.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-[#10b981]" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1d1d1f] dark:text-zinc-300">
                    3. QR Kalibrasyonu (96×96 mm)
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={generatingPdf}
                    onClick={handleResetCalibration}
                    className="inline-flex items-center gap-1 text-[11px] bg-white dark:bg-[#18181b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-300 border border-black/[0.08] dark:border-zinc-800 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Tam Hiza (22.8mm)</span>
                  </button>
                  <button
                    type="button"
                    disabled={generatingPdf}
                    onClick={handlePreset32mm}
                    className="inline-flex items-center gap-1 text-[11px] bg-white dark:bg-[#18181b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-300 border border-black/[0.08] dark:border-zinc-800 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                  >
                    <span>32mm × 32mm</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#6e6e73] dark:text-zinc-400">
                      Yatay Konum — X Offset
                    </span>
                    <span className="font-mono text-[#10b981] font-medium">
                      {xOffsetMm.toFixed(1)} mm ({(xOffsetMm * MM_TO_PT).toFixed(1)} pt)
                    </span>
                  </div>
                  <input
                    type="range"
                    disabled={generatingPdf}
                    min={15}
                    max={55}
                    step={0.1}
                    value={xOffsetMm}
                    onChange={(e) => setXOffsetMm(parseFloat(e.target.value))}
                    className="w-full accent-[#10b981] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#6e6e73] dark:text-zinc-400">
                      Dikey Konum — Y Offset (Üstten)
                    </span>
                    <span className="font-mono text-[#10b981] font-medium">
                      {yOffsetMm.toFixed(1)} mm ({(yOffsetMm * MM_TO_PT).toFixed(1)} pt)
                    </span>
                  </div>
                  <input
                    type="range"
                    disabled={generatingPdf}
                    min={15}
                    max={55}
                    step={0.1}
                    value={yOffsetMm}
                    onChange={(e) => setYOffsetMm(parseFloat(e.target.value))}
                    className="w-full accent-[#10b981] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#6e6e73] dark:text-zinc-400">
                      QR &amp; Beyaz Kutu Boyutu
                    </span>
                    <span className="font-mono text-[#10b981] font-medium">
                      {qrBoxSizeMm.toFixed(1)} mm × {qrBoxSizeMm.toFixed(1)} mm
                    </span>
                  </div>
                  <input
                    type="range"
                    disabled={generatingPdf}
                    min={16}
                    max={45}
                    step={0.1}
                    value={qrBoxSizeMm}
                    onChange={(e) => setQrBoxSizeMm(parseFloat(e.target.value))}
                    className="w-full accent-[#10b981] cursor-pointer"
                  />
                </div>
              </div>

              <div className="text-[11px] text-[#6e6e73] dark:text-zinc-500 leading-relaxed bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-lg p-2.5">
                Her kart kendi <code className="font-mono">card_type</code> tasarımını otomatik eşleştirir. 0.25pt kesim çizgileri ve 6pt seri numarası ({previewProduct.display_code}) 4 mm iç güvenli alanda basılır.
              </div>
            </div>

            {/* Live Progress Bar (%0 - %100) */}
            {generatingPdf && (
              <div className="bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 rounded-xl p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#1d1d1f] dark:text-zinc-200 truncate">
                    {pdfProgress || 'PDF hazırlanıyor...'}
                  </span>
                  <span className="font-mono font-bold text-[#10b981] tabular-nums shrink-0">
                    %{pdfProgressPct}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-black/[0.08] dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-[#10b981] transition-all duration-200 rounded-full"
                    style={{ width: `${pdfProgressPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#6e6e73] dark:text-zinc-400">
                  <span>Her {MICRO_BATCH_SIZE} kartta bellek optimize ediliyor</span>
                  <button
                    type="button"
                    onClick={handleCancelExport}
                    className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 hover:underline font-medium cursor-pointer"
                  >
                    <StopCircle className="w-3.5 h-3.5" />
                    <span>İptal Et</span>
                  </button>
                </div>
              </div>
            )}

            {feedback && (
              <div
                className={`flex items-start gap-2.5 px-3.5 py-3 rounded-xl text-xs border ${
                  feedback.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-[#10b981] shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
                )}
                <span>{feedback.message}</span>
              </div>
            )}

            {/* Export Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                disabled={generatingPdf || filteredProducts.length === 0}
                onClick={handleExportPdf}
                className="flex items-center justify-center gap-2 bg-[#10b981] hover:bg-[#059669] disabled:opacity-50 text-white dark:text-zinc-950 font-semibold py-3 px-4 rounded-xl text-xs sm:text-sm transition-colors cursor-pointer"
              >
                {generatingPdf ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Üretiliyor (%{pdfProgressPct})</span>
                  </>
                ) : (
                  <>
                    <FileDown className="w-4 h-4" />
                    <span>
                      {layoutMode === 'a3' ? 'A3 Montaj PDF' : 'Tekli Matbaa PDF'} ({filteredProducts.length})
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={generatingPdf || filteredProducts.length === 0}
                onClick={handleExportCsv}
                className="flex items-center justify-center gap-2 bg-[#f5f5f7] dark:bg-[#09090b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 disabled:opacity-50 text-[#1d1d1f] dark:text-[#fafafa] border border-black/[0.08] dark:border-zinc-800 font-medium py-3 px-4 rounded-xl text-xs sm:text-sm transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#10b981]" />
                <span>Envanter CSV İndir</span>
              </button>
            </div>
          </div>

          {/* Right Column: Live HTML5 Canvas Preview */}
          <div className="lg:col-span-6 flex flex-col items-center justify-between bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-xl p-4 space-y-3">
            <div className="w-full flex items-center justify-between gap-2 text-xs flex-wrap">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[#1d1d1f] dark:text-zinc-300">
                  Önizleme ({previewProduct.display_code})
                </span>
                <CardTypeBadge cardType={previewCardType} short />
              </div>
              {filteredProducts.length > 1 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={previewIndex <= 0}
                    onClick={() => setPreviewIndex((i) => Math.max(0, i - 1))}
                    className="px-2 py-0.5 rounded bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-zinc-300 disabled:opacity-40 cursor-pointer"
                  >
                    ‹ Önceki
                  </button>
                  <span className="text-[#6e6e73] dark:text-zinc-500 font-mono">
                    {previewIndex + 1}/{filteredProducts.length}
                  </span>
                  <button
                    type="button"
                    disabled={previewIndex >= filteredProducts.length - 1}
                    onClick={() =>
                      setPreviewIndex((i) =>
                        Math.min(filteredProducts.length - 1, i + 1)
                      )
                    }
                    className="px-2 py-0.5 rounded bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-zinc-300 disabled:opacity-40 cursor-pointer"
                  >
                    Sonraki ›
                  </button>
                </div>
              )}
            </div>

            <div className="relative w-full max-w-[380px] aspect-square rounded-xl overflow-hidden border border-black/[0.08] dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-inner flex items-center justify-center">
              <canvas
                ref={canvasRef}
                width={CANVAS_PX}
                height={CANVAS_PX}
                className="w-full h-full object-contain"
              />
            </div>

            <div className="w-full bg-white dark:bg-[#18181b] border border-emerald-200 dark:border-emerald-500/25 rounded-xl p-3 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#6e6e73] dark:text-zinc-400 font-medium">
                  Şablon: {getTemplateForCardType(previewCardType).primary}
                </span>
                <span className="text-[#10b981] font-semibold">300+ DPI</span>
              </div>
              <div className="font-mono text-xs text-[#059669] dark:text-emerald-300 break-all">
                https://nfcpatch.link/r/{previewProduct.product_code}?s=qr
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )

  if (standalone) {
    return (
      <div className="min-h-screen bg-[#f5f5f7] dark:bg-[#09090b] text-[#1d1d1f] dark:text-[#fafafa] p-4 sm:p-8 flex flex-col items-center justify-center">
        {content}
      </div>
    )
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget && !generatingPdf) onClose()
      }}
    >
      {content}
    </div>
  )
}
