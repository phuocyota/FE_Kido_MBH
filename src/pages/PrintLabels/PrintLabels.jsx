import React, { useCallback, useRef, useState } from 'react'
import { Printer, Trash2 } from 'lucide-react'
import { stockLotApi } from '../../api/stockLotApi'
import PageHeader from '../../components/Management/PageHeader'
import { buildShortLotUrl } from '../../components/QR/lotTraceUrl'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { useReadQuery } from '../../hooks/useReadQuery'
import { encodeLabelQr, formatLabelDate } from './barcodeLabel'
import { printBarcodeLabels } from './printBarcodeLabels'
import './barcodePrint.css'

const PAGE_SIZE = 100
const MAX_LABELS = 1000
const inputClass = 'w-full rounded-lg border border-blue-100 bg-white px-3 py-2 text-sm text-slate-900'
const buttonClass = 'rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40'

function Label({ lot, qr }) {
  return (
    <article className="barcode-label">
      <div className="barcode-label-name">{lot.product?.name}</div>
      <div className="qr-label-body">
        <svg
          role="img"
          aria-label={'Mã QR: ' + qr.text}
          viewBox={'0 0 ' + qr.size + ' ' + qr.size}
          style={{ width: qr.widthMm + 'mm', height: qr.widthMm + 'mm' }}
        >
          <rect width="100%" height="100%" fill="white" />
          <path d={qr.path} fill="black" />
        </svg>
        <div className="qr-label-info">
          <div className="barcode-label-code">{lot.lotCode}</div>
          {lot.expiresAt && <div className="barcode-label-date">HSD:<br />{formatLabelDate(lot.expiresAt)}</div>}
        </div>
      </div>
    </article>
  )
}

