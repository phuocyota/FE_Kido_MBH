import test from 'node:test'
import assert from 'node:assert/strict'
import jsQR from 'jsqr'
import { encodeLabelQr, formatLabelDate, productCode, PRINTER_DPI, QUIET_ZONE } from '../src/pages/PrintLabels/barcodeLabel.js'
import { buildShortLotUrl, readShortLotCode } from '../src/components/QR/lotTraceUrl.js'
import { readLookupReference } from '../src/components/ProductLookup/lookupHelpers.js'

const lotId = '3f2b8c1e-9a4d-4e7b-b6c5-1d2e3f4a5b6c'
const origin = 'https://fe.admin.kidocanteen.kidoedu.vn'

function decodePrintedQr({ modules, size, moduleDots }) {
  const width = size * moduleDots
  const pixels = new Uint8ClampedArray(width * width * 4).fill(255)
  for (let y = 0; y < width; y++) {
    for (let x = 0; x < width; x++) {
      const row = Math.floor(y / moduleDots) - QUIET_ZONE
      const col = Math.floor(x / moduleDots) - QUIET_ZONE
      if (row >= 0 && col >= 0 && row < modules.size && col < modules.size && modules.get(row, col))
        pixels.fill(0, (y * width + x) * 4, (y * width + x) * 4 + 3)
    }
  }
  return jsQR(pixels, width, width)?.data
}

test('product QR fits 21 modules and a four-module quiet zone at six dots', () => {
  const code = productCode({ product: { code: '  SP000123  ' } })
  const qr = encodeLabelQr(code, { productMode: true })
  assert.equal(qr.modules.size, 21)
  assert.equal(qr.level, 'H')
  assert.equal(qr.size, 29)
  assert.equal(qr.moduleDots, 6)
  assert.ok(qr.size * qr.moduleDots * 25.4 / PRINTER_DPI <= 22)
  assert.equal(decodePrintedQr(qr), 'SP000123')
})

test('product correction preserves matrix size and exact code', () => {
  for (const [code, level, size] of [['Sp-001', 'H', 21], ['ABCDEFGHIJK', 'Q', 21], ['A'.repeat(17), 'M', 21], ['A'.repeat(21), 'Q', 25]]) {
    const qr = encodeLabelQr(productCode({ product: { code: ' ' + code + ' ' } }), { productMode: true })
    assert.equal(qr.level, level)
    assert.equal(qr.modules.size, size)
    assert.equal(qr.moduleDots, size === 21 ? 6 : 5)
    assert.equal(decodePrintedQr(qr), code)
  }
  for (const code of [null, undefined, '   ']) assert.equal(productCode({ id: lotId, product: { code } }), '')
})

test('printed lot QR decodes to a short link that resolves to the exact lot', () => {
  const url = buildShortLotUrl({ origin, lotId })
  const qr = encodeLabelQr(url)
  assert.equal(qr.level, 'M')
  assert.equal(url, 'HTTPS://FE.ADMIN.KIDOCANTEEN.KIDOEDU.VN/Q/3F2B8C1E9A4D4E7BB6C51D2E3F4A5B6C')
  assert.equal(decodePrintedQr(qr), url)
  assert.equal(readShortLotCode(url.split('/').pop()), lotId)
  assert.equal(readLookupReference(url), lotId)
})

test('lot QR keeps four whole printer dots per module within the 22 mm label', () => {
  const qr = encodeLabelQr(buildShortLotUrl({ origin, lotId }))
  assert.equal(qr.moduleDots, 4)
  assert.ok(qr.size * qr.moduleDots * 25.4 / PRINTER_DPI <= 21)
})

test('QR shrinks to three whole dots when the product name is printed', () => {
  const qr = encodeLabelQr(buildShortLotUrl({ origin, lotId }), { showName: true })
  assert.equal(qr.moduleDots, 3)
  assert.equal(decodePrintedQr(qr), buildShortLotUrl({ origin, lotId }))
})

test('malformed short codes are not treated as lots', () => {
  for (const code of ['', undefined, 'SP00001', lotId.slice(0, 20)]) assert.equal(readShortLotCode(code), '')
})

test('label date does not shift with device timezone', () => {
  assert.equal(formatLabelDate('2026-10-15'), '15/10/2026')
})
