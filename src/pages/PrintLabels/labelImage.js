import { encodeLabelQr, formatLabelDate, PRINTER_DPI, QUIET_ZONE } from './barcodeLabel'

const PX_PER_DOT = 3
const mm = (value) => Math.round(value * PRINTER_DPI / 25.4) * PX_PER_DOT
const WIDTH = mm(35)
const HEIGHT = mm(22)
export const LABEL_WIDTH_MM = WIDTH / PX_PER_DOT * 25.4 / PRINTER_DPI
export const LABEL_HEIGHT_MM = HEIGHT / PX_PER_DOT * 25.4 / PRINTER_DPI

function createLabel() {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const context = canvas.getContext('2d')
  context.fillStyle = '#fff'
  context.fillRect(0, 0, WIDTH, HEIGHT)
  context.fillStyle = '#000'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.font = `${mm(2.5)}px Arial, sans-serif`
  return { canvas, context }
}

// Returns the longest start of the text that fits, and what is left.
function takeLine(context, text, width) {
  let end = text.length
  while (end > 1 && context.measureText(text.slice(0, end)).width > width) end--
  return [text.slice(0, end), text.slice(end)]
}

export function drawLotLabel(lot, url) {
  const { canvas, context } = createLabel()
  const name = lot.product?.name || ''
  const [fitted, rest] = takeLine(context, name, mm(31))
  context.fillText(rest ? fitted.slice(0, -1) + '…' : fitted, WIDTH / 2, mm(3.3))

  const { modules, size, moduleDots } = encodeLabelQr(url)
  const cell = moduleDots * PX_PER_DOT
  const left = mm(1)
  const top = mm(4.8)
  for (let row = 0; row < modules.size; row++) {
    for (let col = 0; col < modules.size; col++) {
      if (modules.get(row, col)) context.fillRect(left + (col + QUIET_ZONE) * cell, top + (row + QUIET_ZONE) * cell, cell, cell)
    }
  }

  const infoLeft = left + size * cell
  const infoWidth = WIDTH - mm(1.5) - infoLeft
  const [first, more] = takeLine(context, lot.lotCode, infoWidth)
  const lines = [first, takeLine(context, more, infoWidth)[0]].filter(Boolean)
  if (lot.expiresAt) lines.push('HSD:', formatLabelDate(lot.expiresAt))
  const lineHeight = mm(3.2)
  const middle = top + size * cell / 2
  lines.forEach((line, index) =>
    context.fillText(line, infoLeft + infoWidth / 2, middle + (index - (lines.length - 1) / 2) * lineHeight))
  return canvas.toDataURL('image/png')
}

export function drawCalibrationLabel(title) {
  const { canvas, context } = createLabel()
  context.lineWidth = 2 * PX_PER_DOT
  context.strokeRect(mm(2), mm(2), WIDTH - mm(4), HEIGHT - mm(4))
  context.fillText(title, WIDTH / 2, mm(9.4))
  context.fillText('35 × 22 mm', WIDTH / 2, mm(12.6))
  return canvas.toDataURL('image/png')
}