export default function PrintLabels() {
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState([])
  const [printError, setPrintError] = useState('')
  const [isPrinting, setIsPrinting] = useState(false)
  const previewRef = useRef(null)
  const keyword = useDebouncedValue(search)
  const load = useCallback(
    (signal) => stockLotApi.getAll({ search: keyword, status: 'AVAILABLE', page: 1, size: PAGE_SIZE }, signal),
    [keyword],
  )
  const query = useReadQuery({ queryKey: [keyword], scopeKey: ['print-labels'], load })
  const lots = query.data?.items || []

  const validCopies = selected.every(({ copies }) => Number.isInteger(Number(copies)) && Number(copies) >= 1)
  const total = validCopies ? selected.reduce((sum, { copies }) => sum + Number(copies), 0) : 0
  const canPrint = total > 0 && total <= MAX_LABELS
  const labels = canPrint ? selected.flatMap(({ lot, copies }) => {
    const qr = encodeLabelQr(buildShortLotUrl({ lotId: lot.id }))
    return Array.from({ length: Number(copies) }, () => ({ lot, qr }))
  }) : []

  const removeLot = (id) => setSelected((current) => current.filter(({ lot }) => lot.id !== id))
  const toggleLot = (lot, checked) => checked
    ? setSelected((current) => [...current, { lot, copies: 1 }])
    : removeLot(lot.id)
  const setCopies = (id, copies) => setSelected((current) =>
    current.map((row) => row.lot.id === id ? { ...row, copies } : row))

  async function printLabels() {
    if (!canPrint || isPrinting) return
    setPrintError('')
    setIsPrinting(true)
    try {
      await printBarcodeLabels(previewRef.current?.querySelector('.barcode-label-list'))
    } catch (error) {
      setPrintError(error.message || 'Không thể mở bản in. Vui lòng thử lại.')
    } finally {
      setIsPrinting(false)
    }
  }

  return (
    <div className="erp-page space-y-5">
      <PageHeader
        title="In tem QR theo lô"
        eyebrow="Hàng hóa / In tem"
        description="Chọn lô và số tem cần in. Khổ giấy 70 × 22 mm, hai tem mỗi hàng. Quét QR để mở trang thông tin sản phẩm của lô."
      />
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <div className="min-w-0 space-y-4 rounded-xl border border-blue-100 bg-white p-5 shadow-sm">
          <h2 className="font-bold text-slate-900">Chọn lô để in</h2>
          <label className="grid gap-1 text-sm font-semibold text-slate-700">
            Tìm lô còn hạn, còn tồn
            <input className={inputClass} type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nhập số lô, mã hoặc tên hàng hóa" />
          </label>
          <div aria-busy={query.loading} className="max-h-96 overflow-y-auto rounded-lg border border-blue-100">
            {lots.map((lot) => (
              <label key={lot.id} className="flex cursor-pointer items-start gap-3 border-b border-blue-50 p-3 last:border-b-0 hover:bg-blue-50">
                <input type="checkbox" className="mt-1 size-4 shrink-0 accent-blue-600" aria-label={`Chọn lô ${lot.lotCode}`} checked={selected.some((row) => row.lot.id === lot.id)} onChange={(event) => toggleLot(lot, event.target.checked)} />
                <span className="min-w-0">
                  <span className="block break-words text-sm font-semibold text-slate-900">{lot.product?.name}</span>
                  <span className="block break-all text-xs text-slate-500">Lô {lot.lotCode}</span>
                  <span className="block text-xs text-slate-500">
                    {lot.stock?.name} · HSD: {lot.expiresAt ? formatLabelDate(lot.expiresAt) : 'chưa có'} · Tồn: {Number(lot.quantity).toLocaleString('vi-VN')} {lot.baseUnit?.code || lot.product?.unit}
                  </span>
                </span>
              </label>
            ))}
            {query.error ? (
              <p role="alert" className="p-4 text-sm text-red-600">{query.error} <button type="button" onClick={query.refetch} className="underline">Thử lại</button></p>
            ) : !lots.length && (
              <p role="status" className="p-4 text-sm text-slate-500">{query.loading ? 'Đang tải lô hàng…' : 'Không có lô phù hợp.'}</p>
            )}
          </div>
          {query.data?.total > lots.length && (
            <p className="text-xs text-slate-500">Đang hiện {lots.length} / {query.data.total} lô. Hãy tìm theo số lô hoặc tên hàng để thấy lô khác.</p>
          )}
        </div>
        <div className="min-w-0 space-y-4 rounded-xl border border-blue-100 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-slate-900">Danh sách in ({selected.length} lô)</h2>
            <button type="button" disabled={!canPrint || isPrinting} onClick={printLabels} className={`${buttonClass} inline-flex items-center gap-2`}>
              <Printer size={18} aria-hidden="true" /> {isPrinting ? 'Đang mở bản in…' : `In ${total} tem`}
            </button>
          </div>
          {!validCopies && <p role="alert" className="text-sm text-red-600">Số tem phải là số nguyên từ 1.</p>}
          {total > MAX_LABELS && <p role="alert" className="text-sm text-red-600">Mỗi lần in tối đa {MAX_LABELS.toLocaleString('vi-VN')} tem.</p>}
          {printError && <p role="alert" className="text-sm text-red-600">{printError}</p>}
          <ul className="divide-y divide-blue-100">
            {selected.map(({ lot, copies }) => (
              <li key={lot.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-semibold text-slate-900">{lot.product?.name}</p>
                  <p className="break-all text-xs text-slate-500">Lô {lot.lotCode}</p>
                </div>
                <label className="flex shrink-0 items-center gap-2 text-sm text-slate-600">
                  Số tem
                  <input type="number" min="1" max={MAX_LABELS} step="1" value={copies} onChange={(event) => setCopies(lot.id, event.target.value)} className="w-20 rounded-lg border border-blue-100 px-2 py-1.5 text-right" />
                </label>
                <button type="button" aria-label={`Bỏ lô ${lot.lotCode}`} className="shrink-0 rounded-lg p-2 text-red-600 hover:bg-red-50" onClick={() => removeLot(lot.id)}>
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          <h3 className="text-sm font-semibold text-slate-700">Xem trước</h3>
          <div ref={previewRef} className="max-h-96 overflow-auto rounded-lg border border-dashed border-slate-300 bg-slate-100 p-5">
            {canPrint ? (
              <div className="barcode-label-list">
                {labels.filter((_, index) => index % 2 === 0).map((label, index) => (
                  <div className="barcode-label-row" key={index}>
                    <Label {...label} />
                    {labels[index * 2 + 1] && <Label {...labels[index * 2 + 1]} />}
                  </div>
                ))}
              </div>
            ) : <p className="py-12 text-center text-sm text-slate-500">Chọn lô để xem trước và in tem.</p>}
          </div>
        </div>
      </div>
    </div>
  )
}
