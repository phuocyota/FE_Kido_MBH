import test from 'node:test'
import assert from 'node:assert/strict'
import jsQR from 'jsqr'
import { encodeLabelQr, formatLabelDate, PRINTER_DPI } from '../src/pages/PrintLabels/barcodeLabel.js'
import { buildShortLotUrl, readShortLotCode } from '../src/components/QR/lotTraceUrl.js'
import { readLookupReference } from '../src/components/ProductLookup/lookupHelpers.js'

const lotId = '3f2b8c1e-9a4d-4e7b-b6c5-1d2e3f4a5b6c'
const origin = 'https://fe.admin.kidocanteen.kidoedu.vn'

function decodePrintedQr(result) {
  const dots = Math.round(result.widthMm * PRINTER_DPI / 25.4 / result.size)
  const width = result.size * dots
  const pixels = new Uint8ClampedArray(width * width * 4).fill(255)
  for (const match of result.path.matchAll(/M(\d+) (\d+)h1v1h-1z/g)) {
    const col = Number(match[1]) * dots
    const row = Number(match[2]) * dots
    for (let y = row; y < row + dots; y++) {
      for (let x = col; x < col + dots; x++) {
        const offset = (y * width + x) * 4
        pixels[offset] = pixels[offset + 1] = pixels[offset + 2] = 0
      }
    }
  }
  return jsQR(pixels, width, width)?.data
}

test('printed lot QR decodes to a short link that resolves to the exact lot', () => {
  const url = buildShortLotUrl({ origin, lotId })
  const qr = encodeLabelQr(url)
  assert.equal(decodePrintedQr(qr), url)
  assert.equal(readShortLotCode(url.split('/').pop()), lotId)
  assert.equal(readLookupReference(url), lotId)
})

test('lot QR keeps three whole printer dots per module within 16 mm', () => {
  const qr = encodeLabelQr(buildShortLotUrl({ origin, lotId }))
  const dots = qr.widthMm * PRINTER_DPI / 25.4 / qr.size
  assert.ok(Math.abs(dots - 3) < 1e-9)
  assert.ok(qr.widthMm <= 16)
})

test('malformed short codes are not treated as lots', () => {
  for (const code of ['', undefined, 'SP00001', lotId.slice(0, 20)]) assert.equal(readShortLotCode(code), '')
})

test('label date does not shift with device timezone', () => {
  assert.equal(formatLabelDate('2026-10-15'), '15/10/2026')
})
