import QRCode from 'qrcode'

export const PRINTER_DPI = 203
const MAX_QR_MM = 21
export const QUIET_ZONE = 4

export function formatLabelDate(value) {
  const [year, month, day] = value.slice(0, 10).split('-')
  return day + '/' + month + '/' + year
}

// Every module is a whole number of printer dots so the QR stays sharp.
export function encodeLabelQr(text) {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: 'M' })
  const size = modules.size + QUIET_ZONE * 2
  return { modules, size, moduleDots: Math.floor(MAX_QR_MM * PRINTER_DPI / 25.4 / size) }
}
