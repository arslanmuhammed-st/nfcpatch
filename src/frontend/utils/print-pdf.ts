import { PDFDocument, PDFImage, rgb, StandardFonts } from 'pdf-lib'
import { CARD_TYPE_META, DEFAULT_SITE_URL } from '@shared/constants'
import type { CardType, Product } from '@shared/types'
import { getSafeCardType, getTemplateForCardType } from '@shared/validators'
import { renderQrPngBytes } from './qr'

export const MM_TO_PT = 72 / 25.4
export const TRIM_MM = 96
export const BLEED_MM = 2
export const SINGLE_PAGE_MM = TRIM_MM + BLEED_MM * 2 // 100mm x 100mm
export const A3_WIDTH_MM = 297
export const A3_HEIGHT_MM = 420
export const CANVAS_PX = 800
export const MICRO_BATCH_SIZE = 10
export const SERIAL_FONT_PT = 6
export const TEMPLATE_CACHE_BUST = 'v2'

export type PrintLayoutMode = 'single' | 'a3'
export type PreviewZoomMode = 'full' | 'qr' | 'serial'

export interface TemplatePrintProfile {
  /** Normalized (0..1) pure-white mask covering 100% of old QR + dashed border */
  maskBox: { x: number; y: number; width: number; height: number }
  /** Normalized (0..1) exact horizontal & vertical center of the QR placeholder box */
  qrCenter: { cx: number; cy: number }
  /** Default QR code size as fraction of 100mm full bleed image */
  defaultQrSize: number
  /** Fallback outer background RGB (0..255) for bottom-right serial safe zone */
  fallbackOuterBgRgb: [number, number, number]
}

