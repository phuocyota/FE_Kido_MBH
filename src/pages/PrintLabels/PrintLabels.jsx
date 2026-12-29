import React, { useCallback, useMemo, useState } from 'react'
import { Printer, Trash2 } from 'lucide-react'
import { stockLotApi } from '../../api/stockLotApi'
import PageHeader from '../../components/Management/PageHeader'
import { buildShortLotUrl } from '../../components/QR/lotTraceUrl'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { useReadQuery } from '../../hooks/useReadQuery'
import { formatLabelDate, productCode } from './barcodeLabel'
import { drawCalibrationLabel, drawQrLabel } from './labelImage'
import { printLabelPdf } from './printLabelPdf'

const PAGE_SIZE = 100
const MAX_LABELS = 1000
const MAX_OFFSET = 5
const SETTINGS_KEY = 'printLabels.offset'
const DEFAULT_SETTINGS = { x: '0', y: '0', perRow: 2, showName: false, qrContent: 'product' }

const inputClass = 'w-full rounded-lg border border-blue-100 bg-white px-3 py-2 text-sm text-slate-900'
const buttonClass = 'rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40'

function loadSettings() {
  try {
    const settings = { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY)) }
    if (settings.qrContent !== 'url') settings.qrContent = DEFAULT_SETTINGS.qrContent
    return settings
  } catch {
    return DEFAULT_SETTINGS
  }
}

