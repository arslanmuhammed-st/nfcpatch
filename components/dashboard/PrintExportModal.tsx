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
  ZoomIn,
  Crosshair,
  Eye,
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
const CANVAS_PX = 800
const MICRO_BATCH_SIZE = 10
const SERIAL_FONT_PT = 6
const TEMPLATE_CACHE_BUST = 'v2'

interface TemplatePrintProfile {
  /** Normalized (0..1) pure-white mask covering 100% of old QR + dashed border */
  maskBox: { x: number; y: number; width: number; height: number }
  /** Normalized (0..1) exact horizontal & vertical center of the QR placeholder box */
  qrCenter: { cx: number; cy: number }
  /** Default QR code size as fraction of 100mm full bleed image */
  defaultQrSize: number
  /** Fallback outer background RGB (0..255) for bottom-right serial safe zone */
  fallbackOuterBgRgb: [number, number, number]
}

/**
 * Pixel-verified coordinates measured across all 5 templates in public/template/
 * via sharp image analysis. Every maskBox completely covers the dashed placeholder
 * square and underlying sample QR while staying strictly within the white gap
 * between the platform logo above and the NFC hand icon below.
 */
const TEMPLATE_PRINT_PROFILES: Record<CardType, TemplatePrintProfile> = {
  google_review: {
    maskBox: { x: 0.378, y: 0.39, width: 0.244, height: 0.243 },
    qrCenter: { cx: 0.5, cy: 0.5115 },
    defaultQrSize: 0.226,
    fallbackOuterBgRgb: [232, 232, 232],
  },
  instagram: {
    maskBox: { x: 0.386, y: 0.387, width: 0.253, height: 0.2505 },
    qrCenter: { cx: 0.5127, cy: 0.5127 },
    defaultQrSize: 0.226,
    fallbackOuterBgRgb: [232, 231, 231],
  },
  whatsapp: {
    maskBox: { x: 0.388, y: 0.389, width: 0.252, height: 0.2505 },
    qrCenter: { cx: 0.5141, cy: 0.5146 },
    defaultQrSize: 0.226,
    fallbackOuterBgRgb: [231, 231, 231],
  },
  iban: {
    maskBox: { x: 0.383, y: 0.387, width: 0.25, height: 0.2505 },
    qrCenter: { cx: 0.5078, cy: 0.5127 },
    defaultQrSize: 0.226,
    fallbackOuterBgRgb: [231, 231, 231],
  },
  sahibinden: {
    maskBox: { x: 0.382, y: 0.388, width: 0.2545, height: 0.2505 },
    qrCenter: { cx: 0.5093, cy: 0.5137 },
    defaultQrSize: 0.226,
    fallbackOuterBgRgb: [230, 230, 230],
  },
  multi_link: {
    maskBox: { x: 0.378, y: 0.39, width: 0.244, height: 0.243 },
    qrCenter: { cx: 0.5, cy: 0.5115 },
    defaultQrSize: 0.226,
    fallbackOuterBgRgb: [232, 232, 232],
  },
}

const DEFAULT_CALIBRATION = {
  deltaXMm: 0,
  deltaYMm: 0,
  qrSizeMm: 22.6,
}

type LayoutMode = 'single' | 'a3'
type ScopeMode = 'all' | 'selected' | 'range'
type PreviewZoomMode = 'full' | 'qr' | 'serial'

interface EmbeddedTemplateEntry {
  image: PDFImage
  outerBgRgb: [number, number, number]
}

interface PreviewTemplateEntry {
  img: HTMLImageElement
  outerBgRgb: [number, number, number]
}

interface CardPrintGeometry {
  maskLeftMm: number
  maskTopMm: number
  maskWidthMm: number
  maskHeightMm: number
  qrLeftMm: number
  qrTopMm: number
  qrSizeMm: number
  qrCenterXMm: number
  qrCenterYMm: number
  serialMaskLeftMm: number
  serialMaskTopMm: number
  serialMaskWidthMm: number
  serialMaskHeightMm: number
  serialRightMm: number
  serialBaselineFromTopMm: number
}