export const TEMPLATE_PRINT_PROFILES: Record<CardType, TemplatePrintProfile> = {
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

export const DEFAULT_CALIBRATION = {
  deltaXMm: 0,
  deltaYMm: 0,
  qrSizeMm: 22.6,
}

export interface EmbeddedTemplateEntry {
  image: PDFImage
  outerBgRgb: [number, number, number]
}

export interface PreviewTemplateEntry {
  img: HTMLImageElement
  outerBgRgb: [number, number, number]
}

export interface CardPrintGeometry {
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

export function computeCardPrintGeometry(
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

  const baseMaskLeftMm = imgLeftMm + profile.maskBox.x * imgSizeMm
  const baseMaskTopMm = imgTopMm + profile.maskBox.y * imgSizeMm
  const baseMaskRightMm = baseMaskLeftMm + profile.maskBox.width * imgSizeMm
  const baseMaskBottomMm = baseMaskTopMm + profile.maskBox.height * imgSizeMm

  const qrCenterXMm =
    imgLeftMm + profile.qrCenter.cx * imgSizeMm + deltaXMm * scale
  const qrCenterYMm =
    imgTopMm + profile.qrCenter.cy * imgSizeMm + deltaYMm * scale
  const qrDrawSizeMm = qrSizeMm * scale
  const qrLeftMm = qrCenterXMm - qrDrawSizeMm / 2
  const qrTopMm = qrCenterYMm - qrDrawSizeMm / 2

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

  const serialMaskLeftMm = imgLeftMm + 0.855 * imgSizeMm
  const serialMaskTopMm = imgTopMm + 0.922 * imgSizeMm
  const serialMaskWidthMm = 0.105 * imgSizeMm
  const serialMaskHeightMm = 0.036 * imgSizeMm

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

export function sampleOuterBackgroundRgb(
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

export function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}

export interface GeneratePressPdfOptions {
  products: Product[]
  layoutMode: PrintLayoutMode
  deltaXMm: number
  deltaYMm: number
  qrSizeMm: number
  siteUrl?: string
  isCancelled: () => boolean
  onProgress: (pct: number, message: string) => void
}

export async function generatePressPdfBlob(
  options: GeneratePressPdfOptions
): Promise<Blob> {
  const {
    products,
    layoutMode,
    deltaXMm,
    deltaYMm,
    qrSizeMm,
    isCancelled,
    onProgress,
  } = options

  const siteUrl = (
    options.siteUrl ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    DEFAULT_SITE_URL
  ).replace(/\/$/, '')

  const offscreenCanvas = document.createElement('canvas')

  try {
    const pdfDoc = await PDFDocument.create()
    const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica)

    const uniqueTypes = Array.from(
      new Set(products.map((p) => getSafeCardType(p.card_type)))
    )
    const embeddedTemplates = new Map<string, EmbeddedTemplateEntry>()
    for (const ct of uniqueTypes) {
      onProgress(0, `${CARD_TYPE_META[ct].label} şablonu yükleniyor...`)
      await embedTemplateForCardType(pdfDoc, ct, embeddedTemplates)
    }

    const trimSizePt = TRIM_MM * MM_TO_PT
    const bleedPt = BLEED_MM * MM_TO_PT
    const totalCards = products.length
    const qrPixelSize = totalCards > 250 ? 900 : 1200
    let processedCards = 0

    if (layoutMode === 'single') {
      const pageSizePt = SINGLE_PAGE_MM * MM_TO_PT

      for (
        let batchStart = 0;
        batchStart < totalCards;
        batchStart += MICRO_BATCH_SIZE
      ) {
        if (isCancelled()) {
          throw new Error('PDF oluşturma kullanıcı tarafından iptal edildi.')
        }

        const batchEnd = Math.min(batchStart + MICRO_BATCH_SIZE, totalCards)

        for (let i = batchStart; i < batchEnd; i++) {
          if (isCancelled()) {
            throw new Error('PDF oluşturma kullanıcı tarafından iptal edildi.')
          }

          const prod = products[i]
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

          page.drawImage(tplEntry.image, {
            x: 0,
            y: 0,
            width: pageSizePt,
            height: pageSizePt,
          })

          page.drawRectangle({
            x: geom.maskLeftMm * MM_TO_PT,
            y:
              (SINGLE_PAGE_MM - geom.maskTopMm - geom.maskHeightMm) * MM_TO_PT,
            width: geom.maskWidthMm * MM_TO_PT,
            height: geom.maskHeightMm * MM_TO_PT,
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
            x: geom.qrLeftMm * MM_TO_PT,
            y: (SINGLE_PAGE_MM - geom.qrTopMm - geom.qrSizeMm) * MM_TO_PT,
            width: geom.qrSizeMm * MM_TO_PT,
            height: geom.qrSizeMm * MM_TO_PT,
          })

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

        const pct = Math.min(95, Math.round((processedCards / totalCards) * 95))
        onProgress(
          pct,
          `Tekli PDF hazırlanıyor: ${processedCards} / ${totalCards} kart (%${pct})`
        )
        await yieldToMainThread()
      }
    } else {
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
        if (isCancelled()) {
          throw new Error('PDF oluşturma kullanıcı tarafından iptal edildi.')
        }

        const page = pdfDoc.addPage([pageW, pageH])
        const chunk = products.slice(pIdx * perPage, (pIdx + 1) * perPage)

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
          if (isCancelled()) {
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

          page.drawImage(tplEntry.image, {
            x: imgLeftMm * MM_TO_PT,
            y: (A3_HEIGHT_MM - imgTopFromTopMm - cellImgSizeMm) * MM_TO_PT,
            width: cellImgSizeMm * MM_TO_PT,
            height: cellImgSizeMm * MM_TO_PT,
          })

          page.drawRectangle({
            x: geom.maskLeftMm * MM_TO_PT,
            y:
              (A3_HEIGHT_MM - geom.maskTopMm - geom.maskHeightMm) * MM_TO_PT,
            width: geom.maskWidthMm * MM_TO_PT,
            height: geom.maskHeightMm * MM_TO_PT,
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
            x: geom.qrLeftMm * MM_TO_PT,
            y: (A3_HEIGHT_MM - geom.qrTopMm - geom.qrSizeMm) * MM_TO_PT,
            width: geom.qrSizeMm * MM_TO_PT,
            height: geom.qrSizeMm * MM_TO_PT,
          })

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
            onProgress(
              pct,
              `A3 Montaj hazırlanıyor: ${processedCards} / ${totalCards} kart (%${pct})`
            )
            await yieldToMainThread()
          }
        }
      }
    }

    if (isCancelled()) {
      throw new Error('PDF oluşturma kullanıcı tarafından iptal edildi.')
    }

    onProgress(97, 'PDF dosyası sıkıştırılıp kaydediliyor (%97)...')
    await yieldToMainThread()

    const pdfBytes = await pdfDoc.save()
    onProgress(100, 'İndirme başlatılıyor (%100)...')

    return new Blob([pdfBytes.buffer as ArrayBuffer], {
      type: 'application/pdf',
    })
  } finally {
    offscreenCanvas.width = 0
    offscreenCanvas.height = 0
  }
}

export function buildInventoryCsvBlob(
  products: Product[],
  siteUrl?: string
): Blob {
  const base = (
    siteUrl ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    DEFAULT_SITE_URL
  ).replace(/\/$/, '')

  const header =
    'product_code,display_code,card_type,redirect_url,nfc_url,nfc_type,status'
  const rows = products.map((p) => {
    const redirectUrl = `${base}/r/${p.product_code}?s=qr`
    const nfcUrl = `${base}/r/${p.product_code}?s=nfc`
    return `${p.product_code},${p.display_code},${getSafeCardType(p.card_type)},${redirectUrl},${nfcUrl},${p.nfc_type},${p.status}`
  })

  const csvContent = [header, ...rows].join('\n')
  return new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
}
