import QRCode from 'qrcode'

export const PRINTER_DPI = 203
export const QUIET_ZONE = 4

export function formatLabelDate(value) {
  const [year, month, day] = value.slice(0, 10).split('-')
  return day + '/' + month + '/' + year
}

// Every module is a whole number of printer dots so the QR stays sharp.
export function encodeLabelQr(text, maxMm = 21) {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: 'M' })
  const size = modules.size + QUIET_ZONE * 2
  return { modules, size, moduleDots: Math.floor(maxMm * PRINTER_DPI / 25.4 / size) }
}