function computeCardPrintGeometry(
  cardType: CardType,
  imgLeftMm: number,
  imgTopMm: number,
  imgSizeMm: number,
  trimLeftMm: number,
  trimTopMm: number,
  deltaXMm: number,
  deltaYMm: number,
  qrSizeMm: number
): CardPrintGeometry {
  const profile = TEMPLATE_PRINT_PROFILES[cardType]
  const scale = imgSizeMm / SINGLE_PAGE_MM

  // Base white mask guaranteed to erase 100% of old dashed border & sample QR
  const baseMaskLeftMm = imgLeftMm + profile.maskBox.x * imgSizeMm
  const baseMaskTopMm = imgTopMm + profile.maskBox.y * imgSizeMm
  const baseMaskRightMm = baseMaskLeftMm + profile.maskBox.width * imgSizeMm
  const baseMaskBottomMm = baseMaskTopMm + profile.maskBox.height * imgSizeMm

  // Dead-center QR placement inside the template's measured QR box
  const qrCenterXMm =
    imgLeftMm + profile.qrCenter.cx * imgSizeMm + deltaXMm * scale
  const qrCenterYMm =
    imgTopMm + profile.qrCenter.cy * imgSizeMm + deltaYMm * scale
  const qrDrawSizeMm = qrSizeMm * scale
  const qrLeftMm = qrCenterXMm - qrDrawSizeMm / 2
  const qrTopMm = qrCenterYMm - qrDrawSizeMm / 2

  // Union of base placeholder mask + QR bounding quiet margin so old pixels never peek out
  const quietPadMm = 0.5 * scale
  const maskLeftMm = Math.min(baseMaskLeftMm, qrLeftMm - quietPadMm)
  const maskTopMm = Math.min(baseMaskTopMm, qrTopMm - quietPadMm)
  const maskRightMm = Math.max(
    baseMaskRightMm,
    qrLeftMm + qrDrawSizeMm + quietPadMm
  )
  const maskBottomMm = Math.max(
    baseMaskBottomMm,
    qrTopMm + qrDrawSizeMm + quietPadMm
  )

  // Bottom-right outer margin mask strictly below the rounded card corner & inside trim/cut line
  const serialMaskLeftMm = imgLeftMm + 0.855 * imgSizeMm
  const serialMaskTopMm = imgTopMm + 0.922 * imgSizeMm
  const serialMaskWidthMm = 0.105 * imgSizeMm
  const serialMaskHeightMm = 0.036 * imgSizeMm

  // Crisp 6pt serial right-aligned cleanly inside the 4mm bottom-right safe zone
  const serialRightMm = trimLeftMm + TRIM_MM - 4.0
  const serialBaselineFromTopMm = trimTopMm + TRIM_MM - 4.2

  return {
    maskLeftMm,
    maskTopMm,
    maskWidthMm: maskRightMm - maskLeftMm,
    maskHeightMm: maskBottomMm - maskTopMm,
    qrLeftMm,
    qrTopMm,
    qrSizeMm: qrDrawSizeMm,
    qrCenterXMm,
    qrCenterYMm,
    serialMaskLeftMm,
    serialMaskTopMm,
    serialMaskWidthMm,
    serialMaskHeightMm,
    serialRightMm,
    serialBaselineFromTopMm,
  }
}

function sampleOuterBackgroundRgb(
  img: HTMLImageElement,
  fallback: [number, number, number]
): [number, number, number] {
  try {
    const sampleSize = 128
    const canvas = document.createElement('canvas')
    canvas.width = sampleSize
    canvas.height = sampleSize
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return fallback

    ctx.drawImage(img, 0, 0, sampleSize, sampleSize)

    // Sample clean outer gray margin at bottom-right (below rounded card, above pink cut line)
    const sx = Math.floor(sampleSize * 0.85)
    const sy = Math.floor(sampleSize * 0.945)
    const sw = Math.max(2, Math.floor(sampleSize * 0.09))
    const sh = Math.max(2, Math.floor(sampleSize * 0.025))
    const data = ctx.getImageData(sx, sy, sw, sh).data

    let rSum = 0
    let gSum = 0
    let bSum = 0
    let count = 0

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      // Exclude pink cut-line pixels or dark text pixels if any
      if (r - g <= 8 && r >= 200 && g >= 200 && b >= 200) {
        rSum += r
        gSum += g
        bSum += b
        count += 1
      }
    }

    canvas.width = 0
    canvas.height = 0

    if (count > 0) {
      return [
        Math.round(rSum / count),
        Math.round(gSum / count),
        Math.round(bSum / count),
      ]
    }
    return fallback
  } catch {
    return fallback
  }
}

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

async function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  const objectUrl = URL.createObjectURL(blob)
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.crossOrigin = 'anonymous'
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Görsel yüklenemedi.'))
      el.src = objectUrl
    })
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

async function convertImageToPngBytes(img: HTMLImageElement): Promise<Uint8Array> {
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
}

