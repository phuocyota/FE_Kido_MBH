import QRCode from 'qrcode'

export const PRINTER_DPI = 203
const QUIET_ZONE = 4
const MAX_WIDTH_MM = 16

export function formatLabelDate(value) {
  const [year, month, day] = value.slice(0, 10).split('-')
  return day + '/' + month + '/' + year
}

// Every module is a whole number of printer dots so the QR stays sharp.
export function encodeLabelQr(text) {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: 'M' })
  const size = modules.size + QUIET_ZONE * 2
  const moduleDots = Math.floor(MAX_WIDTH_MM * PRINTER_DPI / 25.4 / size)
  const paths = []
  for (let row = 0; row < modules.size; row++) {
    for (let col = 0; col < modules.size; col++) {
      if (modules.get(row, col)) paths.push('M' + (col + QUIET_ZONE) + ' ' + (row + QUIET_ZONE) + 'h1v1h-1z')
    }
  }
  return { text, size, path: paths.join(''), widthMm: size * moduleDots * 25.4 / PRINTER_DPI }
}
