import { encodeLabelQr, PRINTER_DPI, QUIET_ZONE } from './barcodeLabel'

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

function fitText(context, text, width) {
  if (context.measureText(text).width <= width) return text
  let end = text.length
  while (end > 1 && context.measureText(text.slice(0, end).trimEnd() + '…').width > width) end--
  return text.slice(0, end).trimEnd() + '…'
}

// The name is optional; without it the QR takes the whole label.
export function drawQrLabel(url, name) {
  const { canvas, context } = createLabel()
  const { modules, size, moduleDots } = encodeLabelQr(url, name ? 16 : undefined)
  if (name) context.fillText(fitText(context, name, mm(31)), WIDTH / 2, mm(3.6))
  const cell = moduleDots * PX_PER_DOT
  const left = Math.floor((WIDTH - size * cell) / 2 / PX_PER_DOT) * PX_PER_DOT
  const top = name ? mm(4.9) : Math.floor((HEIGHT - size * cell) / 2 / PX_PER_DOT) * PX_PER_DOT
  for (let row = 0; row < modules.size; row++) {
    for (let col = 0; col < modules.size; col++) {
      if (modules.get(row, col)) context.fillRect(left + (col + QUIET_ZONE) * cell, top + (row + QUIET_ZONE) * cell, cell, cell)
    }
  }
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
