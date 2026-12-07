import QRCode from 'qrcode'

export interface QrDataUrlOptions {
  width?: number
  margin?: number
  darkColor?: string
  lightColor?: string
}

export async function generateQrDataUrl(
  url: string,
  options: QrDataUrlOptions = {}
): Promise<string> {
  return QRCode.toDataURL(url, {
    errorCorrectionLevel: 'H',
    margin: options.margin ?? 2,
    width: options.width ?? 360,
    color: {
      dark: options.darkColor ?? '#000000',
      light: options.lightColor ?? '#ffffff',
    },
  })
}

export async function renderQrPngBytes(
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