export default function PrintLabels() {
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState([])
  const [printError, setPrintError] = useState('')
  const [settings, setSettings] = useState(loadSettings)
  const { perRow, showName, qrContent } = settings
  const keyword = useDebouncedValue(search)
  const load = useCallback(
    (signal) => stockLotApi.getAll({ search: keyword, status: 'AVAILABLE', page: 1, size: PAGE_SIZE }, signal),
    [keyword],
  )
  const query = useReadQuery({ queryKey: [keyword], scopeKey: ['print-labels'], load })
  const lots = query.data?.items || []

  const validCopies = selected.every(({ copies }) => Number.isInteger(Number(copies)) && Number(copies) >= 1)
  const total = validCopies ? selected.reduce((sum, { copies }) => sum + Number(copies), 0) : 0
  const productMode = qrContent === 'product'
  const missingCodes = productMode
    ? selected.filter(({ lot }) => !productCode(lot)).map(({ lot }) => lot.product?.name || lot.lotCode)
    : []
  const canPrint = !missingCodes.length && total > 0 && total <= MAX_LABELS
  const validOffset = [settings.x, settings.y].every((value) => value !== '' && Math.abs(Number(value)) <= MAX_OFFSET)
  const images = useMemo(() => missingCodes.length ? [] : selected.map(({ lot }) => ({
    id: lot.id,
    src: drawQrLabel(
      productMode ? productCode(lot) : buildShortLotUrl({ lotId: lot.id }),
      showName ? lot.product?.name : '',
      productMode,
    ),
  })), [selected, showName, productMode, missingCodes.length])
  const labels = canPrint
    ? selected.flatMap(({ copies }, index) => Array.from({ length: Number(copies) }, () => images[index]))
    : []

  const removeLot = (id) => setSelected((current) => current.filter(({ lot }) => lot.id !== id))
  const toggleLot = (lot, checked) => checked
    ? setSelected((current) => [...current, { lot, copies: 1 }])
    : removeLot(lot.id)
  const setCopies = (id, copies) => setSelected((current) =>
    current.map((row) => row.lot.id === id ? { ...row, copies } : row))

  const changeSetting = (name, value) => {
    const next = { ...settings, [name]: value }
    setSettings(next)
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next))
  }

  function print(images) {
    setPrintError('')
    try {
      printLabelPdf(images, { x: Number(settings.x), y: Number(settings.y), perRow })
    } catch (error) {
      setPrintError(error.message)
    }
  }

  const printCalibration = () => print((perRow === 1 ? ['TEM'] : ['TEM TRÁI', 'TEM PHẢI']).map((title) => ({ id: title, src: drawCalibrationLabel(title) })))

  return (
    <div className="erp-page space-y-5">
      <PageHeader
        title="In tem QR theo lô"
        eyebrow="Hàng hóa / In tem"
        description="Chọn lô, số tem và nội dung QR cần in."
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
            <button type="button" disabled={!canPrint || !validOffset} onClick={() => print(labels)} className={`${buttonClass} inline-flex items-center gap-2`}>
              <Printer size={18} aria-hidden="true" /> In {total} tem
            </button>
          </div>
          {!validCopies && <p role="alert" className="text-sm text-red-600">Số tem phải là số nguyên từ 1.</p>}
          {total > MAX_LABELS && <p role="alert" className="text-sm text-red-600">Mỗi lần in tối đa {MAX_LABELS.toLocaleString('vi-VN')} tem.</p>}
          {printError && <p role="alert" className="text-sm text-red-600">{printError}</p>}
          <div className="space-y-1">
            <label className="grid gap-1 text-sm font-semibold text-slate-700">
              Nội dung QR
              <select value={qrContent} onChange={(event) => changeSetting('qrContent', event.target.value)} className={inputClass}>
                <option value="product">Mã sản phẩm (đơn giản, quét nhanh)</option>
                <option value="url">Link truy xuất (khách quét xem nguồn gốc)</option>
              </select>
            </label>
            {productMode && <p className="text-xs text-slate-600">QR để thu ngân quét mã sản phẩm, không truy xuất được lô hay kiểm tra hạn dùng. Khách không thể mở trang truy xuất.</p>}
            {missingCodes.length > 0 && <p role="alert" className="text-sm text-red-600">Không thể in vì thiếu mã sản phẩm: {[...new Set(missingCodes)].join(', ')}.</p>}
          </div>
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
          <details className="rounded-lg border border-blue-100 p-3">
            <summary className="cursor-pointer text-sm font-semibold text-blue-700">Khổ giấy và căn chỉnh máy in</summary>
            <div className="mt-3 space-y-3 text-sm text-slate-600">
              <label className="grid gap-1">
                Khổ giấy
                <select value={perRow} onChange={(event) => changeSetting('perRow', Number(event.target.value))} className={inputClass}>
                  <option value={1}>1 tem mỗi hàng (35 × 22 mm)</option>
                  <option value={2}>2 tem mỗi hàng (70 × 22 mm)</option>
                </select>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={showName} onChange={(event) => changeSetting('showName', event.target.checked)} className="size-4 accent-blue-600" />
                In thêm tên sản phẩm phía trên QR (QR sẽ nhỏ lại)
              </label>
              <p>In tem căn chỉnh rồi đo từ mép tem đến khung. Đúng là <b>2 mm</b> ở cả bốn cạnh. Nếu lệch, nhập số mm cần dịch rồi in lại. Máy này sẽ nhớ số đã nhập.</p>
              <div className="flex flex-wrap items-end gap-3">
                {[['x', 'Sang phải (mm)'], ['y', 'Xuống dưới (mm)']].map(([axis, label]) => (
                  <label key={axis} className="grid gap-1">
                    {label}
                    <input type="number" min={-MAX_OFFSET} max={MAX_OFFSET} step="0.5" value={settings[axis]} onChange={(event) => changeSetting(axis, event.target.value)} className="w-28 rounded-lg border border-blue-100 px-2 py-1.5 text-right" />
                  </label>
                ))}
                <button type="button" disabled={!validOffset} onClick={printCalibration} className="rounded-lg border border-blue-600 px-3 py-2 font-semibold text-blue-700 disabled:opacity-40">In tem căn chỉnh</button>
              </div>
              <p className="text-xs text-slate-500">Số âm để dịch sang trái hoặc lên trên.</p>
              {!validOffset && <p role="alert" className="text-red-600">Chỉ dịch được từ -{MAX_OFFSET} đến {MAX_OFFSET} mm.</p>}
            </div>
          </details>
          <h3 className="text-sm font-semibold text-slate-700">Xem trước</h3>
          <div className="max-h-96 overflow-auto rounded-lg border border-dashed border-slate-300 bg-slate-100 p-5">
            {canPrint ? (
              <div className={`grid w-max gap-y-3 ${perRow === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
                {labels.map((image, index) => <img key={index} src={image.src} alt={`Tem ${index + 1}`} className="w-[50mm]" />)}
              </div>
            ) : <p className="py-12 text-center text-sm text-slate-500">Chọn lô để xem trước và in tem.</p>}
          </div>
        </div>
      </div>
    </div>
  )
}
