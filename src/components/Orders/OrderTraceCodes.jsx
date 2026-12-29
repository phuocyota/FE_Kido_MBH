import React, { useCallback, useState } from "react";
import { QrCode } from "lucide-react";
import { productionTraceApi } from "../../api/productionTraceApi";
import { useReadQuery } from "../../hooks/useReadQuery";
import QrDownloadButton from "../QR/QrDownloadButton";
import { buildLotTraceUrl } from "../QR/lotTraceUrl";
import { buildOrderTraceUrl } from "./orderTraceUrl";

const label = (code) => `${code.type === "UNIT" ? "Serial" : "Lô"} ${code.label}`;

function Retry({ children, onRetry }) {
  return (
    <p role="alert" className="text-red-700">
      {children} <button type="button" className="font-semibold underline" onClick={onRetry}>Thử lại</button>
    </p>
  );
}

function ProductCode({ codes, name }) {
  const [index, setIndex] = useState(0);
  const code = codes[index];
  const { id, type, expiresAt } = code;
  const load = useCallback(async () => {
    if (type !== "UNIT" && type !== "LOT") throw new Error("Loại mã không hợp lệ");
    const url = type === "UNIT"
      ? buildOrderTraceUrl({ unit: { unitId: id } })
      : buildLotTraceUrl({ lotId: id });
    const { default: QRCode } = await import("qrcode");
    return { url, src: await QRCode.toDataURL(url, { width: 192, margin: 4 }) };
  }, [type, id]);
  const qr = useReadQuery({ queryKey: [type, id], scopeKey: [type, id], load });
  const units = codes.filter((item) => item.type === "UNIT");

  return (
    <>
      {codes.length > 1 && (
        <select aria-label={`Chọn mã truy xuất cho ${name}`} value={index}
          onChange={(event) => setIndex(Number(event.target.value))}
          className="w-full rounded-lg border border-slate-300 p-2">
          {codes.map((item, i) => <option key={item.id} value={i}>{label(item)}</option>)}
        </select>
      )}
      {qr.loading ? <p role="status">Đang tạo QR...</p> : qr.error ? (
        <Retry onRetry={qr.refetch}>Không thể tạo QR.</Retry>
      ) : (
        <>
          <img src={qr.data.src} alt={`QR ${name} · ${label(code)}`} width={192} height={192} className="bg-white" />
          <p className="font-semibold">{label(code)}</p>
          {expiresAt && <p className="text-xs text-slate-600">HSD: {expiresAt.length === 10
            ? expiresAt.split("-").reverse().join("/")
            : new Date(expiresAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</p>}
          <a href={qr.data.url} target="_blank" rel="noopener noreferrer" className="text-blue-700 underline">Xem trang sau khi quét</a>
          <QrDownloadButton key={id} getUrl={() => qr.data.url} filename={`QR-${type}-${id}`} />
        </>
      )}
      {units[0]?.total > units.length && (
        <p className="text-xs text-slate-600">Còn {units[0].total - units.length} mã khác, xem ở “Truy xuất nguồn gốc”.</p>
      )}
    </>
  );
}

export default function OrderTraceCodes({ orderId, items }) {
  const load = useCallback(async (signal) => {
    const { codes } = await productionTraceApi.getOrderCodes(orderId, signal);
    const products = new Map();
    for (const item of items) {
      products.set(item.productId ?? item.id, { name: item.productName, codes: [] });
    }
    for (const code of codes) {
      products.get(code.productId)?.codes.push(code);
    }
    return [...products];
  }, [orderId, items]);
  const query = useReadQuery({ queryKey: [orderId], scopeKey: ["order-codes", orderId], load });

  return (
    <section className="space-y-4 rounded-2xl border border-gray-100 bg-white p-4 text-sm shadow-sm">
      <h3 className="flex items-center gap-1.5 font-bold text-gray-800">
        <QrCode size={16} className="text-blue-500" /> QR truy xuất nguồn gốc
      </h3>
      {query.loading ? <p role="status">Đang tải mã truy xuất...</p> : query.error ? (
        <Retry onRetry={query.refetch}>Không thể tải mã truy xuất.</Retry>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {query.data.map(([productId, { name, codes }]) => (
            <article key={productId} className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 p-3 text-center wrap-anywhere">
              <h4 className="font-semibold">{name}</h4>
              {codes.length ? <ProductCode codes={codes} name={name} /> : (
                <p className="text-slate-600">Chưa có mã truy xuất: món chưa được ghi nhận lô hoặc mẻ chế biến.</p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