async function embedTemplateForCardType(
  pdfDoc: PDFDocument,
  cardType: CardType,
  cache: Map<string, EmbeddedTemplateEntry>
): Promise<EmbeddedTemplateEntry> {
  const { primary, fallback } = getTemplateForCardType(cardType)
  if (cache.has(primary)) {
    return cache.get(primary)!
  }

  let res = await fetch(`${primary}?v=${TEMPLATE_CACHE_BUST}`, {
    cache: 'no-cache',
  })
  let usedPath = primary
  if (!res.ok) {
    res = await fetch(`${fallback}?v=${TEMPLATE_CACHE_BUST}`, {
      cache: 'no-cache',
    })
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

  const decodedImg = await loadImageFromBlob(blob)
  const outerBgRgb = sampleOuterBackgroundRgb(
    decodedImg,
    TEMPLATE_PRINT_PROFILES[cardType].fallbackOuterBgRgb
  )

  let embedded: PDFImage
  if (isPng) {
    embedded = await pdfDoc.embedPng(bytes)
  } else if (isJpg) {
    embedded = await pdfDoc.embedJpg(bytes)
  } else {
    const pngBytes = await convertImageToPngBytes(decodedImg)
    embedded = await pdfDoc.embedPng(pngBytes)
  }

  const entry: EmbeddedTemplateEntry = { image: embedded, outerBgRgb }
  cache.set(usedPath, entry)
  cache.set(primary, entry)
  return entry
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

  // Fine-tuning deltas relative to each template's pixel-verified exact QR center
  const [deltaXMm, setDeltaXMm] = useState<number>(DEFAULT_CALIBRATION.deltaXMm)
  const [deltaYMm, setDeltaYMm] = useState<number>(DEFAULT_CALIBRATION.deltaYMm)
  const [qrSizeMm, setQrSizeMm] = useState<number>(DEFAULT_CALIBRATION.qrSizeMm)

  const [previewIndex, setPreviewIndex] = useState<number>(0)
  const [previewCardTypeOverride, setPreviewCardTypeOverride] =
    useState<CardType | null>(null)
  const [previewZoom, setPreviewZoom] = useState<PreviewZoomMode>('full')
  const [showGuides, setShowGuides] = useState<boolean>(false)

  const [generatingPdf, setGeneratingPdf] = useState(false)
  const [pdfProgress, setPdfProgress] = useState<string | null>(null)
  const [pdfProgressPct, setPdfProgressPct] = useState<number>(0)
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const templateCacheRef = useRef<Map<string, PreviewTemplateEntry>>(new Map())
  const cancelExportRef = useRef<boolean>(false)
  const [previewTemplateEntry, setPreviewTemplateEntry] =
    useState<PreviewTemplateEntry | null>(null)

  useEffect(() => {
    if (isOpen) {
      setFeedback(null)
      setPdfProgress(null)
      setPdfProgressPct(0)
      setPreviewCardTypeOverride(null)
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
      if (
        cardTypeFilter !== 'all' &&
        getSafeCardType(p.card_type) !== cardTypeFilter
      ) {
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
    product_code: startCode || '0015',
    display_code: `QR-${startCode || '0015'}`,
    card_type: (cardTypeFilter === 'all'
      ? 'google_review'
      : cardTypeFilter) as CardType,
  }

  const activePreviewCardType =
    previewCardTypeOverride || getSafeCardType(previewProduct.card_type)

  const activePreviewGeometry = useMemo(
    () =>
      computeCardPrintGeometry(
        activePreviewCardType,
        0,
        0,
        SINGLE_PAGE_MM,
        BLEED_MM,
        BLEED_MM,
        deltaXMm,
        deltaYMm,
        qrSizeMm
      ),
    [activePreviewCardType, deltaXMm, deltaYMm, qrSizeMm]
  )

  // Load matching template artwork & sample exact outer background RGB for live preview
  useEffect(() => {
    if (!isOpen && !standalone) return

    let cancelled = false
    const { primary, fallback } = getTemplateForCardType(activePreviewCardType)
    const cacheKey = `${activePreviewCardType}:${primary}`

    const cached = templateCacheRef.current.get(cacheKey)
    if (cached) {
      setPreviewTemplateEntry(cached)
      return
    }

    const fallbackRgb =
      TEMPLATE_PRINT_PROFILES[activePreviewCardType].fallbackOuterBgRgb

    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      const entry: PreviewTemplateEntry = {
        img,
        outerBgRgb: sampleOuterBackgroundRgb(img, fallbackRgb),
      }
      templateCacheRef.current.set(cacheKey, entry)
      if (!cancelled) setPreviewTemplateEntry(entry)
    }
    img.onerror = () => {
      if (primary === fallback) return
      const fbImg = new Image()
      fbImg.crossOrigin = 'anonymous'
      fbImg.onload = () => {
        const entry: PreviewTemplateEntry = {
          img: fbImg,
          outerBgRgb: sampleOuterBackgroundRgb(fbImg, fallbackRgb),
        }
        templateCacheRef.current.set(cacheKey, entry)
        if (!cancelled) setPreviewTemplateEntry(entry)
      }
      fbImg.src = `${fallback}?v=${TEMPLATE_CACHE_BUST}`
    }
    img.src = `${primary}?v=${TEMPLATE_CACHE_BUST}`

    return () => {
      cancelled = true
    }
  }, [isOpen, standalone, activePreviewCardType])

  // Render exact 1:1 press composite onto HTML5 Canvas (matching PDF coordinates & typography)
  useEffect(() => {
    if ((!isOpen && !standalone) || !previewTemplateEntry) return
    const canvas = canvasRef.current
    if (!canvas) return

    let cancelled = false

    async function renderPreview() {
      const ctx = canvas!.getContext('2d')
      if (!ctx) return

      const pxPerMm = CANVAS_PX / SINGLE_PAGE_MM
      const geom = activePreviewGeometry
      const { img, outerBgRgb } = previewTemplateEntry!
      const [bgR, bgG, bgB] = outerBgRgb

      const siteUrl = (
        process.env.NEXT_PUBLIC_SITE_URL || 'https://nfcpatch.link'
      ).replace(/\/$/, '')
      const redirectUrl = `${siteUrl}/r/${previewProduct.product_code}?s=qr`

      try {
        const qrDataUrl = await QRCode.toDataURL(redirectUrl, {
          errorCorrectionLevel: 'H',
          margin: 1,
          width: 720,
          color: {
            dark: '#000000',
            light: '#ffffff',
          },
        })

        if (cancelled) return

        const qrImg = new Image()
        qrImg.onload = () => {
          if (cancelled) return

          ctx.save()
          ctx.clearRect(0, 0, CANVAS_PX, CANVAS_PX)

          // Apply crisp camera zoom for QR or Serial corner inspection
          if (previewZoom === 'qr') {
            const zoom = 2.6
            const focusX = geom.qrCenterXMm * pxPerMm
            const focusY = geom.qrCenterYMm * pxPerMm
            ctx.translate(CANVAS_PX / 2, CANVAS_PX / 2)
            ctx.scale(zoom, zoom)
            ctx.translate(-focusX, -focusY)
          } else if (previewZoom === 'serial') {
            const zoom = 3.2
            const focusX = (BLEED_MM + TRIM_MM - 8.5) * pxPerMm
            const focusY = (BLEED_MM + TRIM_MM - 6.5) * pxPerMm
            ctx.translate(CANVAS_PX / 2, CANVAS_PX / 2)
            ctx.scale(zoom, zoom)
            ctx.translate(-focusX, -focusY)
          }

          // 1. Draw template artwork across full 100x100mm page
          ctx.drawImage(img, 0, 0, CANVAS_PX, CANVAS_PX)

          // 2. Pure white (#FFFFFF) masking rectangle covering 100% of old dashed box + old QR
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(
            geom.maskLeftMm * pxPerMm,
            geom.maskTopMm * pxPerMm,
            geom.maskWidthMm * pxPerMm,
            geom.maskHeightMm * pxPerMm
          )

          // 3. Draw high-contrast QR dead-center inside masked white box
          ctx.drawImage(
            qrImg,
            geom.qrLeftMm * pxPerMm,
            geom.qrTopMm * pxPerMm,
            geom.qrSizeMm * pxPerMm,
            geom.qrSizeMm * pxPerMm
          )

          // 4. Mask bottom-right outer margin with sampled outer background RGB before serial text
          ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`
          ctx.fillRect(
            geom.serialMaskLeftMm * pxPerMm,
            geom.serialMaskTopMm * pxPerMm,
            geom.serialMaskWidthMm * pxPerMm,
            geom.serialMaskHeightMm * pxPerMm
          )

          // 5. Render single crisp 6pt serial right-aligned inside 4mm bottom-right safe zone
          const fontSizePx = (SERIAL_FONT_PT / MM_TO_PT) * pxPerMm
          ctx.font = `${fontSizePx}px Helvetica, Arial, sans-serif`
          ctx.fillStyle = '#262629'
          ctx.textAlign = 'right'
          ctx.textBaseline = 'alphabetic'
          ctx.fillText(
            previewProduct.display_code,
            geom.serialRightMm * pxPerMm,
            geom.serialBaselineFromTopMm * pxPerMm
          )
          ctx.textAlign = 'left'

          // 6. Real 0.25pt press crop marks on 96x96mm trim corners
          const trimInsetPx = BLEED_MM * pxPerMm
          const trimSizePx = TRIM_MM * pxPerMm
          const trimRightPx = trimInsetPx + trimSizePx
          const trimBottomPx = trimInsetPx + trimSizePx
          const markLenPx = 1.6 * pxPerMm
          const markGapPx = 0.3 * pxPerMm

          ctx.strokeStyle = '#1a1a1a'
          ctx.lineWidth = Math.max(0.8, (0.25 / MM_TO_PT) * pxPerMm)
          ctx.setLineDash([])
          ctx.beginPath()
          // Top-left
          ctx.moveTo(trimInsetPx - markGapPx - markLenPx, trimInsetPx)
          ctx.lineTo(trimInsetPx - markGapPx, trimInsetPx)
          ctx.moveTo(trimInsetPx, trimInsetPx - markGapPx - markLenPx)
          ctx.lineTo(trimInsetPx, trimInsetPx - markGapPx)
          // Top-right
          ctx.moveTo(trimRightPx + markGapPx, trimInsetPx)
          ctx.lineTo(trimRightPx + markGapPx + markLenPx, trimInsetPx)
          ctx.moveTo(trimRightPx, trimInsetPx - markGapPx - markLenPx)
          ctx.lineTo(trimRightPx, trimInsetPx - markGapPx)
          // Bottom-left
          ctx.moveTo(trimInsetPx - markGapPx - markLenPx, trimBottomPx)
          ctx.lineTo(trimInsetPx - markGapPx, trimBottomPx)
          ctx.moveTo(trimInsetPx, trimBottomPx + markGapPx)
          ctx.lineTo(trimInsetPx, trimBottomPx + markGapPx + markLenPx)
          // Bottom-right
          ctx.moveTo(trimRightPx + markGapPx, trimBottomPx)
          ctx.lineTo(trimRightPx + markGapPx + markLenPx, trimBottomPx)
          ctx.moveTo(trimRightPx, trimBottomPx + markGapPx)
          ctx.lineTo(trimRightPx, trimBottomPx + markGapPx + markLenPx)
          ctx.stroke()

          // 7. Optional Calibration Guides (off by default so user inspects clean PDF truth)
          if (showGuides) {
            // Red 96x96mm trim guide
            ctx.strokeStyle = 'rgba(244, 63, 94, 0.7)'
            ctx.lineWidth = 1.2
            ctx.setLineDash([6, 4])
            ctx.strokeRect(trimInsetPx, trimInsetPx, trimSizePx, trimSizePx)

            // Amber 4mm inner safe zone guide
            const safeInsetPx = (BLEED_MM + 4) * pxPerMm
            const safeSizePx = (TRIM_MM - 8) * pxPerMm
            ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)'
            ctx.lineWidth = 1
            ctx.setLineDash([4, 4])
            ctx.strokeRect(safeInsetPx, safeInsetPx, safeSizePx, safeSizePx)

            // Emerald white-mask outline & center crosshair
            ctx.strokeStyle = 'rgba(16, 185, 129, 0.85)'
            ctx.lineWidth = 1.2
            ctx.setLineDash([5, 3])
            ctx.strokeRect(
              geom.maskLeftMm * pxPerMm,
              geom.maskTopMm * pxPerMm,
              geom.maskWidthMm * pxPerMm,
              geom.maskHeightMm * pxPerMm
            )

            const cxPx = geom.qrCenterXMm * pxPerMm
            const cyPx = geom.qrCenterYMm * pxPerMm
            ctx.setLineDash([])
            ctx.beginPath()
            ctx.moveTo(cxPx - 12, cyPx)
            ctx.lineTo(cxPx + 12, cyPx)
            ctx.moveTo(cxPx, cyPx - 12)
            ctx.lineTo(cxPx, cyPx + 12)
            ctx.stroke()
          }

          ctx.restore()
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
    previewTemplateEntry,
    activePreviewGeometry,
    previewProduct.product_code,
    previewProduct.display_code,
    previewZoom,
    showGuides,
  ])

  function handleResetCalibration() {
    setDeltaXMm(DEFAULT_CALIBRATION.deltaXMm)
    setDeltaYMm(DEFAULT_CALIBRATION.deltaYMm)
    setQrSizeMm(DEFAULT_CALIBRATION.qrSizeMm)
  }

  function handlePresetCompact() {
    setDeltaXMm(0)
    setDeltaYMm(0)
    setQrSizeMm(21.6)
  }

  function handlePresetLarge() {
    setDeltaXMm(0)
    setDeltaYMm(0)
    setQrSizeMm(24.0)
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
      const embeddedTemplates = new Map<string, EmbeddedTemplateEntry>()
      for (const ct of uniqueTypes) {
        setPdfProgress(`${CARD_TYPE_META[ct].label} şablonu yükleniyor...`)
        await embedTemplateForCardType(pdfDoc, ct, embeddedTemplates)
      }

      const siteUrl = (
        process.env.NEXT_PUBLIC_SITE_URL || 'https://nfcpatch.link'
      ).replace(/\/$/, '')
      const trimSizePt = TRIM_MM * MM_TO_PT
      const bleedPt = BLEED_MM * MM_TO_PT
      const totalCards = filteredProducts.length

      // 1200px QR at ~22.6mm = ~1350 DPI (well above 300+ DPI press requirement)
      const qrPixelSize = totalCards > 250 ? 900 : 1200
      let processedCards = 0

      if (layoutMode === 'single') {
        const pageSizePt = SINGLE_PAGE_MM * MM_TO_PT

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
            const tplEntry = await embedTemplateForCardType(
              pdfDoc,
              prodCardType,
              embeddedTemplates
            )

            const geom = computeCardPrintGeometry(
              prodCardType,
              0,
              0,
              SINGLE_PAGE_MM,
              BLEED_MM,
              BLEED_MM,
              deltaXMm,
              deltaYMm,
              qrSizeMm
            )

            const page = pdfDoc.addPage([pageSizePt, pageSizePt])

            // 1. Template artwork across full 100x100mm bleed page
            page.drawImage(tplEntry.image, {
              x: 0,
              y: 0,
              width: pageSizePt,
              height: pageSizePt,
            })

            // 2. Solid pure-white (#FFFFFF) mask covering entire old QR & dashed border
            page.drawRectangle({
              x: geom.maskLeftMm * MM_TO_PT,
              y:
                (SINGLE_PAGE_MM - geom.maskTopMm - geom.maskHeightMm) *
                MM_TO_PT,
              width: geom.maskWidthMm * MM_TO_PT,
              height: geom.maskHeightMm * MM_TO_PT,
              color: rgb(1, 1, 1),
            })

            // 3. Dead-center high-contrast QR (300+ DPI, errorCorrectionLevel: 'H', margin: 1)
            const targetUrl = `${siteUrl}/r/${prod.product_code}?s=qr`
            const qrBytes = await renderQrPngBytes(
              offscreenCanvas,
              targetUrl,
              qrPixelSize
            )
            const embeddedQr = await pdfDoc.embedPng(qrBytes)

            page.drawImage(embeddedQr, {
              x: geom.qrLeftMm * MM_TO_PT,
              y: (SINGLE_PAGE_MM - geom.qrTopMm - geom.qrSizeMm) * MM_TO_PT,
              width: geom.qrSizeMm * MM_TO_PT,
              height: geom.qrSizeMm * MM_TO_PT,
            })

            // 4. Mask bottom-right outer background before drawing dynamic serial
            const [bgR, bgG, bgB] = tplEntry.outerBgRgb
            page.drawRectangle({
              x: geom.serialMaskLeftMm * MM_TO_PT,
              y:
                (SINGLE_PAGE_MM -
                  geom.serialMaskTopMm -
                  geom.serialMaskHeightMm) *
                MM_TO_PT,
              width: geom.serialMaskWidthMm * MM_TO_PT,
              height: geom.serialMaskHeightMm * MM_TO_PT,
              color: rgb(bgR / 255, bgG / 255, bgB / 255),
            })

            // 5. Crisp 6pt dynamic serial right-aligned in 4mm bottom-right safe zone
            const serialWidthPt = helveticaFont.widthOfTextAtSize(
              prod.display_code,
              SERIAL_FONT_PT
            )
            page.drawText(prod.display_code, {
              x: geom.serialRightMm * MM_TO_PT - serialWidthPt,
              y: (SINGLE_PAGE_MM - geom.serialBaselineFromTopMm) * MM_TO_PT,
              size: SERIAL_FONT_PT,
              font: helveticaFont,
              color: rgb(0.15, 0.15, 0.16),
            })

            // 6. Press crop marks at 96x96mm trim corners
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
        const cellImgSizeMm = TRIM_MM + cellBleedMm * 2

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
            const tplEntry = await embedTemplateForCardType(
              pdfDoc,
              prodCardType,
              embeddedTemplates
            )

            const col = slot % cols
            const row = Math.floor(slot / cols)

            const trimLeftMm = marginXMm + col * (TRIM_MM + gapXMm)
            const trimTopFromTopMm = marginYMm + row * (TRIM_MM + gapYMm)
            const trimBottomMm = A3_HEIGHT_MM - trimTopFromTopMm - TRIM_MM

            const imgLeftMm = trimLeftMm - cellBleedMm
            const imgTopFromTopMm = trimTopFromTopMm - cellBleedMm

            const geom = computeCardPrintGeometry(
              prodCardType,
              imgLeftMm,
              imgTopFromTopMm,
              cellImgSizeMm,
              trimLeftMm,
              trimTopFromTopMm,
              deltaXMm,
              deltaYMm,
              qrSizeMm
            )

            // 1. Template artwork mapped cleanly to the cell bleed box
            page.drawImage(tplEntry.image, {
              x: imgLeftMm * MM_TO_PT,
              y: (A3_HEIGHT_MM - imgTopFromTopMm - cellImgSizeMm) * MM_TO_PT,
              width: cellImgSizeMm * MM_TO_PT,
              height: cellImgSizeMm * MM_TO_PT,
            })

            // 2. Solid pure-white (#FFFFFF) mask covering old QR & dashed border
            page.drawRectangle({
              x: geom.maskLeftMm * MM_TO_PT,
              y:
                (A3_HEIGHT_MM - geom.maskTopMm - geom.maskHeightMm) * MM_TO_PT,
              width: geom.maskWidthMm * MM_TO_PT,
              height: geom.maskHeightMm * MM_TO_PT,
              color: rgb(1, 1, 1),
            })

            // 3. Dead-center high-contrast QR
            const targetUrl = `${siteUrl}/r/${prod.product_code}?s=qr`
            const qrBytes = await renderQrPngBytes(
              offscreenCanvas,
              targetUrl,
              qrPixelSize
            )
            const embeddedQr = await pdfDoc.embedPng(qrBytes)

            page.drawImage(embeddedQr, {
              x: geom.qrLeftMm * MM_TO_PT,
              y: (A3_HEIGHT_MM - geom.qrTopMm - geom.qrSizeMm) * MM_TO_PT,
              width: geom.qrSizeMm * MM_TO_PT,
              height: geom.qrSizeMm * MM_TO_PT,
            })

            // 4. Mask bottom-right outer background before drawing dynamic serial
            const [bgR, bgG, bgB] = tplEntry.outerBgRgb
            page.drawRectangle({
              x: geom.serialMaskLeftMm * MM_TO_PT,
              y:
                (A3_HEIGHT_MM -
                  geom.serialMaskTopMm -
                  geom.serialMaskHeightMm) *
                MM_TO_PT,
              width: geom.serialMaskWidthMm * MM_TO_PT,
              height: geom.serialMaskHeightMm * MM_TO_PT,
              color: rgb(bgR / 255, bgG / 255, bgB / 255),
            })

            // 5. Crisp 6pt dynamic serial right-aligned inside 4mm bottom-right safe zone
            const serialWidthPt = helveticaFont.widthOfTextAtSize(
              prod.display_code,
              SERIAL_FONT_PT
            )
            page.drawText(prod.display_code, {
              x: geom.serialRightMm * MM_TO_PT - serialWidthPt,
              y: (A3_HEIGHT_MM - geom.serialBaselineFromTopMm) * MM_TO_PT,
              size: SERIAL_FONT_PT,
              font: helveticaFont,
              color: rgb(0.15, 0.15, 0.16),
            })

            // 6. Crop marks on each card's 96x96mm trim corners
            drawCropMarks(
              page,
              trimLeftMm * MM_TO_PT,
              trimBottomMm * MM_TO_PT,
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
    <div className="bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-2xl w-full max-w-6xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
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
              Şablona özel kalibre QR maskeleme • Temiz 6pt seri no • 96×96 mm trim + 2 mm bleed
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
          {/* Left Column: Layout Mode, Range Selector & Fine-Tune Calibration */}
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
                      onChange={(e) => {
                        const val = e.target.value as 'all' | CardType
                        setCardTypeFilter(val)
                        setPreviewCardTypeOverride(null)
                      }}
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

            {/* 3. Per-Template Auto-Centered Fine-Tune Calibration */}
            <div className="bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-xl p-4 space-y-3.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-[#10b981]" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1d1d1f] dark:text-zinc-300">
                    3. QR İnce Kalibrasyon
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
                    <span>Tam Merkez (22.6mm)</span>
                  </button>
                  <button
                    type="button"
                    disabled={generatingPdf}
                    onClick={handlePresetCompact}
                    className="inline-flex items-center gap-1 text-[11px] bg-white dark:bg-[#18181b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-300 border border-black/[0.08] dark:border-zinc-800 px-2 py-1 rounded-lg transition-colors cursor-pointer"
                  >
                    <span>21.6mm</span>
                  </button>
                  <button
                    type="button"
                    disabled={generatingPdf}
                    onClick={handlePresetLarge}
                    className="inline-flex items-center gap-1 text-[11px] bg-white dark:bg-[#18181b] hover:bg-[#e8e8ed] dark:hover:bg-zinc-800 text-[#1d1d1f] dark:text-zinc-300 border border-black/[0.08] dark:border-zinc-800 px-2 py-1 rounded-lg transition-colors cursor-pointer"
                  >
                    <span>24.0mm</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#6e6e73] dark:text-zinc-400">
                      Yatay İnce Ayar (ΔX)
                    </span>
                    <span className="font-mono text-[#10b981] font-medium">
                      {deltaXMm >= 0 ? '+' : ''}
                      {deltaXMm.toFixed(1)} mm (Merkez:{' '}
                      {activePreviewGeometry.qrCenterXMm.toFixed(1)} mm)
                    </span>
                  </div>
                  <input
                    type="range"
                    disabled={generatingPdf}
                    min={-4}
                    max={4}
                    step={0.1}
                    value={deltaXMm}
                    onChange={(e) => setDeltaXMm(parseFloat(e.target.value))}
                    className="w-full accent-[#10b981] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#6e6e73] dark:text-zinc-400">
                      Dikey İnce Ayar (ΔY)
                    </span>
                    <span className="font-mono text-[#10b981] font-medium">
                      {deltaYMm >= 0 ? '+' : ''}
                      {deltaYMm.toFixed(1)} mm (Merkez:{' '}
                      {activePreviewGeometry.qrCenterYMm.toFixed(1)} mm)
                    </span>
                  </div>
                  <input
                    type="range"
                    disabled={generatingPdf}
                    min={-4}
                    max={4}
                    step={0.1}
                    value={deltaYMm}
                    onChange={(e) => setDeltaYMm(parseFloat(e.target.value))}
                    className="w-full accent-[#10b981] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#6e6e73] dark:text-zinc-400">
                      QR Kod Boyutu (Beyaz Maske İçi)
                    </span>
                    <span className="font-mono text-[#10b981] font-medium">
                      {qrSizeMm.toFixed(1)} mm × {qrSizeMm.toFixed(1)} mm
                    </span>
                  </div>
                  <input
                    type="range"
                    disabled={generatingPdf}
                    min={18}
                    max={25.5}
                    step={0.1}
                    value={qrSizeMm}
                    onChange={(e) => setQrSizeMm(parseFloat(e.target.value))}
                    className="w-full accent-[#10b981] cursor-pointer"
                  />
                </div>
              </div>

              <div className="text-[11px] text-[#6e6e73] dark:text-zinc-500 leading-relaxed bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 rounded-lg p-2.5">
                Her şablon kendi ölçülmüş QR kutusu merkezine otomatik hizalanır. Tam beyaz (<code className="font-mono">#FFFFFF</code>) maske eski QR ve kesikli çizgiyi sıfır taşmayla kapatır; sağ-alt zemin örneklenerek tek <code className="font-mono">6pt</code> seri numarası ({previewProduct.display_code}) 4 mm güvenli alana basılır.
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
                  <span>
                    Her {MICRO_BATCH_SIZE} kartta bellek optimize ediliyor
                  </span>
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
                      {layoutMode === 'a3'
                        ? 'A3 Montaj PDF'
                        : 'Tekli Matbaa PDF'}{' '}
                      ({filteredProducts.length})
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

          {/* Right Column: Live Visual Calibration Preview (Baskı Kalibrasyon Önizlemesi) */}
          <div className="lg:col-span-6 flex flex-col justify-between bg-[#f5f5f7] dark:bg-[#09090b] border border-black/[0.08] dark:border-zinc-800 rounded-xl p-4 space-y-3">
            {/* Preview Title & Product Stepper */}
            <div className="w-full space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs flex-wrap">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-[#10b981]" />
                  <span className="font-bold text-[#1d1d1f] dark:text-[#fafafa]">
                    Baskı Kalibrasyon Önizlemesi
                  </span>
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-zinc-200">
                    {previewProduct.display_code}
                  </span>
                  <CardTypeBadge cardType={activePreviewCardType} short />
                </div>

                {filteredProducts.length > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={previewIndex <= 0}
                      onClick={() => {
                        setPreviewCardTypeOverride(null)
                        setPreviewIndex((i) => Math.max(0, i - 1))
                      }}
                      className="px-2 py-0.5 rounded bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-zinc-300 disabled:opacity-40 cursor-pointer"
                    >
                      ‹ Önceki
                    </button>
                    <span className="text-[#6e6e73] dark:text-zinc-500 font-mono text-[11px]">
                      {previewIndex + 1}/{filteredProducts.length}
                    </span>
                    <button
                      type="button"
                      disabled={previewIndex >= filteredProducts.length - 1}
                      onClick={() => {
                        setPreviewCardTypeOverride(null)
                        setPreviewIndex((i) =>
                          Math.min(filteredProducts.length - 1, i + 1)
                        )
                      }}
                      className="px-2 py-0.5 rounded bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-zinc-800 text-[#1d1d1f] dark:text-zinc-300 disabled:opacity-40 cursor-pointer"
                    >
                      Sonraki ›
                    </button>
                  </div>
                )}
              </div>

              {/* All-Template Quick Verification Tabs */}
              <div className="flex flex-wrap items-center gap-1 bg-white dark:bg-[#18181b] p-1 rounded-xl border border-black/[0.08] dark:border-zinc-800">
                {ALL_CARD_TYPES.map((ct) => {
                  const isActive = activePreviewCardType === ct
                  return (
                    <button
                      key={ct}
                      type="button"
                      onClick={() => setPreviewCardTypeOverride(ct)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#10b981] text-white dark:text-zinc-950 font-semibold'
                          : 'text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa] hover:bg-black/[0.04] dark:hover:bg-zinc-800'
                      }`}
                    >
                      {CARD_TYPE_META[ct].shortLabel}
                    </button>
                  )
                })}
              </div>

              {/* Zoom & Calibration Guide Toolbar */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="inline-flex items-center gap-1 bg-white dark:bg-[#18181b] p-1 rounded-lg border border-black/[0.08] dark:border-zinc-800">
                  <ZoomIn className="w-3.5 h-3.5 text-[#6e6e73] dark:text-zinc-400 ml-1.5 mr-0.5" />
                  {(
                    [
                      { id: 'full', label: 'Tam Kart (1×)' },
                      { id: 'qr', label: 'QR Merkez (2.6×)' },
                      { id: 'serial', label: 'Seri No (3.2×)' },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setPreviewZoom(mode.id)}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                        previewZoom === mode.id
                          ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950'
                          : 'text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa]'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setShowGuides((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                    showGuides
                      ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                      : 'bg-white dark:bg-[#18181b] border-black/[0.08] dark:border-zinc-800 text-[#6e6e73] dark:text-zinc-400 hover:text-[#1d1d1f] dark:hover:text-[#fafafa]'
                  }`}
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  <span>{showGuides ? 'Kılavuzlar Açık' : 'Kılavuzları Göster'}</span>
                </button>
              </div>
            </div>

            {/* Live Composite Canvas */}
            <div className="relative w-full max-w-[400px] mx-auto aspect-square rounded-xl overflow-hidden border border-black/[0.1] dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-inner flex items-center justify-center">
              <canvas
                ref={canvasRef}
                width={CANVAS_PX}
                height={CANVAS_PX}
                className="w-full h-full object-contain"
              />
              {!previewTemplateEntry && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/80 dark:bg-zinc-950/80">
                  <Loader2 className="w-5 h-5 animate-spin text-[#10b981]" />
                </div>
              )}
            </div>

            {/* Verification Spec Footer */}
            <div className="w-full bg-white dark:bg-[#18181b] border border-emerald-200 dark:border-emerald-500/25 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px] flex-wrap">
                <span className="text-[#6e6e73] dark:text-zinc-400 font-medium truncate">
                  Şablon: {getTemplateForCardType(activePreviewCardType).primary}
                </span>
                <span className="text-[#10b981] font-semibold shrink-0">
                  300+ DPI • EC: H • 6pt Seri
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-[11px] font-mono bg-[#f5f5f7] dark:bg-[#09090b] rounded-lg px-2.5 py-1.5 border border-black/[0.06] dark:border-zinc-800/80">
                <div>
                  <span className="text-[#6e6e73] dark:text-zinc-500">Merkez: </span>
                  <span className="text-[#1d1d1f] dark:text-zinc-200">
                    {activePreviewGeometry.qrCenterXMm.toFixed(1)},
                    {activePreviewGeometry.qrCenterYMm.toFixed(1)}mm
                  </span>
                </div>
                <div>
                  <span className="text-[#6e6e73] dark:text-zinc-500">Maske: </span>
                  <span className="text-[#1d1d1f] dark:text-zinc-200">
                    {activePreviewGeometry.maskWidthMm.toFixed(1)}×
                    {activePreviewGeometry.maskHeightMm.toFixed(1)}mm
                  </span>
                </div>
                <div>
                  <span className="text-[#6e6e73] dark:text-zinc-500">QR: </span>
                  <span className="text-[#10b981] font-semibold">
                    {activePreviewGeometry.qrSizeMm.toFixed(1)}mm
                  </span>
                </div>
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
