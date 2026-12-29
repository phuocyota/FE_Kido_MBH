import QRCode from 'qrcode'

export const PRINTER_DPI = 203
export const QUIET_ZONE = 4

export function formatLabelDate(value) {
  const [year, month, day] = value.slice(0, 10).split('-')
  return day + '/' + month + '/' + year
}

export function productCode(lot) {
  return lot.product?.code?.trim() || ''
}

// Upgrade correction only when the matrix stays as small as at level M.
export function encodeLabelQr(text, { productMode = false, showName = false } = {}) {
  let level = 'M'
  let { modules } = QRCode.create(text, { errorCorrectionLevel: level })
  if (productMode) {
    for (const candidate of modules.size === 21 ? ['H', 'Q'] : ['Q']) {
      const qr = QRCode.create(text, { errorCorrectionLevel: candidate })
      if (qr.modules.size === modules.size) {
        level = candidate
        modules = qr.modules
        break
      }
    }
  }
  const size = modules.size + QUIET_ZONE * 2
  const maxMm = (productMode ? 22 : 21) - (showName ? 5 : 0)
  return { modules, level, size, moduleDots: Math.floor(maxMm * PRINTER_DPI / 25.4 / size) }
}
